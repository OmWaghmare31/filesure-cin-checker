import type { CheckerIssue, ParsedEntry } from '../types/checker'
import { AnatomyStrip } from './AnatomyStrip'
import { stateCodeNotes } from '../data/stateCodes'

function IssueList({ issues, warning = false }: { issues: CheckerIssue[]; warning?: boolean }) {
  if (!issues.length) return null
  return <div className={warning ? 'issue-group warning-group' : 'issue-group error-group'}>
    <h4>{warning ? 'Warnings' : 'Fix these issues'}</h4>
    <ol>{issues.map((item, index) => <li key={index}>
      <strong>{item.field} · {item.startPosition === item.endPosition
        ? 'Position ' + item.startPosition : 'Positions ' + item.startPosition + '–' + item.endPosition}</strong>
      <span>{item.message} {item.fix}</span>
      <span className="issue-values">Expected {item.expected} · Found {item.actual}</span>
    </li>)}</ol>
  </div>
}

export function EntryDetails({ entry }: { entry: ParsedEntry }) {
  const stateNote = entry.details?.entityType === 'Company' &&
    Object.prototype.hasOwnProperty.call(stateCodeNotes, entry.details.stateCode)
    ? stateCodeNotes[entry.details.stateCode] : undefined
  return <div className="entry-details">
    <h4>Identifier breakdown</h4>
    <AnatomyStrip entry={entry} />
    {stateNote && <p className="state-note">State/ROC note · {stateNote}</p>}
    {entry.duplicateOf !== undefined && <p className="duplicate-note">
      Duplicate of row {entry.duplicateOf}.
    </p>}
    <IssueList issues={entry.errors} />
    <IssueList issues={entry.warnings} warning />
    {!entry.errors.length && !entry.warnings.length && <p className="detail-clear">No format issues found.</p>}
  </div>
}
