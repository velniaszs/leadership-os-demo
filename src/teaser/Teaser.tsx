import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleCheck,
  Moon,
  Mountain,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
  Sunrise,
  Users,
  GraduationCap,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Priorities, startingCards, type Topic } from './Priorities'
import { LoopReview } from './LoopReview'
import { Portrait } from './Portrait'
import { loopSnapshot, team, teaserDate, trainingTotal, type Person } from './team'
import { format } from '../model'
import './teaser.css'

const sections = {
  Today: Sunrise,
  'My team': Users,
  'Deal radar': BriefcaseBusiness,
  'DME risks': ShieldAlert,
  Performance: ChartNoAxesCombined,
}
type Page = keyof typeof sections
const metrics = [
  {
    name: 'Revenue',
    value: '€1.24m',
    target: '€1.30m target',
    note: '€60,000 below target. An opportunity in the pipeline does not close this gap until revenue is earned.',
    points: [780, 870, 910, 1020, 1130, 1240],
    unit: '€k',
  },
  {
    name: 'Pipeline',
    value: '€420k',
    target: '3 opportunities',
    note: 'Alpine accounts for €60,000 of the pipeline. Confirm the buyer and budget before including it in a forecast.',
    points: [250, 325, 290, 360, 360, 420],
    unit: '€k',
  },
  {
    name: 'Consumption',
    value: '€86k',
    target: '€90k target',
    note: 'Consumption grew by €5,000 this month. Verify whether the change reflects recurring usage or a one-time workload.',
    points: [42, 55, 60, 73, 81, 86],
    unit: '€k',
  },
]

function TrainingCount({ person }: { person: Person }) {
  const count = person.training.length
  const status = person.training[0]?.status
  const urgent = count > 0 && status !== 'Pending'
  const Icon = urgent ? TriangleAlert : count ? GraduationCap : CircleCheck
  const label = count ? `${count} pending${urgent ? ` · ${status}` : ''}` : 'All complete'
  return (
    <span className="training-count" data-status={status ?? 'Complete'} title={`Sample training · ${label}`}>
      <Icon size={15} />
      {label}
    </span>
  )
}

function Chart({ index }: { index: number }) {
  const metric = metrics[index]
  const [month, setMonth] = useState(5)
  const labels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return (
    <section className="card demo-chart">
      <div className="between">
        <h2>{metric.name}</h2>
        <span className="tag">2026 · {metric.unit}</span>
      </div>
      <p>
        {labels[month]} · {metric.unit} {metric.points[month].toLocaleString('en-US')}
      </p>
      <div className="bars">
        {metric.points.map((value, i) => (
          <button
            key={i}
            aria-pressed={i === month}
            onClick={() => setMonth(i)}
            onMouseEnter={() => setMonth(i)}
          >
            <span style={{ height: `${(value / Math.max(...metric.points)) * 78}%` }} />
            {labels[i]}
          </button>
        ))}
      </div>
      <p>{metric.note}</p>
    </section>
  )
}

export function Teaser() {
  const [page, go] = useState<Page>('Today')
  const [person, choose] = useState(team[0])
  const [topic, inspect] = useState<Topic>()
  const [notes, save] = useState<Record<string, string>>({})
  const [draft, edit] = useState('')
  const [metric, pick] = useState(0)
  const [dark, toggle] = useState(false)
  const [cards, setCards] = useState(startingCards)
  const [boardVersion, resetBoard] = useState(0)
  const [city, filter] = useState('All')
  const [training, showTraining] = useState(false)
  const metricSwitch = (
    <div className="theme-slider metric-switch" role="group" aria-label="Team completion">
      <button aria-pressed={!training} onClick={() => showTraining(false)}>
        Loop
      </button>
      <button aria-pressed={training} onClick={() => showTraining(true)}>
        Training
      </button>
    </div>
  )
  const [coverage, setCoverage] = useState<{ items: string[]; total: number } | null>(null)
  const [sampleCoverage] = useState(() =>
    team.map((_, i) => {
      const green = [70, 100],
        orange = [50, 69],
        red = [35, 49]
      const bands = [green, orange, green, red, red, green, orange, green, green, red, green, orange]
      const [min, max] = bands[i % bands.length]
      return min + Math.floor(Math.random() * (max - min + 1))
    }),
  )
  const [actions, setActions] = useState<Record<number, string[]>>({})
  function coverageSource(p: Person) {
    if (p.id !== 0) return 'Sample data'
    return coverage ? 'Manually checked' : `Snapshot · ${loopSnapshot.date}`
  }
  function portrait(p: Person) {
    const manual = p.id === 0 && coverage
    const loopPercent = manual
      ? Math.round((100 * manual.items.length) / manual.total)
      : p.id === 0
        ? Math.round((100 * loopSnapshot.filled) / loopSnapshot.total)
        : sampleCoverage[p.id]
    const percent = training
      ? Math.round((100 * (trainingTotal - p.training.length)) / trainingTotal)
      : loopPercent
    const label = `${percent}%`
    const status = p.training[0]?.status ?? 'Complete'
    const color = training
      ? status === 'Overdue'
        ? '#e43e45'
        : status === 'Pending'
          ? '#7179ae'
          : status === 'Complete'
            ? '#19aa85'
            : '#f58a16'
      : percent < 50
        ? '#e43e45'
        : percent < 70
          ? '#f58a16'
          : '#19aa85'
    const description = training
      ? `${p.name} · Training ${label} · ${p.training.length} pending · ${status} · Demo`
      : `${p.name} · Loop ${label} · ${coverageSource(p)}`
    return (
      <span
        className="loop-avatar"
        style={{ background: `conic-gradient(${color} ${label}, var(--track) 0)` }}
        title={description}
        role="img"
        aria-label={description}
      >
        <Portrait person={p} />
        <span>{label}</span>
      </span>
    )
  }
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    if (topic) dialog.current?.showModal()
  }, [topic])
  const key = (t: Topic, p = team[0]) => (t === 'meeting' ? `meeting${p.id}` : t)
  function saveStep(t: Topic, p: Person, value: string) {
    save({ ...notes, [key(t, p)]: value })
    if (t !== 'meeting' || p.id === 0)
      setCards(cards.map((card) => (card.topic === t ? { ...card, done: true } : card)))
  }
  function navigate(p: Page) {
    go(p)
    window.scrollTo(0, 0)
  }
  function open(t: Topic, p = team[0]) {
    choose(p)
    inspect(t)
    if (t !== 'meeting')
      edit(
        notes[key(t, p)] ??
          (t === 'risk'
            ? 'Jordan · 17 Dec: Ask the delivery lead to reconcile scope and effort. Review funding before approving more work.'
            : 'Jordan · 18 Dec: Confirm buyer, budget and success criteria with Alpine. Ask Maya if they would like to co-lead discovery.'),
      )
  }
  function reset() {
    showTraining(false)
    setCoverage(null)
    setActions({})
    save({})
    setCards(startingCards)
    resetBoard((n) => n + 1)
    filter('All')
    pick(0)
    navigate('Today')
  }
  const active = Object.keys(sections).indexOf(page)
  const selected = cards.find((card) => card.topic === topic)
  const people = team.filter((p) => city === 'All' || p.city === city)
  return (
    <div className="teaser">
      <div className="demo-rail">
        <div className="brand">
          <span>
            <Mountain size={22} />
          </span>
          Leadership OS
        </div>
        <div className="demo-links" aria-label="Teaser navigation">
          <i style={{ transform: `translateY(${active * 48}px)` }} />
          {(Object.keys(sections) as Page[]).map((p) => {
            const Icon = sections[p]
            return (
              <button key={p} aria-current={page === p ? 'page' : undefined} onClick={() => navigate(p)}>
                <Icon size={18} />
                {p}
              </button>
            )
          })}
        </div>
        <div className="theme-slider">
          {[Sun, Moon].map((Icon, i) => (
            <button key={i} aria-pressed={dark === !!i} onClick={() => toggle(!!i)}>
              <Icon size={15} />
              {i ? 'Dark' : 'Light'}
            </button>
          ))}
        </div>
      </div>
      <main>
        <header>
          <strong>Jordan’s workspace</strong>
          <span className="tag violet">Teaser · Fictional scenarios</span>
          <button onClick={reset} title="Reset walkthrough">
            <RotateCcw size={15} />
            Reset
          </button>
        </header>
        <div className="content" key={page}>
          {page === 'Today' && (
            <>
              <div className="today-layout">
                <div className="board-main">
                  <Priorities key={boardVersion} cards={cards} setCards={setCards} open={open} />
                </div>
                <div className="today-side">
                  <section className="card demo-team">
                    <div className="between">
                      <h2>My team</h2>
                      {metricSwitch}
                    </div>
                    <p>{training ? 'Demo · Orange: due soon · Red: overdue' : 'Loop coverage'}</p>
                    <div className="faces">
                      {team.map((p) => (
                        <button key={p.id} onClick={() => open('meeting', p)}>
                          {portrait(p)}
                        </button>
                      ))}
                    </div>
                    <button className="secondary wide" onClick={() => navigate('My team')}>
                      Explore team <ArrowRight size={15} />
                    </button>
                  </section>
                  <section className="card demo-performance">
                    <div className="heading">
                      <h2>Business performance</h2>
                      <button
                        className="purple"
                        aria-label="See trends"
                        title="See trends"
                        onClick={() => navigate('Performance')}
                      >
                        <ArrowRight size={16} />
                      </button>
                    </div>
                    {metrics.map((m, i) => (
                      <button
                        key={m.name}
                        className="row"
                        onClick={() => {
                          pick(i)
                          navigate('Performance')
                        }}
                      >
                        <span className="grow">
                          <b>{m.name}</b>
                          <small>{m.target}</small>
                        </span>
                        <strong>{m.value}</strong>
                        <ChevronRight size={16} />
                      </button>
                    ))}
                  </section>
                </div>
              </div>
            </>
          )}
          {page === 'My team' && (
            <>
              <div className="between team-heading">
                <h1>
                  My team <span className="count">{people.length}</span>
                </h1>
                {metricSwitch}
              </div>
              {training ? (
                <p className="training-legend">
                  <TriangleAlert size={16} /> Sample training · Orange: due within 7 days · Red: overdue
                </p>
              ) : (
                <p>
                  Loop coverage, not performance. Maya’s ring uses a dated review; the others are examples.
                </p>
              )}
              <div className="tabs">
                {['All', 'Harbor', 'Summit', 'Riverside'].map((c) => (
                  <button
                    key={c}
                    aria-pressed={city === c}
                    className={city === c ? 'active' : ''}
                    onClick={() => filter(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="people-grid">
                {people.map((p) => (
                  <button className="card" key={p.id} onClick={() => open('meeting', p)}>
                    <span className="source">
                      {portrait(p)}
                      <span>
                        <b>{p.name}</b>
                        <small>
                          {p.role} · {p.city}
                        </small>
                      </span>
                    </span>
                    {training ? (
                      <TrainingCount person={p} />
                    ) : (
                      <span>{p.id === 0 ? 'Private · Last 1:1 and follow-ups' : p.focus}</span>
                    )}
                    <span className="purple">
                      {training ? 'View training' : notes[key('meeting', p)] ? 'View agenda' : 'Prepare 1:1'}{' '}
                      →
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          {page === 'Performance' && <h1>Business performance</h1>}
          {page === 'Performance' && (
            <div className="quick">
              {metrics.map((m, i) => (
                <button
                  key={m.name}
                  className={'card metric ' + (page === 'Performance' && metric === i ? 'chosen' : '')}
                  onClick={() => {
                    pick(i)
                    navigate('Performance')
                  }}
                >
                  <span>{m.name}</span>
                  <strong>{m.value}</strong>
                  <small>{m.target}</small>
                </button>
              ))}
            </div>
          )}
          {page === 'Performance' && <Chart key={metric} index={metric} />}
          {page === 'DME risks' && (
            <>
              <h1>DME risk advisor</h1>
              <section className="card story">
                <span className="tag red">Cost variance · Review needed</span>
                <h2>Northwind · Cloud migration</h2>
                <p>
                  Over plan on 8 Dec: €4,000. On 15 Dec: €7,000. The gap widened by €3,000. The cause is not
                  yet known.
                </p>
                <div className="variance">
                  <span style={{ width: '57.14%' }}>€4k</span>
                  <span>€7k</span>
                </div>
                <small>Simulated Budget monitor · Same engagement, currency and scope</small>
                <button className="primary" onClick={() => open('risk')}>
                  {notes.risk ? 'View mitigation' : 'Plan mitigation'}
                  <ArrowRight size={16} />
                </button>
              </section>
            </>
          )}
          {page === 'Deal radar' && (
            <>
              <h1>Account & deal radar</h1>
              <section className="card story">
                <span className="tag violet">Discovery · €60k potential</span>
                <h2>Alpine · AI workshop</h2>
                <p>
                  A customer wants to test an AI assistant. The sponsor is interested, but the buyer and
                  budget are not confirmed.
                </p>
                <small>Illustrative customer discussion · Not a committed forecast</small>
                <button className="row" onClick={() => open('meeting')}>
                  {portrait(team[0])}
                  <span className="grow">
                    Discuss co-leading discovery with Maya
                    <small>{notes.meeting0 ? 'Agenda prepared' : 'Add to the 1:1 discussion'}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
                <button className="primary" onClick={() => open('deal')}>
                  {notes.deal ? 'View next step' : 'Prepare next step'}
                  <ArrowRight size={16} />
                </button>
              </section>
            </>
          )}
          <footer>
            Fictional people, accounts and scenarios
          </footer>
        </div>
      </main>
      <dialog
        className={topic === 'meeting' ? 'one-dialog' : undefined}
        ref={dialog}
        onCancel={() => inspect(undefined)}
        onClick={(e) => {
          if (e.target === dialog.current) {
            dialog.current.close()
            inspect(undefined)
          }
        }}
      >
        {selected && topic && (
          <div className="drawer">
            <div className="between">
              <span className="eyebrow">
                {topic === 'meeting' && person.id === 0
                  ? 'Private · 1:1 preparation'
                  : 'Illustrative scenario'}
              </span>
              <button
                aria-label="Close"
                onClick={() => {
                  dialog.current?.close()
                  inspect(undefined)
                }}
              >
                <X />
              </button>
            </div>
            {topic === 'meeting' ? (
              <>
                <div className="source">
                  {portrait(person)}
                  <span>
                    <b>{person.name}</b>
                    <small>
                      {person.role} · {person.city}
                    </small>
                    <small>
                      {training
                        ? `Training · ${trainingTotal - person.training.length} of ${trainingTotal} complete · Demo`
                        : `Loop coverage · ${coverageSource(person)}`}
                    </small>
                  </span>
                </div>
                <section className="training-detail">
                  <div className="between">
                    <h3>Required training</h3>
                    <TrainingCount person={person} />
                  </div>
                  <small>Fictional assignments · As of {format(teaserDate)} 2026</small>
                  {person.training.map((course) => (
                    <div className="training-course" key={course.title}>
                      <span>
                        {course.title}
                        <small>
                          Due{' '}
                          <time dateTime={course.due}>
                            {format(course.due)} {course.due.slice(0, 4)}
                          </time>
                        </small>
                      </span>
                      <span className="training-count" data-status={course.status}>
                        {course.status !== 'Pending' && <TriangleAlert size={15} />}
                        {course.status}
                      </span>
                    </div>
                  ))}
                  {!person.training.length && <p>No outstanding courses.</p>}
                </section>
                <LoopReview
                  key={person.id}
                  person={person}
                  checked={coverage?.items ?? null}
                  mark={(items, total) => setCoverage({ items, total })}
                  agenda={notes[key(topic, person)]}
                  saveAgenda={(value) => saveStep(topic, person, value)}
                  actions={actions[person.id]}
                  setActions={(items) => setActions({ ...actions, [person.id]: items })}
                />
              </>
            ) : (
              <>
                <h2>{selected.title}</h2>
                <p>{selected.detail}</p>
                <h3>
                  <Sparkles size={16} />
                  Suggested action
                </h3>
                <p>
                  {topic === 'risk'
                    ? 'Compare the last two cost reports. Check for changes in effort or scope before deciding whether to fund the next week.'
                    : 'Separate interest from commitment. Confirm who can authorize the pilot and how the customer will measure value.'}
                </p>
              </>
            )}
            {topic !== 'meeting' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  saveStep(topic, person, draft.trim())
                  dialog.current?.close()
                  inspect(undefined)
                }}
              >
                <label>
                  Next action
                  <textarea rows={7} value={draft} onChange={(e) => edit(e.target.value)} />
                </label>
                <button className="primary" disabled={!draft.trim()}>
                  <Check size={16} />
                  {topic === 'risk' ? 'Save mitigation' : 'Save next step'}
                </button>
                <small>Only for this walkthrough. No invitations or messages are sent.</small>
              </form>
            )}
          </div>
        )}
      </dialog>
    </div>
  )
}
