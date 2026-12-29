import { describeAnatomy } from '../lib/parser'
import type { ParsedEntry } from '../types/checker'

export function AnatomyStrip({ entry }: { entry: ParsedEntry }) {
  return <div className="anatomy-strip" aria-label="Identifier character breakdown">
    {describeAnatomy(entry).map((segment) => <div className="anatomy-segment" key={segment.label}>
      <div className="anatomy-characters">
        {segment.characters.map((char, index) => <span key={index}
          className={char.invalid ? 'anatomy-char char-invalid' : 'anatomy-char'}
          title={'Position ' + char.position + (char.invalid ? ', needs attention' : '')}>
          {char.value}
        </span>)}
      </div>
      <span className="anatomy-label">{segment.label}</span>
    </div>)}
  </div>
}
