import { useEffect, useRef, useState } from 'react'
import {
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  Circle,
  ChevronUp,
  ChevronDown,
  CircleCheck,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  TriangleAlert,
  User,
  Users,
  X,
} from 'lucide-react'
import { format, shift } from '../model'
import { teaserDate } from './team'
import { Guide } from '../components/Guide'
import './priorities.css'

const levels = ['Low', 'Med', 'High'] as const
const sources = {
  Team: Users,
  Deal: BriefcaseBusiness,
  DME: ShieldAlert,
  Performance: ChartNoAxesCombined,
  Personal: User,
}
export type Topic = 'meeting' | 'risk' | 'deal'
type Priority = (typeof levels)[number]
type Step = { id: string; text: string; checked: boolean }
type Card = {
  id: string
  topic?: Topic
  title: string
  detail: string
  source: keyof typeof sources
  due: string
  priority: Priority
  done: boolean
  steps?: Step[]
}
const actions = { meeting: 'Prepare agenda', risk: 'Plan mitigation', deal: 'Qualify deal' }
const workflowCards: Card[] = [
  {
    id: 'risk',
    topic: 'risk',
    source: 'DME',
    title: 'Decide how to contain Northwind costs',
    detail: 'Costs rose €3,000 in a week. Agree on a response before approving more work.',
    due: teaserDate,
    priority: 'High',
    done: false,
  },
  {
    id: 'meeting',
    topic: 'meeting',
    source: 'Team',
    title: 'Prepare Maya’s 1:1',
    detail: 'Review your commitments and choose two outcomes to discuss. Opens private notes.',
    due: shift(teaserDate, 1),
    priority: 'Med',
    done: false,
  },
  {
    id: 'deal',
    topic: 'deal',
    source: 'Deal',
    title: 'Qualify the Alpine AI workshop',
    detail: 'Confirm the buyer and budget before counting €60,000 in the forecast.',
    due: shift(teaserDate, 5),
    priority: 'Low',
    done: false,
  },
]

const examples: [Card['source'], string, string][] = [
  ['Team', 'Review training deadlines', 'Agree on completion dates for outstanding courses.'],
  ['DME', 'Confirm holiday coverage', 'Name a backup for the Northwind escalation call.'],
  ['Deal', 'Check the Alpine sponsor list', 'Identify who can authorize the workshop.'],
  ['Performance', 'Reconcile the December forecast', 'Compare booked work with delivery capacity.'],
  ['Team', 'Set up a technical mentoring pair', 'Match a volunteer mentor with a workshop lead.'],
  ['Deal', 'Follow up on Contoso discovery', 'Confirm the next customer decision date.'],
  ['DME', 'Review the migration change request', 'Clarify which items are outside scope.'],
  ['Performance', 'Explain consumption growth', 'Separate recurring workloads from pilot usage.'],
  ['Team', 'Reserve a team demo slot', 'Choose a presenter and a date for the next session.'],
  ['DME', 'Check milestone acceptance', 'Confirm the customer sign-off owner.'],
  ['Personal', 'Prepare the weekly update', 'Select one win and one decision for leadership.'],
  ['Team', 'Review January capacity', 'Identify time available for upcoming workshops.'],
  ['Deal', 'Validate the Fabrikam estimate', 'Check assumptions with the solution architect.'],
  ['Performance', 'Review unbilled delivery', 'Identify any missing time approvals.'],
  ['DME', 'Close resolved delivery risks', 'Confirm mitigation evidence with each owner.'],
  ['Team', 'Plan the next learning session', 'Gather two topics from the team.'],
  ['Personal', 'Reflect on the quarter', 'Choose one responsibility to delegate.'],
]

export const startingCards: Card[] = [
  ...workflowCards,
  ...examples.map(([source, title, detail], i): Card => ({
    id: `sample-${i}`,
    source,
    title,
    detail,
    due: shift(teaserDate, 6 + i),
    priority: 'Low',
    done: false,
  })),
]

function PrioritySlider({ card, change }: { card: Card; change: (level: Priority) => void }) {
  return (
    <div
      className="priority-switch"
      role="group"
      aria-label={`Priority for ${card.title || 'new card'}`}
      data-level={card.priority}
    >
      <i style={{ transform: `translateX(${levels.indexOf(card.priority) * 100}%)` }} />
      {levels.map((level) => (
        <button
          key={level}
          type="button"
          aria-pressed={level === card.priority}
          onClick={() => change(level)}
        >
          {level}
        </button>
      ))}
    </div>
  )
}

function CardEditor({
  initial,
  create,
  close,
  save,
}: {
  initial: Card
  create: boolean
  close: () => void
  save: (card: Card) => void
}) {
  const [draft, set] = useState(initial)
  const steps = draft.steps ?? []
  const newStep = useRef<HTMLInputElement>(null)
  function appendStep() {
    const text = newStep.current?.value.trim()
    if (!text || !newStep.current) return
    set({ ...draft, steps: [...steps, { id: crypto.randomUUID(), text, checked: false }] })
    newStep.current.value = ''
    newStep.current.focus()
  }
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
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
          <h2>{create ? 'New priority' : 'Edit priority'}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const text = newStep.current?.value.trim()
            if (draft.title.trim())
              save({
                ...draft,
                title: draft.title.trim(),
                detail: draft.detail.trim(),
                steps: text ? [...steps, { id: crypto.randomUUID(), text, checked: false }] : steps,
              })
          }}
        >
          <label>
            Action title
            <input
              autoFocus
              required
              maxLength={100}
              value={draft.title}
              placeholder="What needs to happen?"
              onChange={(e) => set({ ...draft, title: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              rows={4}
              maxLength={400}
              value={draft.detail}
              placeholder="Why does this matter?"
              onChange={(e) => set({ ...draft, detail: e.target.value })}
            />
          </label>
          <h3>Checklist</h3>
          {steps.map((step, i) => (
            <div className="step-edit" key={step.id}>
              <input
                type="checkbox"
                aria-label={`Complete ${step.text}`}
                checked={step.checked}
                onChange={() =>
                  set({ ...draft, steps: steps.map((s) => (s === step ? { ...s, checked: !s.checked } : s)) })
                }
              />
              <input
                aria-label={`Item ${i + 1}`}
                required
                pattern=".*\S.*"
                maxLength={120}
                value={step.text}
                onChange={(e) =>
                  set({
                    ...draft,
                    steps: steps.map((s) => (s === step ? { ...s, text: e.target.value } : s)),
                  })
                }
              />
              <button
                type="button"
                aria-label={`Remove ${step.text}`}
                onClick={() => set({ ...draft, steps: steps.filter((s) => s !== step) })}
              >
                <X size={16} />
              </button>
            </div>
          ))}
          <div className="step-edit">
            <input
              ref={newStep}
              aria-label="New checklist item"
              maxLength={120}
              placeholder="Add a step and press Enter"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  appendStep()
                }
              }}
            />
            <button type="button" className="secondary" onClick={appendStep}>
              <Plus size={15} />
              Add
            </button>
          </div>
          <label>
            Source
            <select
              disabled={!!draft.topic}
              value={draft.source}
              onChange={(e) => set({ ...draft, source: e.target.value as Card['source'] })}
            >
              {Object.keys(sources).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Target date
            <input
              type="date"
              required
              min="2000-01-01"
              max="2100-12-31"
              value={draft.due}
              onChange={(e) => set({ ...draft, due: e.target.value })}
            />
          </label>
          <h3>Priority</h3>
          <PrioritySlider card={draft} change={(priority) => set({ ...draft, priority })} />
          <p>Owner: Jordan · Walkthrough only. Reset or reload clears edits.</p>
          <button className="primary" disabled={!draft.title.trim()}>
            {create ? 'Add card' : 'Save changes'}
          </button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </form>
      </div>
    </dialog>
  )
}

function Deck({ cards, render }: { cards: Card[]; render: (card: Card) => React.ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [position, move] = useState({ first: 1, last: 1, overflow: false })
  function measure() {
    const el = track.current
    if (!el) return
    const top = el.getBoundingClientRect().top
    const visible = Array.from(el.children).flatMap((child, i) => {
      const r = child.getBoundingClientRect()
      const middle = r.top + r.height / 2
      return middle >= top && middle <= top + el.clientHeight ? [i + 1] : []
    })
    move({
      first: visible[0] ?? 1,
      last: visible.at(-1) ?? 1,
      overflow: el.scrollHeight > el.clientHeight + 1,
    })
  }
  useEffect(() => {
    const el = track.current!
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    measure()
    return () => observer.disconnect()
  }, [cards])
  function jump(index: number) {
    const distance = Math.abs(index + 1 - position.first)
    const el = track.current
    const child = el?.children[index]
    if (!el || !child) return
    el.scrollTo({
      top: el.scrollTop + child.getBoundingClientRect().top - el.getBoundingClientRect().top - 6,
      behavior: distance > 3 ? 'instant' : 'auto',
    })
  }
  return (
    <div className="deck">
      {position.overflow && (
        <div className="deck-controls">
          <button disabled={position.first === 1} onClick={() => jump(0)}>
            First
          </button>
          <button
            aria-label="Previous cards"
            disabled={position.first === 1}
            onClick={() => jump(Math.max(0, 2 * position.first - position.last - 2))}
          >
            <ChevronUp size={16} />
          </button>
          <span>
            {position.first}–{position.last} of {cards.length}
          </span>
          <button
            aria-label="Next cards"
            disabled={position.last === cards.length}
            onClick={() => jump(position.last)}
          >
            <ChevronDown size={16} />
          </button>
          <button disabled={position.last === cards.length} onClick={() => jump(cards.length - 1)}>
            Last
          </button>
        </div>
      )}
      <div
        className="priority-grid"
        ref={track}
        onScroll={measure}
        tabIndex={0}
        aria-label="Priority cards"
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          const index = (
            {
              ArrowUp: Math.max(0, position.first - 2),
              ArrowDown: position.first,
              Home: 0,
              End: cards.length - 1,
            } as Record<string, number>
          )[e.key]
          if (index !== undefined) {
            e.preventDefault()
            jump(index)
          }
        }}
      >
        {cards.map(render)}
      </div>
    </div>
  )
}

export function Priorities({
  cards,
  setCards,
  open,
}: {
  cards: Card[]
  setCards: (cards: Card[]) => void
  open: (topic: Topic) => void
}) {
  const [editing, edit] = useState<Card>()
  const reveal = useRef<string | null>(null)
  const [showDone, show] = useState(false)
  const [expanded, expand] = useState(false)
  const [query, search] = useState('')
  const sorted = [...cards].sort(
    (a, b) => levels.indexOf(b.priority) - levels.indexOf(a.priority) || a.due.localeCompare(b.due),
  )
  const pending = sorted.filter((c) => !c.done)
  const done = sorted.filter((c) => c.done)
  const first = pending[0]
  const matches = (card: Card) =>
    [card.title, card.detail, card.source, card.priority, card.due, ...(card.steps ?? []).map((s) => s.text)]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  const results = pending.filter(matches)
  const limit = 3
  const stacked = results.length > limit && !query.trim()
  const visible = stacked && !expanded ? results.slice(0, limit) : results
  const finished = done.filter(matches)
  function update(card: Card) {
    setCards(cards.map((c) => (c.id === card.id ? card : c)))
  }
  function render(card: Card) {
    const Icon = sources[card.source]
    const steps = card.steps ?? []
    const warning =
      card.due < teaserDate
        ? 'Overdue'
        : card.due === teaserDate
          ? 'Today'
          : card.due === shift(teaserDate, 1)
            ? 'Tomorrow'
            : card.due <= shift(teaserDate, 3)
              ? 'Due soon'
              : ''
    return (
      <article
        className="card priority-card"
        data-level={card.priority}
        key={card.id}
        ref={(node) => {
          if (node && reveal.current === card.id) {
            reveal.current = null
            node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
          }
        }}
      >
        <div className="between">
          <span className="origin">
            <Icon size={16} />
            {card.source}
          </span>
          <div className="card-actions">
            <button aria-label={`Edit ${card.title}`} title="Edit card" onClick={() => edit(card)}>
              <Pencil size={16} />
            </button>
            <button
              className="finish"
              title={card.done ? 'Reopen' : 'Mark done'}
              aria-label={`${card.done ? 'Reopen' : 'Mark done'}: ${card.title}`}
              onClick={() => update({ ...card, done: !card.done })}
            >
              {card.done ? <CircleCheck size={20} /> : <Circle size={20} />}
            </button>
          </div>
        </div>
        <h3>
          <button
            className="open-priority"
            aria-haspopup="dialog"
            onClick={() => (card.topic ? open(card.topic) : edit(card))}
          >
            {card.title}
          </button>
        </h3>
        <p>{card.detail}</p>
        {!!steps.length && (
          <div className="card-steps">
            <small>
              Checklist · {steps.filter((s) => s.checked).length}/{steps.length}
            </small>
            {steps.map((step) => (
              <label key={step.id}>
                <input
                  type="checkbox"
                  checked={step.checked}
                  onChange={() =>
                    update({
                      ...card,
                      steps: steps.map((s) => (s === step ? { ...s, checked: !s.checked } : s)),
                    })
                  }
                />
                <span>{step.text}</span>
              </label>
            ))}
          </div>
        )}
        <div className="target">
          <CalendarDays size={15} />
          <time dateTime={card.due}>
            {format(card.due)} {card.due.slice(0, 4)}
          </time>
          {!card.done && warning && (
            <span className="tag" data-warning={warning}>
              <TriangleAlert size={13} />
              {warning}
            </span>
          )}
        </div>
        <PrioritySlider card={card} change={(priority) => update({ ...card, priority })} />
      </article>
    )
  }
  return (
    <>
      <section className="hero board-hero">
        <div className="eyebrow">Wednesday · 16 December 2026</div>
        <h1>Good morning, Jordan.</h1>
        <p>
          {pending.length
            ? `${pending.filter((c) => c.priority === 'High').length} high priority · ${pending.filter((c) => c.due <= teaserDate).length} due today or overdue`
            : 'All priorities complete.'}
        </p>
      </section>
      <div className="between board-heading">
        <h2>
          Your priorities <span className="count">{pending.length}</span>
        </h2>
        <button
          className="primary"
          onClick={() =>
            edit({
              id: crypto.randomUUID(),
              title: '',
              detail: '',
              source: 'Personal',
              due: teaserDate,
              priority: 'Med',
              done: false,
            })
          }
        >
          <Plus size={16} />
          Add card
        </button>
      </div>
      {(cards.length > 3 || query) && (
        <label className="board-search">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search priorities"
            placeholder="Search title, source, priority or checklist…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      {!!results.length && <Deck key={query} cards={visible} render={render} />}
      {stacked && (
        <button className="stack-toggle" aria-expanded={expanded} onClick={() => expand(!expanded)}>
          {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          {expanded ? 'Collapse to top 3' : `Show ${results.length - limit} more priorities`}
        </button>
      )}
      {!results.length && query && <p>No matching open cards.</p>}
      {!!done.length && (
        <button className="purple" aria-expanded={showDone} onClick={() => show(!showDone)}>
          {showDone ? 'Hide' : 'Show'} completed ({finished.length})
        </button>
      )}
      {showDone && !!finished.length && <Deck key={`done-${query}`} cards={finished} render={render} />}
      <Guide
        board
        next={first ? (first.topic ? actions[first.topic] : 'Review card') : undefined}
        hint={first ? `Start with ${first.source}: ${first.title}` : ''}
        review={() => (first.topic ? open(first.topic) : edit(first))}
      />
      {editing && (
        <CardEditor
          initial={editing}
          create={!cards.some((c) => c.id === editing.id)}
          close={() => edit(undefined)}
          save={(card) => {
            reveal.current = card.id
            expand(true)
            if (cards.some((c) => c.id === card.id)) update(card)
            else setCards([...cards, card])
            search('')
            edit(undefined)
          }}
        />
      )}
    </>
  )
}
