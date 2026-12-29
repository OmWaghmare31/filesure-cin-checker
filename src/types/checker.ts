export type IdentifierType = 'CIN' | 'LLPIN' | 'unknown'

export interface CheckerIssue {
  positions: number[]
  expected: string
  actual: string
  fix: string
}

export type CheckerError = CheckerIssue
export type CheckerWarning = CheckerIssue

export interface ParsedEntry {
  lineNumber: number
  original: string
  normalized: string
  type: IdentifierType
  valid: boolean
  errors: CheckerError[]
  warnings: CheckerWarning[]
  duplicateOf?: number
}

export interface SummaryCounts {
  valid: number
  invalid: number
  skipped: number
  duplicates: number
}
