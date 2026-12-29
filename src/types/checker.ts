export type IdentifierType = 'CIN' | 'LLPIN' | 'unknown'

export interface CheckerIssue {
  /** One-based Unicode code-point positions in the original line, inclusive. */
  startPosition: number
  endPosition: number
  field: string
  expected: string
  actual: string
  message: string
  fix: string
}

export type CheckerError = CheckerIssue
export type CheckerWarning = CheckerIssue

export interface CompanyDetails {
  entityType: 'Company'
  listingStatus: 'Listed' | 'Unlisted'
  nicCode: string
  stateCode: string
  stateName: string
  incorporationYear: number
  companyTypeCode: string
  companyTypeName: string
  registrationNumber: string
}

export interface LlpDetails {
  entityType: 'LLP'
  listingStatus: 'Not applicable'
  nicCode: 'Not applicable'
  stateCode: 'Not applicable'
  stateName: 'Not applicable'
  incorporationYear: 'Not applicable'
  companyTypeCode: 'Not applicable'
  companyTypeName: 'Not applicable'
  registrationNumber: 'Not applicable'
}

export interface ParsedEntry {
  lineNumber: number
  original: string
  normalized: string
  type: IdentifierType
  valid: boolean
  errors: CheckerError[]
  warnings: CheckerWarning[]
  duplicateOf?: number
  details?: CompanyDetails | LlpDetails
}

export interface SummaryCounts {
  total: number
  valid: number
  invalid: number
  companies: number
  llps: number
  duplicates: number
  skipped: number
  headersSkipped: number
}

export interface ParseResult {
  entries: ParsedEntry[]
  summary: SummaryCounts
}
