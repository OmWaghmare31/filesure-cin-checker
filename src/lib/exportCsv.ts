import type { ParsedEntry } from '../types/checker'

export function exportCsv(_entries: readonly ParsedEntry[]): string {
  throw new Error('CSV export is not implemented yet.')
}
