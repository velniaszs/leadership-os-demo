import { useState } from 'react'
import { CalendarDays, Mail, MessagesSquare, ExternalLink, Cloud } from 'lucide-react'
import { connect, redirectUri, reportPath, type Connection } from '../integrations/microsoft'
import type { Resource } from '../model'
import { Briefing } from './Briefing'

const actions = { Calendar: CalendarDays, Email: Mail, Teams: MessagesSquare }
type Kind = keyof typeof actions

function describe(error: unknown) {
  if (error instanceof Error && 'errorCode' in error)
    return `Sign-in: ${error.errorCode}. Check pop-ups, app registration and consent.`
  return error instanceof Error ? error.message : 'Microsoft request failed.'
}

export function ReportCheck({ resource, connection }: { resource: Resource; connection?: Connection }) {
  const [message, setMessage] = useState('')
  if (!reportPath(resource.url)) return null
  if (!connection) return <p>Connect in Microsoft 365 to check report metadata.</p>
  return (
    <>
      <button
        className="secondary"
        disabled={message === 'Checking…'}
        onClick={async () => {
          setMessage('Checking…')
          try {
            setMessage(await connection.client.report(resource.url))
          } catch (e) {
            setMessage(describe(e))
          }
        }}
      >
        Check report access
      </button>
      <p aria-live="polite">{message}</p>
    </>
  )
}

export function Personal({
  connection,
  setConnection,
}: {
  connection?: Connection
  setConnection: (c?: Connection) => void
}) {
  const [appId, setId] = useState('')
  const [message, inform] = useState('')
  const [busy, wait] = useState(false)
  const [kind, select] = useState<Kind>('Calendar')
  const [when, schedule] = useState('')
  const [text, edit] = useState('Personal follow-up from Leadership OS')
  const [preview, review] = useState(false)
  const start = new Date(when)
  const end = new Date(start.getTime() + 30 * 60000)
  const valid = kind !== 'Calendar' || start.getTime() > Date.now()
  const reset = () => {
    review(false)
    inform('')
  }
  async function run(task: () => Promise<string>, writing = false) {
    if (busy) return
    wait(true)
    inform('')
    try {
      inform(await task())
    } catch (error) {
      inform(describe(error) + (writing ? ' Check Microsoft 365 before retrying.' : ''))
    } finally {
      wait(false)
      review(false)
    }
  }
  return (
    <>
      <h1>Microsoft 365</h1>
      <p>Personal mode · Self-only testing · No demo records shared</p>
      <Briefing />
      <section className="card live">
        <h2>
          <span className="badge blue">
            <Cloud size={20} />
          </span>{' '}
          {connection ? connection.me.userPrincipalName : 'Optional · Direct Graph actions'}
        </h2>
        {!connection ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              run(async () => {
                setConnection(await connect(appId.trim()))
                return 'Connected for this tab.'
              })
            }}
          >
            <p>
              Use an approved Entra single-page application with this redirect URI: <code>{redirectUri}</code>
              . Sign-in to a report alone does not grant this app access.
            </p>
            <label>
              Public application (client) ID
              <input
                required
                autoComplete="off"
                value={appId}
                onChange={(e) => setId(e.target.value)}
                placeholder="Application ID only, never a secret"
              />
            </label>
            <button className="primary" disabled={busy || !appId.trim()}>
              Sign in with Microsoft
            </button>
          </form>
        ) : (
          <>
            <button
              disabled={busy}
              className="link"
              onClick={() =>
                run(async () => {
                  await connection.client.disconnect()
                  setConnection()
                  edit('Personal follow-up from Leadership OS')
                  schedule('')
                  return 'Disconnected locally.'
                })
              }
            >
              Disconnect from dashboard
            </button>
            <div className="tabs">
              {(Object.keys(actions) as Kind[]).map((k) => {
                const Icon = actions[k]
                return (
                  <button
                    key={k}
                    disabled={busy}
                    className={kind === k ? 'active' : ''}
                    onClick={() => {
                      select(k)
                      reset()
                    }}
                  >
                    <Icon size={17} />
                    {k}
                  </button>
                )
              })}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!valid || !text.trim() || busy) return
                if (!preview) {
                  review(true)
                  inform('')
                  return
                }
                run(
                  () =>
                    kind === 'Calendar'
                      ? connection.client.hold(start, end, text)
                      : kind === 'Email'
                        ? connection.client.email(text, connection.me.mail)
                        : connection.client.teams(text),
                  true,
                )
              }}
            >
              {kind === 'Calendar' && (
                <>
                  <label>
                    30-minute private hold · {Intl.DateTimeFormat().resolvedOptions().timeZone}
                    <input
                      type="datetime-local"
                      required
                      disabled={busy || preview}
                      value={when}
                      onChange={(e) => {
                        schedule(e.target.value)
                        reset()
                      }}
                    />
                  </label>
                  {!preview && (
                    <button
                      type="button"
                      disabled={busy || !valid}
                      className="secondary"
                      onClick={() => run(() => connection.client.check(start, end))}
                    >
                      Check my calendar
                    </button>
                  )}
                  {when && !valid && <p>Choose a future start.</p>}
                </>
              )}
              <label>
                {kind === 'Calendar' ? 'Private notes' : 'Message'}
                <textarea
                  maxLength={2000}
                  required
                  disabled={busy || preview}
                  value={text}
                  onChange={(e) => {
                    edit(e.target.value)
                    reset()
                  }}
                />
              </label>
              <p>
                {kind === 'Calendar'
                  ? 'Your own calendar only. No attendees.'
                  : kind === 'Email'
                    ? `To: ${connection.me.mail || 'No primary mailbox available'}`
                    : 'Only a verified Teams self-chat. If none is found, sending is blocked.'}
              </p>
              <button
                className="primary"
                disabled={busy || !valid || !text.trim() || (kind === 'Email' && !connection.me.mail)}
              >
                {!preview
                  ? 'Review action'
                  : kind === 'Calendar'
                    ? 'Confirm private event'
                    : 'Confirm send to myself'}
              </button>
              {preview && (
                <button type="button" disabled={busy} onClick={reset}>
                  Cancel
                </button>
              )}
            </form>
          </>
        )}
        <p aria-live="polite">{busy ? 'Waiting for Microsoft…' : message}</p>
      </section>
      <h2 className="plain">Open in Microsoft 365</h2>
      <p>Use these without an app registration. They open the original apps, not an automatic connection.</p>
      <div className="quick liveLinks">
        {(Object.keys(actions) as Kind[]).map((k) => {
          const Icon = actions[k]
          return (
            <a
              key={k}
              className="card"
              target="_blank"
              rel="noopener noreferrer"
              href={
                {
                  Calendar: 'https://outlook.office.com/calendar/',
                  Email: 'https://outlook.office.com/mail/',
                  Teams: 'https://teams.microsoft.com/',
                }[k]
              }
            >
              <span className={'badge ' + (k === 'Email' ? 'blue' : k === 'Calendar' ? 'red' : '')}>
                <Icon size={19} />
              </span>
              {k}
              <ExternalLink size={14} />
            </a>
          )
        })}
      </div>
    </>
  )
}
