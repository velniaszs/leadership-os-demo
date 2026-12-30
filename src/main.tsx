import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  CircleCheck,
  Clock3,
  Database,
  ExternalLink,
  LayoutGrid,
  Library,
  Mountain,
  Pin,
  Plus,
  Search,
  Sparkles,
  Sunrise,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react'
import {
  cost,
  team,
  home,
  start,
  shift,
  format,
  evidence,
  euro,
  history,
  initial,
  modes,
  suggestion,
  type Action,
  type Resource,
  type Workspace,
  type Mode,
} from './model'
import './style.css'
import './navigation.css'
import { ProfileMenu } from './components/ProfileMenu'
import { Actions } from './components/Actions'
import { Personal, ReportCheck } from './components/Personal'
import type { Connection } from './integrations/microsoft'
import { Guide } from './components/Guide'

async function request(path: string, options?: RequestInit) {
  const response = await fetch('/api/' + path, options)
  const body = await response.json()
  if (!response.ok) throw Error(String(body))
  return body
}

function Trend() {
  const [index, select] = useState(5)
  const points = history.map((v, i) => `${10 + i * 56},${110 - v.value / 75}`).join(' ')
  return (
    <>
      <div className="between">
        <strong className="amount">{euro(history[index].value)}</strong>
        <span className="tag red">{index === 5 ? '↗ €3,000 vs last week' : format(history[index].date)}</span>
      </div>
      <div className="muted">Over plan · {format(history[index].date)} 2026</div>
      <svg className="trend" viewBox="0 0 300 120" aria-label="Weekly cost variance in euros">
        <defs>
          <linearGradient id="shade" x2="0" y2="1">
            <stop stopColor="var(--purple)" stopOpacity=".34" />
            <stop offset="1" stopColor="var(--purple)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[20, 60, 100].map((y) => (
          <path key={y} d={`M0 ${y}h300`} stroke="#e7e4ee" strokeDasharray="4 4" />
        ))}
        <polygon fill="url(#shade)" points={`10,115 ${points} 290,115`} />
        <polyline points={points} stroke="var(--purple)" strokeWidth="3" fill="none" strokeLinejoin="round" />
        {history.map(({ date, value }, i) => (
          <g key={date} onMouseEnter={() => select(i)} onClick={() => select(i)}>
            <circle
              cx={10 + i * 56}
              cy={110 - value / 75}
              r={index === i ? 5 : 3}
              fill={index === i ? 'var(--purple)' : 'white'}
              stroke="var(--purple)"
              strokeWidth="2"
            />
            <rect x={i * 56 - 17} width="55" height="120" fill="transparent" />
          </g>
        ))}
      </svg>
      <div className="between weeks">
        {history.map((v, i) => (
          <button key={v.date} className={index === i ? 'purple' : ''} onClick={() => select(i)}>
            {format(v.date)}
          </button>
        ))}
      </div>
    </>
  )
}

type Selection = { source: string; action?: Action; create?: boolean }
const pages = { Today: Sunrise, Decisions: BookOpen, 'Microsoft 365': CalendarDays, Resources: Library }
type Page = keyof typeof pages
const short = (name: string) => name
function Badge({ name }: { name: string }) {
  const Icon =
    name === cost ? ChartNoAxesColumn : name === team ? Users : name === home ? BriefcaseBusiness : LayoutGrid
  return (
    <span
      className={'badge ' + (name === cost ? 'amber' : name === team ? 'mint' : name === home ? 'blue' : '')}
    >
      <Icon size={19} />
    </span>
  )
}

function App({
  resources,
  saved,
}: {
  resources: Resource[]
  saved: { data: Workspace | null; revision: number }
}) {
  const [state, setState] = useState(saved.data ?? initial)
  const [revision, setRevision] = useState(saved.revision)
  const [personal, setPersonal] = useState(false)
  const [connection, setConnection] = useState<Connection>()
  const [page, go] = useState<Page>('Today')
  const [today, setToday] = useState(start)
  const [mode, setMode] = useState<Mode>('Sample summary')
  const [query, search] = useState('')
  const [selected, open] = useState<Selection>()
  const [closed, showClosed] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, notify] = useState('')
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => notify(''), 2800)
    return () => clearTimeout(timer)
  }, [notice])
  async function update(data: Workspace, message: string) {
    setBusy(true)
    setError('')
    try {
      const result = await request('demo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, data }),
      })
      setState(data)
      setRevision(result.revision)
      open(undefined)
      notify(message)
    } catch (e) {
      setError(String(e))
    } finally {
      setBusy(false)
    }
  }
  const navigate = (p: Page) => {
    go(p)
    search('')
    showClosed(false)
    window.scrollTo(0, 0)
  }
  function switchWorkspace(next: boolean) {
    setPersonal(next)
    navigate(next ? 'Microsoft 365' : 'Today')
    notify('')
    setError('')
  }
  const visiblePages = (Object.keys(pages) as Page[]).filter((p) =>
    personal ? p === 'Microsoft 365' || p === 'Resources' : p !== 'Microsoft 365',
  )
  const pending = state.actions.filter((a) => !a.outcome).sort((a, b) => a.due.localeCompare(b.due))
  const current = mode === 'Sample summary' && today <= shift(start, 7)
  const due = [cost, ...Object.keys(state.reviews).filter((s) => s !== cost)].filter(
    (s) => !state.reviews[s] || state.reviews[s].next <= today,
  )
  const queue: Selection[] = [
    ...pending.filter((a) => a.due < today).map((action) => ({ source: action.subject, action })),
    ...due.map((source) => ({ source })),
    ...pending.filter((a) => a.due >= today).map((action) => ({ source: action.subject, action })),
  ]
  function row({ source, action }: Selection) {
    const risk = source === cost && !action && current
    const deadline = action?.due ?? state.reviews[source]?.next ?? today
    const label = action?.outcome
      ? 'Closed'
      : deadline < today
        ? 'Overdue'
        : deadline === today
          ? 'Today'
          : format(deadline)
    return (
      <button key={action?.id ?? source} className="row" onClick={() => open({ source, action })}>
        {risk ? (
          <span className="badge red">
            <TriangleAlert size={19} />
          </span>
        ) : (
          <Badge name={source} />
        )}
        <span className="grow">
          <b>{action?.title ?? (risk ? 'Review Northwind cost overrun' : `Review ${short(source)}`)}</b>
          <small>
            {action
              ? `${action.owner} · ${short(source)}`
              : risk
                ? 'Northwind · €3,000 increase this week'
                : source === cost
                  ? mode
                  : 'Scheduled review'}
          </small>
        </span>
        <span className={'tag ' + (risk || label === 'Overdue' ? 'red' : label === 'Today' ? 'violet' : '')}>
          {risk ? 'High priority' : label}
        </span>
        <ChevronRight size={16} />
      </button>
    )
  }
  const pins = state.pins.filter((n) => resources.some((r) => r.name === n))
  const matches = resources.filter((r) =>
    [r.category, r.system, r.name, r.purpose, r.priority]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  return (
    <div className="layout">
      <aside>
        <div className="brand">
          <span>
            <Mountain size={23} />
          </span>
          Leadership OS
        </div>
        <nav
          aria-label="Main"
          style={
            { '--slot': visiblePages.indexOf(page), '--total': visiblePages.length } as React.CSSProperties
          }
        >
          {visiblePages.map((p) => {
            const Icon = pages[p]
            return (
              <button key={p} aria-current={page === p ? 'page' : undefined} onClick={() => navigate(p)}>
                <span
                  className={
                    'badge ' +
                    (p === 'Today' ? 'amber' : p === 'Decisions' ? 'blue' : p === 'Resources' ? '' : 'mint')
                  }
                >
                  <Icon size={18} />
                </span>
                {p}
                {p === 'Decisions' && <span className="count">{pending.length}</span>}
              </button>
            )
          })}
        </nav>
        {!personal && (
          <div className="pinned">
            <div className="eyebrow">Pinned</div>
            {pins.map((n) => (
              <button key={n} onClick={() => open({ source: n })}>
                <Badge name={n} />
                {short(n)}
              </button>
            ))}
            <button onClick={() => navigate('Resources')}>
              <Plus size={16} />
              Manage pins
            </button>
          </div>
        )}
        <ProfileMenu
          personal={personal}
          switchWorkspace={switchWorkspace}
          resources={() => navigate('Resources')}
        />
      </aside>
      <main>
        <header>
          <b>{page}</b>
          <div className="tools">
            {!personal && (
              <>
                <label>
                  <Database size={15} />
                  <select
                    aria-label="Northwind access scenario"
                    title="Northwind access scenario"
                    value={mode}
                    onChange={(e) => setMode(modes[e.target.selectedIndex])}
                  >
                    {modes.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <CalendarDays size={15} />
                  <select aria-label="Demo date" value={today} onChange={(e) => setToday(e.target.value)}>
                    {[0, 1, 3, 10].map((d) => (
                      <option value={shift(start, d)} key={d}>
                        {format(shift(start, d))}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label className="switch">
              <span className="dot" />
              <select
                aria-label="Workspace"
                value={personal ? 'Personal' : 'Demo'}
                onChange={(e) => switchWorkspace(e.target.value === 'Personal')}
              >
                <option value="Demo">Demo mode</option>
                <option value="Personal">Personal</option>
              </select>
            </label>
          </div>
        </header>
        <div className="content" key={page}>
          {personal && page === 'Microsoft 365' && (
            <Personal connection={connection} setConnection={setConnection} />
          )}
          {error && <p role="alert">{error}</p>}
          {page === 'Today' && (
            <>
              <section className="hero">
                <div className="eyebrow">{format(today, true)} 2026</div>
                <h1>Good morning, Jordan.</h1>
                <p>
                  {due.length} {due.length === 1 ? 'review' : 'reviews'} due · {pending.length} open{' '}
                  {pending.length === 1 ? 'decision' : 'decisions'}
                </p>
                <button className="primary" onClick={() => open(queue[0] ?? { source: cost, create: true })}>
                  {queue.length ? 'Start review' : 'New decision'}
                  <ArrowRight size={16} />
                </button>
              </section>
              <div className="grid">
                <section className="card">
                  <div className="heading">
                    <h2>
                      Up next <span className="count">{queue.length}</span>
                    </h2>
                    <button className="purple" onClick={() => open({ source: cost, create: true })}>
                      <Plus size={16} />
                      Add decision
                    </button>
                  </div>
                  {queue.map(row)}
                  <Guide
                    next={queue[0]?.action?.title ?? queue[0]?.source}
                    review={() => open(queue[0])}
                    hint={
                      queue[0]?.action
                        ? queue[0].source === team
                          ? 'Start with a 1:1 agenda and calendar draft.'
                          : 'Draft a reminder or record the outcome.'
                        : queue[0]?.source === cost && current
                          ? 'Check Northwind’s cost change. I can draft a brief.'
                          : 'Open the source and schedule a follow-up.'
                    }
                  />
                </section>
                <section className="card pulse">
                  <div className="between">
                    <h2>Cost variance</h2>
                    <button title="Open cost review" onClick={() => open({ source: cost })}>
                      <ArrowUpRight size={19} />
                    </button>
                  </div>
                  <p className="muted">Northwind · {mode}</p>
                  {current ? (
                    <Trend />
                  ) : (
                    <div className="empty">
                      <Database />
                      {evidence(cost, mode, today)}
                    </div>
                  )}
                  <button className="link" onClick={() => open({ source: cost })}>
                    Budget monitor <ChevronRight size={15} />
                  </button>
                </section>
              </div>
              <div className="heading plain">
                <h2>Quick access</h2>
                <button className="purple" onClick={() => navigate('Resources')}>
                  All resources <ArrowRight size={15} />
                </button>
              </div>
              <div className="quick">
                {pins.map((n) => (
                  <button key={n} className="card" onClick={() => open({ source: n })}>
                    <Badge name={n} />
                    <b className="grow">{short(n)}</b>
                    <ChevronRight size={16} />
                  </button>
                ))}
                {!pins.length && <button onClick={() => navigate('Resources')}>Pin a resource</button>}
              </div>
            </>
          )}
          {page === 'Decisions' && (
            <>
              <div className="between">
                <h1>Decisions</h1>
                <button className="primary" onClick={() => open({ source: cost, create: true })}>
                  <Plus size={17} />
                  New decision
                </button>
              </div>
              <div className="tabs">
                {['Open', 'Closed'].map((v, i) => (
                  <button key={v} className={closed === !!i ? 'active' : ''} onClick={() => showClosed(!!i)}>
                    {v}
                  </button>
                ))}
              </div>
              <section className="card">
                {(closed ? state.actions.filter((a) => a.outcome) : pending).map((action) =>
                  row({ action, source: action.subject }),
                )}
                {!state.actions.some((a) => !!a.outcome === closed) && (
                  <p className="pad">No {closed ? 'closed' : 'open'} decisions.</p>
                )}
              </section>
              <h2 className="plain">Scheduled reviews</h2>
              {Object.entries(state.reviews).map(([source, r]) => (
                <button className="card row" key={source} onClick={() => open({ source })}>
                  <Clock3 size={18} />
                  <span className="grow">{short(source)}</span>Next: {r.next}
                </button>
              ))}
              {!Object.keys(state.reviews).length && (
                <p>Mark a resource reviewed to schedule the next check.</p>
              )}
            </>
          )}
          {page === 'Resources' && (
            <>
              <h1>
                Resources <span className="count">{matches.length}</span>
              </h1>
              <p>
                {personal
                  ? 'Open original sources or check Power BI metadata with a connected account.'
                  : 'Demo reports only. Pin a resource to add it to Today.'}
              </p>
              <label className="search">
                <Search size={18} />
                <input
                  type="search"
                  placeholder="Search by name, system or category"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <section className="card">
                {matches.map((r) => (
                  <div className="resource" key={r.name}>
                    <button className="row grow" onClick={() => open({ source: r.name })}>
                      <Badge name={r.name} />
                      <span className="grow">
                        <b>{r.name}</b>
                        <small>
                          {r.category} · {r.system}
                        </small>
                      </span>
                      <span className="tag">
                        {r.dynamic
                          ? 'IDs required'
                          : personal
                            ? 'Unverified'
                            : r.name === cost
                              ? mode
                              : 'View only'}
                      </span>
                      <ChevronRight size={16} />
                    </button>
                    {!personal && (
                      <button
                        disabled={busy}
                        className="pin"
                        title={`${pins.includes(r.name) ? 'Unpin' : 'Pin'} ${r.name}`}
                        onClick={() =>
                          update(
                            {
                              ...state,
                              pins: pins.includes(r.name)
                                ? pins.filter((p) => p !== r.name)
                                : [...pins, r.name],
                            },
                            'Pins updated',
                          )
                        }
                      >
                        <Pin size={17} fill={pins.includes(r.name) ? 'currentColor' : 'none'} />
                      </button>
                    )}
                  </div>
                ))}
                {!matches.length && <p className="pad">No matching resources.</p>}
              </section>
            </>
          )}
          {!personal && (
            <footer>Demo workspace · Synthetic data · Scripted coach · Saved on this device</footer>
          )}
        </div>
      </main>
      {selected && (
        <Detail
          {...{ selected, resources, state, personal, today, mode, busy, error, update, connection }}
          close={() => open(undefined)}
        />
      )}
      {notice && (
        <div role="status">
          <CircleCheck size={17} />
          {notice}
        </div>
      )}
    </div>
  )
}

type DetailProps = {
  connection?: Connection
  selected: Selection
  resources: Resource[]
  state: Workspace
  personal: boolean
  today: string
  mode: Mode
  busy: boolean
  error: string
  update: (data: Workspace, message: string) => void
  close: () => void
}
function Detail({
  connection,
  selected,
  resources,
  state,
  personal,
  today,
  mode,
  busy,
  error,
  update,
  close,
}: DetailProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  const { action } = selected
  const [source, choose] = useState(selected.source)
  const r = resources.find((v) => v.name === source)
  const [report, showReport] = useState(false)
  const [stage, setStage] = useState<'details' | 'preview' | 'reply' | 'draft'>(
    selected.create ? 'draft' : 'details',
  )
  const [question, ask] = useState('What should I verify before deciding?')
  const [title, edit] = useState(action?.title ?? '')
  const [date, setDate] = useState(action?.due ?? shift(today, 3))
  const [owner, assign] = useState(action?.owner ?? 'Jordan')
  const [outcome, record] = useState('')
  const [next, schedule] = useState(shift(today, 3))
  const facts = evidence(source, mode, today)
  const review = state.reviews[source]
  const link = r?.dynamic ? resources.find((v) => v.name === home)?.url : r?.url
  const blocked = source === cost && mode === 'No access'
  return (
    <dialog
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="drawer">
        <div className="between">
          <div className="eyebrow">
            {personal ? 'Personal' : stage === 'draft' ? 'Decision journal' : 'Demo · Review'}
          </div>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <h2>
          {selected.create
            ? 'New decision'
            : (action?.title ?? (source === cost && !personal ? 'Northwind cost review' : source))}
        </h2>
        {error && <p role="alert">{error}</p>}
        {stage !== 'draft' && (
          <>
            <div className="source">
              <Badge name={source} />
              <div>
                <b>{source}</b>
                <small>
                  {r?.system} · {personal ? 'Unverified' : source === cost ? mode : 'View only'}
                </small>
              </div>
            </div>
            {r?.dynamic && <p>Verified deal and customer IDs required. Use Opportunity hub instead.</p>}
            {personal ? (
              <>
                <p>{r?.purpose}</p>
                {r && <ReportCheck resource={r} connection={connection} />}
                {link ? (
                  <a href={link} target="_blank" rel="noopener noreferrer">
                    Open {r?.dynamic ? home : 'original'} <ExternalLink size={16} />
                  </a>
                ) : (
                  <p>No approved destination.</p>
                )}
              </>
            ) : (
              <>
                <p>{facts}</p>
                {action && (
                  <p>
                    {action.owner} · Due {action.due}
                  </p>
                )}
                {stage === 'details' && (
                  <>
                    {!blocked && (
                      <button className="link" onClick={() => showReport(!report)}>
                        {report
                          ? 'Close mock report'
                          : r?.dynamic
                            ? 'Open mock Opportunity hub'
                            : 'Open mock report'}
                        <ArrowUpRight size={16} />
                      </button>
                    )}
                    {report && (
                      <div className="box">
                        <b>Mock · {r?.dynamic ? home : source}</b>
                        <p>{r?.purpose}</p>
                        {source === cost && mode === 'Sample summary' && today <= shift(start, 7) ? (
                          <Trend />
                        ) : (
                          <p>Viewer simulation only. No data transferred.</p>
                        )}
                      </div>
                    )}
                    {action?.outcome ? (
                      <div className="box">
                        <b>Outcome</b>
                        <p>{action.outcome}</p>
                      </div>
                    ) : (
                      <>
                        <Actions
                          source={source}
                          action={action}
                          today={today}
                          facts={facts}
                          comparable={
                            source === cost && mode === 'Sample summary' && today <= shift(start, 7)
                          }
                        />
                        <button className="primary wide" onClick={() => setStage('preview')}>
                          <Sparkles size={17} />
                          Ask Copilot · Demo
                        </button>
                        <button className="secondary wide" onClick={() => setStage('draft')}>
                          {action ? 'Edit decision' : 'Record decision'}
                        </button>
                        {action && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault()
                              update(
                                {
                                  ...state,
                                  actions: state.actions.map((a) =>
                                    a.id === action.id ? { ...a, outcome: outcome.trim() } : a,
                                  ),
                                },
                                'Decision closed',
                              )
                            }}
                          >
                            <h3>Record outcome</h3>
                            <textarea
                              required
                              maxLength={600}
                              value={outcome}
                              onChange={(e) => record(e.target.value)}
                              placeholder="What happened?"
                            />
                            <button className="secondary" disabled={busy || !outcome.trim()}>
                              <Check size={16} />
                              Close decision
                            </button>
                          </form>
                        )}
                      </>
                    )}
                    {!action && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          update(
                            {
                              ...state,
                              reviews: {
                                ...state.reviews,
                                [source]: { date: blocked ? review?.date || '' : today, next },
                              },
                            },
                            blocked ? 'Reminder scheduled' : 'Review saved',
                          )
                        }}
                      >
                        <h3>{blocked ? 'Remind me later' : 'Review schedule'}</h3>
                        {review && (
                          <p>
                            {review.date && `Last reviewed ${review.date} · `}Next {review.next}
                          </p>
                        )}
                        <label>
                          Next review
                          <input
                            type="date"
                            required
                            min={shift(today, 1)}
                            value={next}
                            onChange={(e) => schedule(e.target.value)}
                          />
                        </label>
                        <button className="secondary" disabled={busy}>
                          {blocked ? 'Schedule reminder' : 'Mark reviewed & schedule'}
                        </button>
                      </form>
                    )}
                  </>
                )}
                {stage === 'preview' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      setStage('reply')
                    }}
                  >
                    <h3>Preview context</h3>
                    <p>
                      Only the source, evidence and selected decision above are in scope. Scripted locally;
                      nothing is sent to an AI service.
                    </p>
                    <label>
                      Question
                      <textarea required value={question} onChange={(e) => ask(e.target.value)} />
                    </label>
                    <button disabled={!question.trim()} className="primary">
                      Run demo coach <Sparkles size={16} />
                    </button>
                    <button type="button" onClick={() => setStage('details')}>
                      Cancel
                    </button>
                  </form>
                )}
                {stage === 'reply' && (
                  <div className="box">
                    <b>Scripted coach</b>
                    <p>{question}</p>
                    <p>
                      {source === cost && mode === 'Sample summary' && today <= shift(start, 7)
                        ? 'The gap widened, but the figures do not explain why. Check whether scope, effort or billing timing changed.'
                        : 'There is not enough current, comparable evidence to explain a change. Verify the facts with the owner first.'}
                    </p>
                    <p>{suggestion(source)}.</p>
                    <button
                      className="primary"
                      onClick={() => {
                        edit(suggestion(source))
                        setStage('draft')
                      }}
                    >
                      {action ? 'Draft revised decision' : 'Draft decision'}
                    </button>
                    <button onClick={() => setStage('details')}>Back</button>
                  </div>
                )}
              </>
            )}
          </>
        )}
        {stage === 'draft' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const item = {
                id: action?.id ?? crypto.randomUUID(),
                subject: source,
                title: title.trim(),
                owner: owner.trim(),
                due: date,
                outcome: '',
              }
              update(
                { ...state, actions: [item, ...state.actions.filter((a) => a.id !== item.id)] },
                'Decision saved',
              )
            }}
          >
            <label>
              Resource
              <select value={source} onChange={(e) => choose(e.target.value)}>
                {resources.map((r) => (
                  <option key={r.name}>{r.name}</option>
                ))}
              </select>
            </label>
            <label>
              Decision or next action
              <textarea
                required
                maxLength={400}
                value={title}
                onChange={(e) => edit(e.target.value)}
                placeholder="What will happen next?"
              />
            </label>
            <label>
              Owner
              <input required maxLength={80} value={owner} onChange={(e) => assign(e.target.value)} />
            </label>
            <label>
              Follow-up date
              <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <p>Demo only. Use fictional information.</p>
            <button className="primary" disabled={busy || !owner.trim() || !title.trim()}>
              Save decision
            </button>
            <button type="button" onClick={close}>
              Cancel
            </button>
          </form>
        )}
      </div>
    </dialog>
  )
}

const root = createRoot(document.getElementById('root')!)
if (location.hash === '#teaser') {
  import('./teaser/Teaser')
    .then(({ Teaser }) => root.render(<Teaser />))
    .catch(() => root.render(<p role="alert">Could not open the teaser. Reload the dashboard.</p>))
} else
  Promise.all([request('resources'), request('demo')])
    .then(([resources, saved]) => {
      root.render(
        <StrictMode>
          <App resources={resources} saved={saved} />
        </StrictMode>,
      )
    })
    .catch((error) => root.render(<p role="alert">Unable to open local workspace: {String(error)}</p>))
