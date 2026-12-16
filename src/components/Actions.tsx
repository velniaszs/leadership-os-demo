import { useState } from 'react'
import { CalendarPlus, Copy, Download, FileText, MessageSquare, Sparkles } from 'lucide-react'
import { cost, team, shift, suggestion, type Action } from '../model'

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function calendarText(value: string) {
  return value
    .replaceAll('\\', '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&')
}
function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}
function fold(line: string) {
  let bytes = 0,
    output = ''
  const encoder = new TextEncoder()
  for (const c of line) {
    const n = encoder.encode(c).length
    if (bytes + n > 75) {
      output += '\r\n '
      bytes = 1
    }
    output += c
    bytes += n
  }
  return output
}
export function eventFile(title: string, text: string, when: string, minutes: number) {
  const start = new Date(when)
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Leadership OS//Demo//EN',
    'BEGIN:VEVENT',
    `UID:${crypto.randomUUID()}@leadership.local`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + minutes * 60000))}`,
    `SUMMARY:${calendarText(title)}`,
    `DESCRIPTION:${calendarText(text)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}

export function Actions({
  source,
  action,
  today,
  facts,
  comparable,
}: {
  source: string
  action?: Action
  today: string
  facts: string
  comparable: boolean
}) {
  const [kind, setKind] = useState<'brief' | 'meeting' | 'teams'>()
  const [text, edit] = useState('')
  const [title, rename] = useState('')
  const [when, reschedule] = useState(`${shift(today, 1)}T10:00`)
  const [minutes, duration] = useState(30)
  const [status, inform] = useState('')
  const person = source === team
  const subject = action?.title ?? (source === cost ? 'Northwind cost review' : source)
  const next = suggestion(source)
  const recommendation = person ? 'Prepare a 1:1' : action ? 'Draft a Teams reminder' : 'Create a brief'
  function prepare(type: 'brief' | 'meeting' | 'teams') {
    setKind(type)
    inform('')
    if (type === 'meeting') {
      rename(person ? (action?.id === '1' ? '1:1 with Maya' : 'Team 1:1') : subject)
      edit(
        person
          ? '1. What’s going well?\n2. What’s getting in the way?\n3. Which development goal should we focus on?\n4. Agree on an owner and a follow-up date.'
          : `${subject}\n\nReview the available evidence.\n${next}.\nAgree on a decision and a follow-up date.`,
      )
    } else if (type === 'teams') {
      edit(
        `Hi ${action?.owner ?? 'team'}, a quick reminder about ${subject}. Could you share an update${action ? ` by ${action.due}` : ''} and flag anything blocking progress?`,
      )
    } else {
      edit(
        `# ${subject}\n\nDemo · ${today} · ${source}\n\n## Evidence\n${facts}\n\n## Assessment\n${comparable ? 'The adverse movement warrants a review. These figures alone cannot distinguish scope growth from staffing or timing effects.' : 'No verified comparison is available. Confirm the current position before drawing conclusions.'}\n\n## Next action\n${next}.\n\nOwner: ${action?.owner ?? 'Jordan'}\nFollow up: ${action?.due ?? shift(today, 3)}`,
      )
    }
  }
  const options = [
    { id: 'meeting', icon: CalendarPlus, label: person ? 'Prepare a 1:1' : 'Plan meeting' },
    { id: 'brief', icon: FileText, label: 'Create a brief' },
    { id: 'teams', icon: MessageSquare, label: 'Draft a Teams reminder' },
  ] as const
  return (
    <section className="actions">
      <h3>
        <Sparkles size={16} /> Suggested actions
      </h3>
      {!kind ? (
        options
          .slice()
          .sort((a, b) => Number(b.label === recommendation) - Number(a.label === recommendation))
          .map(({ id, icon: Icon, label }) => (
            <button key={id} onClick={() => prepare(id)}>
              <Icon size={17} />
              {label}
              {label === recommendation && <span className="tag violet">Suggested</span>}
            </button>
          ))
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (kind === 'meeting') {
              download(
                'leadership-meeting.ics',
                eventFile(title, text, when, minutes),
                'text/calendar;charset=utf-8',
              )
              inform(
                'Calendar file prepared. Import it, check availability and add attendees in your calendar. No invitation sent.',
              )
            } else if (kind === 'brief') {
              download('leadership-brief.md', text, 'text/markdown;charset=utf-8')
              inform('Markdown document prepared locally.')
            } else {
              navigator.clipboard.writeText(text).then(
                () => inform('Copied. Paste in Teams and choose Send or Schedule send. Nothing sent here.'),
                () => inform('Clipboard unavailable. Select the text and copy manually.'),
              )
            }
          }}
        >
          {kind === 'meeting' && (
            <>
              <label>
                Meeting title
                <input required value={title} onChange={(e) => rename(e.target.value)} />
              </label>
              <label>
                Start · device local time
                <input
                  required
                  type="datetime-local"
                  value={when}
                  onChange={(e) => reschedule(e.target.value)}
                />
              </label>
              <label>
                Duration
                <select value={minutes} onChange={(e) => duration(Number(e.target.value))}>
                  {[15, 30, 45, 60].map((n) => (
                    <option value={n} key={n}>
                      {n} minutes
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <label>
            {kind === 'brief' ? 'Editable analysis' : kind === 'teams' ? 'Teams message' : 'Agenda'}
            <textarea
              rows={kind === 'brief' ? 12 : 5}
              value={text}
              onChange={(e) => {
                edit(e.target.value)
                inform('')
              }}
            />
          </label>
          <p>
            Local template ·{' '}
            {kind === 'meeting'
              ? 'No calendar access or booking.'
              : kind === 'teams'
                ? 'Not connected to Teams.'
                : 'Review before sharing.'}
          </p>
          <button className="primary" disabled={!text.trim() || (kind === 'meeting' && !title.trim())}>
            {kind === 'teams' ? <Copy size={15} /> : <Download size={15} />}
            {kind === 'teams' ? 'Copy reminder' : kind === 'meeting' ? 'Download .ics' : 'Download document'}
          </button>
          <button type="button" onClick={() => setKind(undefined)}>
            Back
          </button>
          {status && <p aria-live="polite">{status}</p>}
        </form>
      )}
    </section>
  )
}
