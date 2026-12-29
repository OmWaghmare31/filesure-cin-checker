import type { CheckerIssue, ParsedEntry } from '../types/checker'

function describeIssues(issues: readonly CheckerIssue[]): string {
  return issues.map((item) =>
    `${item.field} (${item.startPosition}–${item.endPosition}): ${item.message} Expected ${item.expected}; found ${item.actual}. ${item.fix}`,
  ).join('\n')
}

/** Quote CSV cells and double embedded quotes. */
function escapeCell(value: string | number | undefined): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

/** Return UTF-8-compatible CSV text with one row per parsed entry. */
export function exportCsv(entries: readonly ParsedEntry[]): string {
  const headers = [
    'Line', 'Original', 'Normalised', 'Format', 'Valid', 'Entity type',
    'Listing status', 'NIC code', 'State code', 'State name', 'Incorporation year',
    'Company type code', 'Company type name', 'Registration number', 'Duplicate of line',
    'Errors', 'Warnings',
  ]
  const rows = entries.map((entry) => {
    const details = entry.details
    return [
      entry.lineNumber, entry.original, entry.normalized, entry.type, entry.valid ? 'Yes' : 'No',
      details?.entityType, details?.listingStatus, details?.nicCode, details?.stateCode,
      details?.stateName, details?.incorporationYear, details?.companyTypeCode,
      details?.companyTypeName, details?.registrationNumber, entry.duplicateOf,
      describeIssues(entry.errors), describeIssues(entry.warnings),
    ]
  })
  return [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n')
}
