import { companyTypes } from '../data/companyTypes'
import { stateCodes } from '../data/stateCodes'
import type {
  CheckerIssue, CompanyDetails, IdentifierType, LlpDetails, ParsedEntry, ParseResult,
} from '../types/checker'

export interface ParseOptions {
  /** Override the calendar year for deterministic validation. */
  currentYear?: number
  minimumYear?: number
}

const uppercaseAscii = (value: string): string =>
  value.replace(/[a-z]/g, (letter) => letter.toUpperCase())
const isLetter = (value: string): boolean => /^[A-Z]$/.test(value)
const isDigit = (value: string): boolean => /^[0-9]$/.test(value)
const isWhitespace = (value: string): boolean => /^\s$/u.test(value)
const hasCode = (map: Readonly<Record<string, string>>, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(map, key)

function issue(
  startPosition: number, endPosition: number, field: string,
  expected: string, actual: string, message: string, fix: string,
): CheckerIssue {
  return { startPosition, endPosition, field, expected, actual, message, fix }
}

function detectType(value: string): IdentifierType {
  // Separators within a line may indicate several identifiers or a CSV row.
  if (/[\s,@]/u.test(value)) return 'unknown'
  if (/^[A-Z]{3}-/.test(value) || /^[A-Z]{3}[0-9]{4}$/.test(value)) return 'LLPIN'
  if (/^[A-Z0-9]{3}[-–—]/u.test(value) && Array.from(value).length <= 9) return 'LLPIN'
  if (/^[LU][0-9]/.test(value) ||
      (Array.from(value).length === 21 && /^[A-Z0-9]/.test(value))) return 'CIN'
  return 'unknown'
}

function pasteHint(value: string): string {
  if ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))) {
    return 'Remove the surrounding quotes and paste the identifier alone.'
  }
  if (value.endsWith(',') && value.indexOf(',') === value.length - 1) {
    return 'Remove the trailing comma and paste the identifier alone.'
  }
  if (value.includes('\t') || value.includes(',')) {
    return 'For a multi-column paste, copy only the CIN/LLPIN column, with one identifier per line.'
  }
  return 'Enter one complete CIN or LLPIN per line.'
}

/**
 * Parse one line. Positions refer to the original line, in Unicode code points.
 * A caller can supply the current year to make results independent of the clock.
 */
export function parseSingleEntry(
  original: string, lineNumber = 1, options: ParseOptions = {},
): ParsedEntry {
  const source = Array.from(original)
  let left = 0
  let right = source.length
  while (left < right && isWhitespace(source[left])) left++
  while (right > left && isWhitespace(source[right - 1])) right--
  const trimmed = source.slice(left, right).join('')
  const normalized = uppercaseAscii(trimmed)
  const chars = Array.from(normalized)
  const type = detectType(normalized)
  const errors: CheckerIssue[] = []
  const warnings: CheckerIssue[] = []
  let characterErrors = 0
  let omittedCharacters = 0
  let firstOmitted = 0
  let lastOmitted = 0
  function addCharacterError(error: CheckerIssue) {
    characterErrors++
    if (characterErrors <= 5) errors.push(error)
    else {
      if (!omittedCharacters) firstOmitted = error.startPosition
      lastOmitted = error.endPosition
      omittedCharacters++
    }
  }
  function finishCharacterErrors() {
    if (omittedCharacters) {
      errors.push(issue(firstOmitted, lastOmitted, 'Additional characters', 'Allowed identifier characters',
        omittedCharacters + ' additional invalid characters',
        omittedCharacters + ' more invalid characters were omitted from the individual diagnostics.',
        'Check the source and replace or remove the remaining invalid characters.'))
    }
  }
  const entry: ParsedEntry = {
    lineNumber, original, normalized, type, valid: false, errors, warnings,
  }
  const position = (index: number): number => left + index + 1
  const valueAt = (start: number, end: number): string => chars.slice(start, end).join('')

  if (left > 0) {
    warnings.push(issue(1, left, 'Whitespace', 'No outer whitespace',
      source.slice(0, left).join(''), 'Leading whitespace was trimmed.',
      'Remove leading whitespace if it was unintended.'))
  }
  if (right < source.length) {
    warnings.push(issue(right + 1, source.length, 'Whitespace', 'No outer whitespace',
      source.slice(right).join(''), 'Trailing whitespace was trimmed.',
      'Remove trailing whitespace if it was unintended.'))
  }
  const lower = Array.from(trimmed).findIndex((char) => /[a-z]/.test(char))
  if (lower >= 0) {
    const last = Array.from(trimmed).reduce((result, char, index) =>
      /[a-z]/.test(char) ? index : result, lower)
    warnings.push(issue(position(lower), position(last), 'Case', 'Uppercase ASCII letters',
      Array.from(trimmed).slice(lower, last + 1).join(''), 'Lowercase letters were converted to uppercase.',
      'Use uppercase letters in the original identifier.'))
  }

  if (type === 'unknown') {
    errors.push(issue(position(0), position(Math.max(0, chars.length - 1)), 'Identifier type',
      'CIN: 21 characters, or LLPIN: AAA-1234', normalized || '(empty)',
      'The line could not be recognised as a single CIN or LLPIN.',
      pasteHint(normalized)))
    chars.forEach((char, index) => {
      if (!/^[A-Z0-9-]$/.test(char)) {
        addCharacterError(issue(position(index), position(index), 'Character', 'ASCII identifier character',
          char, 'This character is not allowed in an identifier.',
          'Remove the separator or replace the character using the original document.'))
      }
    })
    finishCharacterErrors()
    return entry
  }

  // Align the suffix for the specific missing-hyphen case.
  const missingHyphen = type === 'LLPIN' && /^[A-Z]{3}[0-9]{4}$/.test(normalized)
  const expectedLength = type === 'CIN' ? 21 : 8
  const aligned = missingHyphen ? [...chars.slice(0, 3), '-', ...chars.slice(3)] : chars
  const originalPosition = (index: number): number =>
    position(missingHyphen && index > 3 ? index - 1 : index)
  if (missingHyphen) {
    errors.push(issue(position(3), position(3), 'Separator', '-', chars[3],
      'The LLPIN hyphen is missing at this position.', 'Insert a hyphen after the first three letters.'))
  } else if (chars.length < expectedLength) {
    errors.push(issue(position(chars.length), position(chars.length), 'Length',
      `${expectedLength} characters`, `${chars.length} characters`,
      'The identifier is shorter than expected.', 'Check the source and add the missing characters.'))
  } else if (chars.length > expectedLength) {
    errors.push(issue(position(expectedLength), position(chars.length - 1), 'Length',
      `${expectedLength} characters`, chars.slice(expectedLength).join(''),
      'The identifier contains extra trailing characters.',
      'Check the source and remove any extra characters.'))
  }

  function checkCharacters(
    start: number, end: number, field: string, accepts: (char: string) => boolean,
    expected: string,
  ): void {
    for (let index = start; index < end && index < aligned.length; index++) {
      const char = aligned[index]
      if (!accepts(char)) {
        const pos = originalPosition(index)
        addCharacterError(issue(pos, pos, field, expected, char,
          `The ${field} contains an unexpected character.`,
          `Check the source and replace this character with ${expected}.`))
      }
    }
  }
  const alignedValue = (start: number, end: number): string => aligned.slice(start, end).join('')

  if (type === 'CIN') {
    checkCharacters(0, 1, 'Listing status', (char) => char === 'L' || char === 'U', 'L or U')
    checkCharacters(1, 6, 'NIC code', isDigit, 'a digit from 0 to 9')
    checkCharacters(6, 8, 'State code', isLetter, 'an uppercase letter A to Z')
    checkCharacters(8, 12, 'Incorporation year', isDigit, 'a digit from 0 to 9')
    checkCharacters(12, 15, 'Company type', isLetter, 'an uppercase letter A to Z')
    checkCharacters(15, 21, 'Registration number', isDigit, 'a digit from 0 to 9')

    const state = alignedValue(6, 8)
    const yearText = alignedValue(8, 12)
    const companyType = alignedValue(12, 15)
    const currentYear = options.currentYear ?? new Date().getFullYear()
    const minimumYear = options.minimumYear ?? 1850
    if (/^[A-Z]{2}$/.test(state) && !hasCode(stateCodes, state)) {
      errors.push(issue(position(6), position(7), 'State code', 'A recognised state or UT code',
        state, 'The state code is not in the current reference list.',
        'Check the registered state or ROC code on the incorporation certificate.'))
    }
    if (/^[0-9]{4}$/.test(yearText)) {
      const year = Number(yearText)
      if (year < minimumYear || year > currentYear) {
        errors.push(issue(position(8), position(11), 'Incorporation year',
          `${minimumYear} to ${currentYear}`, yearText, 'The incorporation year is outside the permitted range.',
          'Check the year on the incorporation certificate.'))
      }
    }
    if (/^[A-Z]{3}$/.test(companyType) && !hasCode(companyTypes, companyType)) {
      warnings.push(issue(position(12), position(14), 'Company type', 'A recognised company type',
        companyType, 'This company type is not in the current reference list.',
        'Confirm the company classification with MCA records.'))
    }
    if (errors.length === 0) {
      const details: CompanyDetails = {
        entityType: 'Company',
        listingStatus: aligned[0] === 'L' ? 'Listed' : 'Unlisted',
        nicCode: alignedValue(1, 6),
        stateCode: state,
        stateName: stateCodes[state],
        incorporationYear: Number(yearText),
        companyTypeCode: companyType,
        companyTypeName: hasCode(companyTypes, companyType) ? companyTypes[companyType] : 'Unrecognised company type',
        registrationNumber: alignedValue(15, 21),
      }
      entry.details = details
    }
  } else {
    checkCharacters(0, 3, 'LLPIN prefix', isLetter, 'an uppercase letter A to Z')
    checkCharacters(3, 4, 'Separator', (char) => char === '-', 'a hyphen')
    checkCharacters(4, 8, 'LLPIN number', isDigit, 'a digit from 0 to 9')
    if (errors.length === 0) {
      const details: LlpDetails = {
        entityType: 'LLP', listingStatus: 'Not applicable', nicCode: 'Not applicable',
        stateCode: 'Not applicable', stateName: 'Not applicable',
        incorporationYear: 'Not applicable', companyTypeCode: 'Not applicable',
        companyTypeName: 'Not applicable', registrationNumber: 'Not applicable',
      }
      entry.details = details
    }
  }
  finishCharacterErrors()
  errors.sort((a, b) => a.startPosition - b.startPosition)
  entry.valid = errors.length === 0
  return entry
}

export function parseBulkInput(input: string, options: ParseOptions = {}): ParseResult {
  const lines = splitLines(input)
  const entries: ParsedEntry[] = []
  const firstLine = new Map<string, number>()
  const summary = { total: 0, valid: 0, invalid: 0, companies: 0, llps: 0, duplicates: 0, skipped: 0, headersSkipped: 0 }
  const first = uppercaseAscii(lines[0].trim())
  const skipHeader = ['CIN', 'LLPIN', 'CIN/LLPIN'].includes(first) &&
    lines.slice(1).some((line) => line.trim() !== '')
  const fixedOptions = { ...options, currentYear: options.currentYear ?? new Date().getFullYear() }
  lines.forEach((line, index) => {
    if (index === 0 && skipHeader) {
      summary.headersSkipped++
      return
    }
    if (line.trim() === '') {
      summary.skipped++
      return
    }
    const entry = parseSingleEntry(line, index + 1, fixedOptions)
    const previous = firstLine.get(entry.normalized)
    if (previous !== undefined) {
      entry.duplicateOf = previous
      summary.duplicates++
    } else {
      firstLine.set(entry.normalized, index + 1)
    }
    entries.push(entry)
    summary.total++
    if (entry.valid) {
      summary.valid++
      if (entry.type === 'CIN') summary.companies++
      if (entry.type === 'LLPIN') summary.llps++
    } else {
      summary.invalid++
    }
  })
  return { entries, summary }
}

function splitLines(input: string): string[] {
  return input.split(/\r\n|\r|\n/)
}

export function countNonBlankLines(input: string): number {
  return splitLines(input).filter((line) => line.trim() !== '').length
}

export function countInputLines(input: string): number {
  return input.length === 0 ? 0 : splitLines(input).length
}

export interface AnatomyCharacter {
  value: string
  position: number
  invalid: boolean
}

export interface AnatomySegment {
  label: string
  characters: AnatomyCharacter[]
}

/** Describe the same positions used by validation for the detail view. */
export function describeAnatomy(entry: ParsedEntry): AnatomySegment[] {
  const chars = Array.from(entry.normalized)
  const leading = Array.from(entry.original).length - Array.from(entry.original.trimStart()).length
  const ranges: Array<[string, number, number]> = entry.type === 'CIN'
    ? [['Listing', 0, 1], ['NIC', 1, 6], ['State', 6, 8], ['Year', 8, 12], ['Type', 12, 15], ['Reg. no.', 15, 21]]
    : entry.type === 'LLPIN'
      ? [['Letters', 0, 3], ['Hyphen', 3, 4], ['Digits', 4, 8]]
      : [['Input', 0, chars.length]]
  const missingHyphen = entry.type === 'LLPIN' &&
    entry.errors.some((error) => error.field === 'Separator' && error.message.includes('missing'))
  if (missingHyphen) chars.splice(3, 0, '∅')
  const invalidPositions = new Set<number>()
  for (const error of entry.errors) {
    if (error.field === 'Identifier type' || error.field === 'Additional characters' ||
        (missingHyphen && error.field === 'Separator')) continue
    const end = Math.min(error.endPosition, leading + Array.from(entry.normalized).length)
    for (let pos = Math.max(leading + 1, error.startPosition); pos <= end; pos++) invalidPositions.add(pos)
  }
  const expectedEnd = ranges[ranges.length - 1][2]
  if (chars.length > expectedEnd) ranges.push(['Extra', expectedEnd, chars.length])
  return ranges.map(([label, start, end]) => ({
    label,
    characters: Array.from({ length: end - start }, (_, offset) => {
      const index = start + offset
      const position = leading + index + 1 - (missingHyphen && index > 3 ? 1 : 0)
      const value = chars[index] ?? '∅'
      return {
        value, position,
        invalid: value === '∅' || invalidPositions.has(position),
      }
    }),
  }))
}
