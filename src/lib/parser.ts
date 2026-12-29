import type { ParsedEntry, SummaryCounts } from '../types/checker'

// Pure parsing and validation will be implemented in a later phase.
export interface ParseResult {
  entries: ParsedEntry[]
  summary: SummaryCounts
}

export function parseIdentifiers(_input: string): ParseResult {
  throw new Error('Parsing is not implemented yet.')
}
