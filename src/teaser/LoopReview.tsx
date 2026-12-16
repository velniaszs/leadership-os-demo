import { useState } from 'react'
import { CalendarPlus, Check } from 'lucide-react'
import { download, eventFile } from '../components/Actions'
import { loopSnapshot, type Person } from './team'

type Review = {
  date: string
  summary: string
  managerActions: string[]
  employeeActions: string[]
  completedActions?: string[]
  agenda: string
  sections?: string[]
}

function sample(person: Person): Review {
  const first = person.name.split(' ')[0]
  return {
    sections:
      person.id === 0
        ? ['Highlights', 'Growth goals', 'Customer outcomes', 'Support needed', 'Next steps']
        : undefined,
    date: '25 November 2026 · Example',
    summary: `You discussed a possible next step with ${first}: ${person.focus.toLowerCase()}. You agreed to revisit the opportunity together.`,
    managerActions: ['Identify a suitable assignment.', 'Find a colleague who can offer feedback.'],
    employeeActions: ['Check which part they want to own.', 'Review their proposed first step.'],
    agenda: `5 min · What has changed since we last spoke?\n10 min · ${person.focus}: what would success look like?\n5 min · What support would help?\n5 min · Agree on owners and dates.`,
  }
}

function Checklist({
  title,
  items,
  checked,
  change,
}: {
  title: string
  items: string[]
  checked: string[]
  change: (next: string[]) => void
}) {
  return (
    <section className="one-checks">
      <h3>
        {title}
        <small>
          {items.filter((item) => checked.includes(item)).length}/{items.length}
        </small>
      </h3>
      {items.map((item) => (
        <label key={item}>
          <input
            type="checkbox"
            checked={checked.includes(item)}
            onChange={(e) =>
              change(e.target.checked ? [...checked, item] : checked.filter((v) => v !== item))
            }
          />
          <span>{item}</span>
        </label>
      ))}
    </section>
  )
}

export function LoopReview({
  person,
  checked,
  mark,
  actions,
  setActions,
  agenda,
  saveAgenda,
}: {
  person: Person
  checked: string[] | null
  mark: (items: string[], total: number) => void
  actions?: string[]
  setActions: (next: string[]) => void
  agenda?: string
  saveAgenda: (value: string) => void
}) {
  const review = sample(person)
  const [draft, edit] = useState(agenda ?? review.agenda)
  const [scheduling, schedule] = useState(false)
  const [when, setWhen] = useState('')
  const first = person.name.split(' ')[0]
  const sections = review.sections
  const filled = checked ?? sections?.slice(0, loopSnapshot.filled) ?? []
  const completed = actions ?? review.completedActions ?? []
  const start = new Date(when)
  const future = start.getTime() > Date.now()
  return (
    <div className="one-review">
      <section>
        <div className="between">
          <h3>Last 1:1</h3>
          <small>{review.date}</small>
        </div>
        <p>{review.summary}</p>
        {sections && (
          <div className="loop-row">
            <details>
              <summary>
                {filled.length}/{sections.length} filled · {checked === null ? loopSnapshot.date : 'Manual'}
              </summary>
              <Checklist
                title="Performance & career review"
                items={sections}
                checked={filled}
                change={(items) => mark(items, sections.length)}
              />
              <small>Count sections with content, not actions or performance. No automatic sync.</small>
            </details>
          </div>
        )}
      </section>
      <Checklist title="Your actions" items={review.managerActions} checked={completed} change={setActions} />
      <Checklist
        title={`Follow up with ${first}`}
        items={review.employeeActions}
        checked={completed}
        change={setActions}
      />
      <section>
        <label>
          <b>Proposed agenda · 25 min</b>
          <textarea rows={6} value={draft} onChange={(e) => edit(e.target.value)} />
        </label>
        <div className="one-buttons">
          <button
            className="secondary"
            disabled={!draft.trim() || agenda === draft.trim()}
            onClick={() => saveAgenda(draft.trim())}
          >
            <Check size={16} />
            {agenda === draft.trim() ? 'Saved' : 'Save agenda'}
          </button>
          <button className="primary" aria-expanded={scheduling} onClick={() => schedule(!scheduling)}>
            <CalendarPlus size={16} />
            Prepare calendar file
          </button>
        </div>
        {scheduling && (
          <div className="box">
            <label>
              Start · {Intl.DateTimeFormat().resolvedOptions().timeZone}
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
            </label>
            {future ? (
              <button
                className="secondary"
                onClick={() =>
                  download(
                    'example-meeting.ics',
                    eventFile(`1:1 with ${first}`, draft, when, 25),
                    'text/calendar;charset=utf-8',
                  )
                }
              >
                Download .ics
              </button>
            ) : (
              <small>Choose a future start time.</small>
            )}
            <small>Local calendar file only. No meeting is booked or sent.</small>
          </div>
        )}
        <small>Checks and saved agendas last until Reset or reload. They don’t edit Loop.</small>
      </section>
    </div>
  )
}
