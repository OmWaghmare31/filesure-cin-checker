import { parseSingleEntry } from '../lib/parser'
import { AnatomyStrip } from './AnatomyStrip'
import { Icon } from './Icon'

const examples = [
  { title: 'CIN', description: 'Company identifier', length: '21 characters', entry: parseSingleEntry('L17110MH1973PLC019786') },
  { title: 'LLPIN', description: 'LLP identifier', length: '8 characters', entry: parseSingleEntry('AAA-1234') },
]

export function FormatGuide() {
  return <aside className="surface guide-card" aria-labelledby="guide-title">
    <div className="guide-heading"><Icon name="layers" /><h2 id="guide-title">Format reference</h2></div>
    <p className="guide-intro">A quick view of the two supported formats.</p>
    {examples.map((example) => <div className="guide-example" key={example.title}>
      <div className="example-heading"><span className="format-tag">{example.title}</span>
        <span>{example.length}</span></div>
      <h3>{example.description}</h3>
      <AnatomyStrip entry={example.entry} />
    </div>)}
  </aside>
}
