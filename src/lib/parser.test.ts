import { describe, expect, it } from 'vitest'
import { describeAnatomy, parseBulkInput, parseSingleEntry } from './parser'
import { exportCsv } from './exportCsv'
import { sampleBulkInput, sampleIdentifiers } from './sampleData'

const listed = 'L17110MH1973PLC019786'
const unlisted = 'U74900DL2015PTC282029'
const currentYear = new Date().getFullYear()
const makeCin = (type: string, state = 'MH', listing = 'U', year = '2020') =>
  listing + '17110' + state + year + type + '019786'

describe('CIN validation', () => {
  it('decodes the published listed example', () => {
    const result = parseSingleEntry(listed)
    expect(result.valid).toBe(true)
    expect(result.details).toEqual({
      entityType: 'Company', listingStatus: 'Listed', nicCode: '17110',
      stateCode: 'MH', stateName: 'Maharashtra', incorporationYear: 1973,
      companyTypeCode: 'PLC', companyTypeName: 'Public limited company',
      registrationNumber: '019786',
    })
  })

  it('decodes an unlisted company', () => {
    const result = parseSingleEntry(unlisted)
    expect(result.valid).toBe(true)
    expect(result.details).toMatchObject({
      entityType: 'Company', listingStatus: 'Unlisted', stateCode: 'DL',
      companyTypeCode: 'PTC', registrationNumber: '282029',
    })
  })

  it.each(['PLC', 'PTC', 'OPC', 'GOI', 'SGC', 'NPL', 'FTC', 'ULL', 'ULT', 'FLC', 'GAP', 'GAT'])(
    'recognises company classification %s', (type) => {
      const result = parseSingleEntry(makeCin(type))
      expect(result.valid).toBe(true)
      expect(result.details).toMatchObject({ companyTypeCode: type })
      expect(result.warnings).toHaveLength(0)
    },
  )

  it.each(['MH', 'PN', 'MR', 'ME', 'TN', 'TZ', 'TG', 'TS', 'OR', 'OD', 'DD', 'DN', 'UK', 'UT', 'LA', 'DL', 'HR'])(
    'accepts provisional or historical state/ROC code %s', (state) => {
      const result = parseSingleEntry(makeCin('PTC', state))
      expect(result.valid).toBe(true)
      expect(result.details).toMatchObject({ stateCode: state })
    },
  )

  it('warns about an unknown company type without rejecting the format', () => {
    const result = parseSingleEntry(makeCin('XYZ'))
    expect(result.valid).toBe(true)
    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'Company type', actual: 'XYZ', startPosition: 13, endPosition: 15 }),
    ]))
  })

  it('collects simultaneous errors and the unknown-type warning', () => {
    const result = parseSingleEntry(makeCin('XYZ', 'ZZ', 'X', String(currentYear + 1)))
    expect(result.valid).toBe(false)
    expect(result.errors.map((error) => error.field)).toEqual([
      'Listing status', 'State code', 'Incorporation year',
    ])
    expect(result.errors.map((error) => error.startPosition)).toEqual([1, 7, 9])
    expect(result.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'Company type', actual: 'XYZ' }),
    ]))
    for (const error of result.errors) {
      expect(error.expected).toBeTruthy()
      expect(error.actual).toBeTruthy()
      expect(error.message).toBeTruthy()
      expect(error.fix).toBeTruthy()
    }
  })

  it.each([
    ['U749O0DL2015PTC282029', 5, 'O', 'NIC code'],
    ['U74900DL2I15PTC282029', 10, 'I', 'Incorporation year'],
    ['U74900DL2015PTC2820I9', 20, 'I', 'Registration number'],
  ])('reports lookalike typo in %s', (value, position, actual, field) => {
    const result = parseSingleEntry(value)
    expect(result.valid).toBe(false)
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ startPosition: position, endPosition: position, actual, field }),
    ]))
  })

  it.each([
    [1850, true], [1849, false], [currentYear, true], [currentYear + 1, false],
  ])('checks incorporation year %i', (year, valid) => {
    const result = parseSingleEntry(makeCin('PTC', 'MH', 'U', String(year)))
    expect(result.valid).toBe(valid)
    if (!valid) expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'Incorporation year', actual: String(year) }),
    ]))
  })

  it.each([listed.slice(0, 20), listed + '0', 'L'])('rejects wrong length %s', (value) => {
    expect(parseSingleEntry(value).valid).toBe(false)
  })
})

describe('LLPIN validation', () => {
  it.each(['AAA-1234', 'AAB-0001'])('decodes %s without company fields', (value) => {
    const result = parseSingleEntry(value)
    expect(result.valid).toBe(true)
    expect(result.type).toBe('LLPIN')
    expect(result.details).toMatchObject({
      entityType: 'LLP', listingStatus: 'Not applicable', stateCode: 'Not applicable',
      incorporationYear: 'Not applicable', companyTypeCode: 'Not applicable',
    })
  })

  it.each(['AAA1234', 'AA-1234', 'AAAA-1234', 'AAA-12345', 'AAA-123', 'AAA-12I4', 'AAA-12O4', 'AAA–1234'])(
    'rejects malformed LLPIN %s', (value) => {
      const result = parseSingleEntry(value)
      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    },
  )

  it('reports a missing hyphen at the insertion point', () => {
    expect(parseSingleEntry('AAA1234').errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'Separator', startPosition: 4, endPosition: 4, expected: '-' }),
    ]))
  })

  it('highlights only the missing hyphen, not the first digit', () => {
    const segments = describeAnatomy(parseSingleEntry('  AAA1234'))
    expect(segments.find((segment) => segment.label === 'Hyphen')?.characters).toEqual([
      { value: '∅', position: 6, invalid: true },
    ])
    expect(segments.find((segment) => segment.label === 'Digits')?.characters.map((char) => char.invalid))
      .toEqual([false, false, false, false])
  })
})

describe('bulk input', () => {
  it('preserves original line numbers across line endings and tags normalised duplicates', () => {
    const result = parseBulkInput('\r\n  ' + listed.toLowerCase() + '  \r\n\rAAA-1234\n' + listed + '\r aaa-1234 ')
    expect(result.entries.map((entry) => entry.lineNumber)).toEqual([2, 4, 5, 6])
    expect(result.entries.map((entry) => entry.duplicateOf)).toEqual([undefined, undefined, 2, 4])
    expect(result.summary).toEqual({
      total: 4, valid: 4, invalid: 0, companies: 2, llps: 2, duplicates: 2, skipped: 2, headersSkipped: 0,
    })
    expect(result.entries[0].normalized).toBe(listed)
    expect(result.entries[0].warnings.map((warning) => warning.field)).toContain('Case')
    expect(result.entries[0].warnings.map((warning) => warning.field)).toContain('Whitespace')
  })

  it.each(['CIN', 'llpin', 'Cin/LlPiN'])('skips a first-line %s header only when data follows', (header) => {
    const result = parseBulkInput(header + '\r\n\r\nAAA-1234')
    expect(result.entries.map((entry) => entry.lineNumber)).toEqual([3])
    expect(result.summary).toMatchObject({ total: 1, valid: 1, invalid: 0, skipped: 1, headersSkipped: 1 })
    expect(parseBulkInput(header).summary).toMatchObject({ total: 1, invalid: 1, headersSkipped: 0 })
  })

  it('caps individual invalid-character diagnostics and reports the omitted count', () => {
    const result = parseSingleEntry('😀'.repeat(12))
    expect(result.errors.filter((error) => error.field === 'Character')).toHaveLength(5)
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'Additional characters', startPosition: 6, endPosition: 12,
        actual: '7 additional invalid characters' }),
    ]))
    expect(result.valid).toBe(false)
  })

  it.each([
    ['"AAA-1234"', 'surrounding quotes'],
    ['AAA-1234,', 'trailing comma'],
    ['AAA-1234\tOther', 'copy only the CIN/LLPIN column'],
    ['AAA-1234,BBB-1234', 'copy only the CIN/LLPIN column'],
  ])('gives a strict paste hint for %s', (input, hint) => {
    const result = parseSingleEntry(input)
    expect(result.valid).toBe(false)
    expect(result.errors[0].fix).toContain(hint)
  })

  it.each([
    [listed + ',AAA-1234', 'multiple codes'],
    ['accounts@example.com', 'email'],
    ['ABCDE1234F', 'PAN'],
    ['random text', 'random text'],
    ['AAA-12😀4', 'emoji'],
    ['AAA-１２３４', 'non-ASCII digits'],
    [listed + '\tAAA-1234', 'tab-separated codes'],
  ])('rejects %s (%s)', (value) => {
    const result = parseSingleEntry(value)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('uses original code-point positions after trimming', () => {
    const result = parseSingleEntry('  AAA-12😀4  ')
    expect(result.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ startPosition: 9, endPosition: 9, actual: '😀' }),
    ]))
  })

  it('keeps invalid duplicates as separate rows', () => {
    const result = parseBulkInput('AAA1234\n aaa1234 ')
    expect(result.summary.invalid).toBe(2)
    expect(result.summary.duplicates).toBe(1)
    expect(result.entries[1].duplicateOf).toBe(1)
  })

  it('provides a usable mixed demo dataset', () => {
    const result = parseBulkInput(sampleBulkInput)
    expect(sampleIdentifiers).toContain(listed)
    expect(result.summary.companies).toBeGreaterThan(0)
    expect(result.summary.llps).toBeGreaterThan(0)
    expect(result.summary.invalid).toBeGreaterThan(0)
    expect(result.summary.duplicates).toBeGreaterThan(0)
  })

  it('parses 2,000 lines in under one second', () => {
    const input = Array.from({ length: 2000 }, (_, index) => index % 2 ? listed : 'AAA-1234').join('\n')
    const start = performance.now()
    const result = parseBulkInput(input)
    const elapsed = performance.now() - start
    expect(result.summary.total).toBe(2000)
    expect(result.summary.valid).toBe(2000)
    expect(elapsed).toBeLessThan(1000)
  })
})

describe('CSV formatting', () => {
  it('includes headers and one row per entry', () => {
    const csv = exportCsv(parseBulkInput(listed + '\nAAA-1234').entries)
    expect(csv.split('\r\n')).toHaveLength(3)
    expect(csv).toContain('"Normalised"')
    expect(csv).toContain('"' + listed + '"')
    expect(csv).toContain('"Not applicable"')
  })

  it('escapes commas, quotes and embedded newlines in cells', () => {
    const entry = parseSingleEntry('a,"b"\nc')
    const csv = exportCsv([entry])
    expect(csv).toContain('"a,""b""\nc"')
  })
})
