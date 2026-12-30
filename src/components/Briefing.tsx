import { useState } from 'react'
import { CalendarDays, Mail, MessagesSquare, RefreshCw } from 'lucide-react'

type Section = {
  name: 'Calendar' | 'Email' | 'Teams'
  error?: string
  incomplete: boolean
  count: number
  items: { time: string; title: string; action: string }[]
}
type Result = {
  asOf?: string
  sections?: Section[]
  error?: string
  signIn?: string
  needsLogin?: boolean
  ready?: boolean
}
const sources = {
  Calendar: [CalendarDays, 'https://outlook.office.com/calendar/', 'Upcoming or in progress', 'red'],
  Email: [Mail, 'https://outlook.office.com/mail/', 'High importance or unread', 'blue'],
  Teams: [MessagesSquare, 'https://teams.microsoft.com/', 'Chat updates, not message contents', 'mint'],
} as const

export function Briefing() {
  const [result, set] = useState<Result>({})
  const [busy, wait] = useState(false)
  async function load(login = false) {
    wait(true)
    set({})
    try {
      const response = await fetch(login ? '/api/workiq/login' : '/api/briefing', {
        method: 'POST',
        headers: { 'X-Leadership-OS': 'personal' },
      })
      if (!response.ok) throw Error()
      set(await response.json())
    } catch {
      set({ error: 'Cannot reach the local Work IQ reader. Restart the dashboard.' })
    } finally {
      wait(false)
    }
  }
  return (
    <section className="card live">
      <h2>Today’s briefing · Work IQ</h2>
      <p>
        Read today’s calendar, mail subjects and Teams chat activity from your Copilot Work IQ account. No app
        ID needed here. No sends or changes.
      </p>
      {result.needsLogin ? (
        <>
          <p>The dashboard runtime needs its own Work IQ sign-in.</p>
          <button className="primary" onClick={() => load(true)}>
            Connect Work IQ
          </button>
        </>
      ) : (
        <>
          {result.signIn && (
            <a href={result.signIn} target="_blank" rel="noreferrer">
              Sign in with Microsoft, then refresh this briefing
            </a>
          )}
          {result.ready && <p>Sign-in available. Refresh to check access.</p>}
          <button className="primary" disabled={busy} onClick={() => load()}>
            <RefreshCw size={16} />
            {busy ? 'Connecting…' : result.asOf || result.signIn ? 'Refresh briefing' : 'Load live briefing'}
          </button>
        </>
      )}
      {result.error && <p role="alert">{result.error}</p>}
      {result.asOf && <p>Checked {new Date(result.asOf).toLocaleString()} · Up to five items per source</p>}
      {result.sections?.map((section) => {
        const [Icon, url, label, color] = sources[section.name]
        return (
          <section key={section.name} className="box">
            <h3>
              <span className={'badge ' + color}>
                <Icon size={18} />
              </span>
              {section.name}
            </h3>
            <small>{label}</small>
            {section.error ? (
              <p>{section.error}</p>
            ) : (
              <>
                {section.items.map((item, i) => (
                  <p key={i}>
                    <b>
                      {item.time} · {item.title}
                    </b>
                    <small>{item.action}</small>
                  </p>
                ))}
                {!section.count && <p>No matching items in the returned data.</p>}
                {section.incomplete && (
                  <small>
                    Partial coverage · Up to 50 records checked. Open the source for the full list.
                  </small>
                )}
              </>
            )}
            <a href={url} target="_blank" rel="noreferrer">
              Open {section.name} ↗
            </a>
          </section>
        )
      })}
      {result.sections && (
        <button className="secondary" onClick={() => set({})}>
          Clear briefing
        </button>
      )}
    </section>
  )
}
