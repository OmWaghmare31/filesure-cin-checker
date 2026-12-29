import { Icon } from './Icon'

interface InputCardProps {
  value: string
  count: number
  lineCount: number
  message: string
  confirmSample: boolean
  onChange: (value: string) => void
  onCheck: () => void
  onSample: () => void
  onReplace: () => void
  onCancel: () => void
  onClear: () => void
}

export function InputCard({ value, count, lineCount, message, confirmSample, onChange, onCheck, onSample, onReplace, onCancel, onClear }: InputCardProps) {
  return <section className="surface input-card" aria-labelledby="input-title">
    <div className="card-heading">
      <span className="section-icon"><Icon name="file" /></span>
      <div><h2 id="input-title">Enter identifiers</h2><p>Paste one CIN or LLPIN per line.</p></div>
    </div>
    <label className="sr-only" htmlFor="identifier-input">CIN and LLPIN input</label>
    <textarea id="identifier-input" value={value} onChange={(event) => onChange(event.target.value)}
      placeholder={'L17110MH1973PLC019786\nAAA-1234'} spellCheck={false}
      aria-describedby="input-count input-message" />
    <div className="input-meta"><span id="input-count">{count.toLocaleString('en-IN')} non-blank {count === 1 ? 'line' : 'lines'}</span>
      <span>One identifier per line</span></div>
    <div id="input-message" className="input-message" role="status">{message}</div>
    {lineCount > 5000 && <p className="large-input-note" role="status">
      This input has over 5,000 lines. All non-blank lines will be checked; results appear 50 at a time.
    </p>}
    <div className="input-actions">
      <button className="button primary" type="button" onClick={onCheck}><Icon name="check" />Check codes</button>
      <button className="button secondary" type="button" onClick={onSample}><Icon name="layers" />Load sample</button>
      <button className="button text-button" type="button" disabled={value.length === 0} onClick={onClear}>Clear</button>
    </div>
    {confirmSample && <div className="sample-confirm" role="group" aria-label="Confirm sample replacement">
      <span>Replace current text?</span>
      <button className="button secondary" type="button" onClick={onReplace}>Replace</button>
      <button className="button text-button" type="button" onClick={onCancel}>Cancel</button>
    </div>}
  </section>
}
