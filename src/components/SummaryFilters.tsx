import type { SummaryCounts } from '../types/checker'

export type ResultFilter = 'All' | 'Valid' | 'Invalid' | 'Company' | 'LLP' | 'Duplicates'

export const filters: ResultFilter[] = ['All', 'Valid', 'Invalid', 'Company', 'LLP', 'Duplicates']

export function SummaryFilters({ summary, filter, onFilter }: {
  summary: SummaryCounts
  filter: ResultFilter
  onFilter: (filter: ResultFilter) => void
}) {
  const metrics: Array<{ label: string; filter: ResultFilter; count: number; tone: string }> = [
    { label: 'Total', filter: 'All', count: summary.total, tone: 'neutral' },
    { label: 'Format valid', filter: 'Valid', count: summary.valid, tone: 'valid' },
    { label: 'Invalid format', filter: 'Invalid', count: summary.invalid, tone: 'invalid' },
    { label: 'Companies', filter: 'Company', count: summary.companies, tone: 'neutral' },
    { label: 'LLPs', filter: 'LLP', count: summary.llps, tone: 'neutral' },
    { label: 'Duplicates', filter: 'Duplicates', count: summary.duplicates, tone: 'warning' },
  ]
  return <>
  <section className="summary-strip" aria-label="Result summary">
    {metrics.map((metric) => <button type="button" key={metric.label}
      className={'metric metric-' + metric.tone + (filter === metric.filter ? ' metric-selected' : '')}
      aria-label={metric.label + ' ' + metric.count.toLocaleString('en-IN')}
      aria-pressed={filter === metric.filter} onClick={() => onFilter(metric.filter)}>
      <span className="metric-label">{metric.label}</span>
      <strong>{metric.count.toLocaleString('en-IN')}</strong>
    </button>)}
  </section>
  {(summary.skipped > 0 || summary.headersSkipped > 0) && <p className="summary-metadata">
    {summary.skipped > 0 && <span>Blank lines skipped: {summary.skipped.toLocaleString('en-IN')}</span>}
    {summary.headersSkipped > 0 && <span>Header lines skipped: {summary.headersSkipped.toLocaleString('en-IN')}</span>}
  </p>}
  </>
}
