import { useMemo, useState } from 'react'
import { Header } from './components/Header'
import { InputCard } from './components/InputCard'
import { FormatGuide } from './components/FormatGuide'
import { SummaryFilters, type ResultFilter } from './components/SummaryFilters'
import { ResultsView } from './components/ResultsView'
import { Icon } from './components/Icon'
import { countInputLines, countNonBlankLines, parseBulkInput } from './lib/parser'
import { sampleBulkInput } from './lib/sampleData'
import type { ParseResult } from './types/checker'

export default function App() {
  const [input, setInput] = useState('')
  const [needsRecheck, setNeedsRecheck] = useState(false)
  const [confirmSample, setConfirmSample] = useState(false)
  const [result, setResult] = useState<ParseResult | null>(null)
  const [filter, setFilter] = useState<ResultFilter>('All')
  const [message, setMessage] = useState('')
  const [revision, setRevision] = useState(0)
  const count = useMemo(() => countNonBlankLines(input), [input])
  const lineCount = useMemo(() => countInputLines(input), [input])

  function updateInput(value: string) {
    if (result && value !== input) setNeedsRecheck(true)
    setInput(value)
    setConfirmSample(false)
    if (countNonBlankLines(value) === 0) {
      setResult(null)
      setNeedsRecheck(false)
      setFilter('All')
    }
    setMessage('')
  }

  function check() {
    if (!count) {
      setResult(null)
      setNeedsRecheck(false)
      setFilter('All')
      setMessage('Enter at least one CIN or LLPIN to check.')
      return
    }
    setResult(parseBulkInput(input))
    setNeedsRecheck(false)
    setConfirmSample(false)
    setFilter('All')
    setMessage('')
    setRevision((previous) => previous + 1)
  }

  function clear() {
    setInput('')
    setNeedsRecheck(false)
    setConfirmSample(false)
    setResult(null)
    setFilter('All')
    setMessage('')
  }

  function loadSample() {
    updateInput(sampleBulkInput)
    setMessage('Sample identifiers loaded. Select Check codes to review them.')
  }

  return <>
    <Header />
    <main className="page-shell">
      <div className="page-intro">
        <div className="eyebrow"><span className="eyebrow-line" />Corporate identifiers</div>
        <h1>Bulk identifier checker</h1>
        <p>Check the format of Indian CINs and LLPINs, one line at a time.</p>
      </div>
      <div className="workspace-grid">
        <InputCard value={input} count={count} lineCount={lineCount} message={message}
          onChange={updateInput} onCheck={check}
          confirmSample={confirmSample} onReplace={loadSample}
          onCancel={() => setConfirmSample(false)}
          onSample={() => { if (input.length) setConfirmSample(true); else loadSample() }}
          onClear={clear} />
        <FormatGuide />
      </div>
      {result && <div className="results-area">
        <div className="results-section-heading"><div><div className="eyebrow"><span className="eyebrow-line" />Check summary</div>
          <h2>Results overview</h2></div>
          {needsRecheck && <span className="stale-note" role="status">Input changed — recheck to update results</span>}
        </div>
        <SummaryFilters summary={result.summary} filter={filter} onFilter={setFilter} />
        <ResultsView key={revision} result={result} filter={filter} onFilter={setFilter} needsRecheck={needsRecheck} />
      </div>}
      <footer className="page-footer"><Icon name="file" /><span>FileSure · Offline format checker</span></footer>
    </main>
  </>
}
