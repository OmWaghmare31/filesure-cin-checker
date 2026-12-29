import { useEffect, useMemo, useRef, useState } from 'react'
import type { ParsedEntry, ParseResult } from '../types/checker'
import { exportCsv } from '../lib/exportCsv'
import { EntryDetails } from './EntryDetails'
import { Icon } from './Icon'
import { filters, type ResultFilter } from './SummaryFilters'

const PAGE_SIZE = 50

function matchesFilter(entry: ParsedEntry, filter: ResultFilter): boolean {
  switch (filter) {
    case 'All': return true
    case 'Valid': return entry.valid
    case 'Invalid': return !entry.valid
    case 'Company': return entry.valid && entry.type === 'CIN'
    case 'LLP': return entry.valid && entry.type === 'LLPIN'
    case 'Duplicates': return entry.duplicateOf !== undefined
  }
}

function StatusBadge({ entry }: { entry: ParsedEntry }) {
  return <span className={'status-badge ' + (entry.valid ? 'status-valid' : 'status-invalid')}>
    <span className="status-dot" />{entry.valid ? 'Format valid' : 'Invalid format'}
  </span>
}

function Notes({ entry }: { entry: ParsedEntry }) {
  return <div className="notes">
    {entry.errors.length > 0 && <span className="note-error">{entry.errors.length} {entry.errors.length === 1 ? 'issue' : 'issues'}</span>}
    {entry.warnings.length > 0 && <span className="note-warning">{entry.warnings.length} {entry.warnings.length === 1 ? 'warning' : 'warnings'}</span>}
    {entry.duplicateOf !== undefined && <span className="note-warning">Duplicate of #{entry.duplicateOf}</span>}
    {!entry.errors.length && !entry.warnings.length && entry.duplicateOf === undefined && <span className="muted">No issues</span>}
  </div>
}

function displayFields(entry: ParsedEntry) {
  const na = entry.type === 'LLPIN' ? 'N/A' : '—'
  return {
    entity: entry.details?.entityType ?? '—',
    listing: entry.type === 'LLPIN' ? 'N/A' : entry.details?.listingStatus ?? na,
    state: entry.type === 'LLPIN' ? 'N/A' : entry.details?.stateName ?? na,
    year: entry.type === 'LLPIN' ? 'N/A' : entry.details?.incorporationYear ?? na,
    companyType: entry.type === 'LLPIN' ? 'N/A' : entry.details?.companyTypeName ?? na,
  }
}

function downloadCsv(entries: ParsedEntry[]) {
  const blob = new Blob([exportCsv(entries)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'filesure-check-results.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ResultsView({ result, filter, onFilter, needsRecheck }: {
  result: ParseResult
  filter: ResultFilter
  onFilter: (filter: ResultFilter) => void
  needsRecheck: boolean
}) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [expanded, setExpanded] = useState<Set<number>>(() => new Set())
  const [feedback, setFeedback] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  useEffect(() => { setPage(0) }, [filter])

  const matching = useMemo(() => {
    const query = search.trim().toLowerCase()
    return result.entries.filter((entry) => matchesFilter(entry, filter) &&
      (!query || [entry.normalized, entry.type, String(entry.lineNumber),
        ...Object.values(entry.details ?? {})].join(' ').toLowerCase().includes(query)))
  }, [result, filter, search])
  const pageCount = Math.ceil(matching.length / PAGE_SIZE)
  const currentPage = Math.min(page, Math.max(0, pageCount - 1))
  const firstRow = currentPage * PAGE_SIZE
  const visible = matching.slice(firstRow, firstRow + PAGE_SIZE)

  function toggle(line: number) {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(line)) next.delete(line)
      else next.add(line)
      return next
    })
  }

  async function copy(valid: boolean) {
    const entries = result.entries.filter((entry) => entry.valid === valid)
    try {
      await navigator.clipboard.writeText(entries.map((entry) => valid ? entry.normalized : entry.original).join('\n'))
      setFeedback('Copied!')
    } catch {
      setFeedback('Could not copy. Please check your browser clipboard permissions.')
    }
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setFeedback(''), 2500)
  }

  return <section className="surface results-card" aria-labelledby="results-title">
    <div className="results-heading">
      <div><h2 id="results-title">Validation results</h2><p>Review a row for its character breakdown and notes.</p></div>
      <div className="result-actions">
        <button type="button" className="button secondary" disabled={needsRecheck || !result.summary.total}
          onClick={() => downloadCsv(result.entries)}><Icon name="download" />Export CSV</button>
        <button type="button" className="button secondary" disabled={needsRecheck || !result.summary.valid}
          onClick={() => void copy(true)}><Icon name="copy" />Copy valid</button>
        <button type="button" className="button secondary" disabled={needsRecheck || !result.summary.invalid}
          onClick={() => void copy(false)}><Icon name="copy" />Copy invalid</button>
      </div>
    </div>
    <div className="copy-feedback" role="status">{feedback}</div>
    <div className="results-controls">
      <div className="search-box"><Icon name="search" />
        <label className="sr-only" htmlFor="result-search">Search results</label>
        <input id="result-search" type="search" placeholder="Search code, state or type" value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(0) }} />
      </div>
      <div className="filter-pills" aria-label="Filter results">
        {filters.map((item) => <button type="button" key={item} aria-pressed={filter === item}
          className={filter === item ? 'pill active' : 'pill'} onClick={() => onFilter(item)}>
          {item === 'Valid' ? 'Format valid' : item === 'Invalid' ? 'Invalid format' : item}</button>)}
      </div>
    </div>
    <p className="showing-count" aria-live="polite">{matching.length === 0 ? 'Showing 0' :
      'Showing ' + (firstRow + 1).toLocaleString('en-IN') + '–' + (firstRow + visible.length).toLocaleString('en-IN')
    } of {matching.length.toLocaleString('en-IN')} matching rows</p>
    {visible.length === 0 ? <div className="no-results">No rows match this search or filter.</div> : <>
      <div className="desktop-results">
        <table>
          <colgroup><col style={{ width: '5%' }} /><col style={{ width: '23%' }} /><col style={{ width: '9%' }} />
            <col style={{ width: '9%' }} /><col style={{ width: '10%' }} /><col style={{ width: '12%' }} />
            <col style={{ width: '7%' }} /><col style={{ width: '13%' }} /><col style={{ width: '12%' }} /></colgroup>
          <thead><tr>{['Row #', 'Code', 'Status', 'Entity type', 'Listing (per CIN)', 'State', 'Year', 'Company type', 'Issues / notes']
            .map((title) => <th scope="col" key={title}>{title}</th>)}</tr></thead>
          <tbody>{visible.map((entry) => {
            const fields = displayFields(entry)
            const open = expanded.has(entry.lineNumber)
            const id = 'desktop-detail-' + entry.lineNumber
            return <ResultRows key={entry.lineNumber} entry={entry} fields={fields} open={open} id={id}
              onToggle={() => toggle(entry.lineNumber)} />
          })}</tbody>
        </table>
      </div>
      <div className="mobile-results">{visible.map((entry) => {
        const fields = displayFields(entry)
        const open = expanded.has(entry.lineNumber)
        const id = 'mobile-detail-' + entry.lineNumber
        return <article className="mobile-result" key={entry.lineNumber} onClick={() => toggle(entry.lineNumber)}>
          <button type="button" className="mobile-result-toggle" aria-expanded={open} aria-controls={id}
            onClick={(event) => { event.stopPropagation(); toggle(entry.lineNumber) }}>
            <span className="mobile-row-label">Row {entry.lineNumber}</span><StatusBadge entry={entry} />
            <Icon name="chevron" className={open ? 'chevron open' : 'chevron'} />
            <span className="identifier-code">{entry.normalized}</span>
          </button>
          <dl className="mobile-fields">
            {[['Entity type', fields.entity], ['Listing (per CIN)', fields.listing], ['State', fields.state],
              ['Year', fields.year], ['Company type', fields.companyType]].map(([label, value]) =>
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
          <Notes entry={entry} />
          <div id={id} hidden={!open} onClick={(event) => event.stopPropagation()}>
            {open && <EntryDetails entry={entry} />}
          </div>
        </article>
      })}</div>
    </>}
    {pageCount > 1 && <nav className="pagination" aria-label="Results pages">
      <button type="button" className="button secondary" disabled={currentPage === 0}
        onClick={() => setPage(currentPage - 1)}>Previous</button>
      <span>Page {currentPage + 1} of {pageCount.toLocaleString('en-IN')}</span>
      <button type="button" className="button secondary" disabled={currentPage + 1 >= pageCount}
        onClick={() => setPage(currentPage + 1)}>Next</button>
    </nav>}
  </section>
}

function ResultRows({ entry, fields, open, id, onToggle }: {
  entry: ParsedEntry
  fields: ReturnType<typeof displayFields>
  open: boolean
  id: string
  onToggle: () => void
}) {
  return <>
    <tr className="result-row" onClick={onToggle}>
      <td className="row-number">{entry.lineNumber}</td>
      <td><button type="button" className="code-toggle" aria-expanded={open} aria-controls={id}
        onClick={(event) => { event.stopPropagation(); onToggle() }}>
        <Icon name="chevron" className={open ? 'chevron open' : 'chevron'} />
        <span className="identifier-code">{entry.normalized}</span>
      </button></td>
      <td><StatusBadge entry={entry} /></td><td>{fields.entity}</td><td>{fields.listing}</td>
      <td>{fields.state}</td><td>{fields.year}</td><td>{fields.companyType}</td><td><Notes entry={entry} /></td>
    </tr>
    <tr id={id} hidden={!open}><td colSpan={9} className="detail-cell">
      {open && <EntryDetails entry={entry} />}
    </td></tr>
  </>
}
