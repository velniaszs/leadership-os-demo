import { useEffect, useRef, useState } from 'react'
import { ArrowUp, RefreshCw, Sparkles, Trash2 } from 'lucide-react'

type Model = { id: string; name: string }
type Turn = { question: string; answer: string; model: string }
const ideas = [
  'Northwind is €7,000 over plan. How should I respond to a request for another unpaid week?',
  'How can I coach a consultant to lead their first customer workshop?',
  'What evidence would justify including a €60,000 opportunity in my forecast?',
]

export function Coach({ visible }: { visible: boolean }) {
  const [models, setModels] = useState<Model[]>([])
  const [model, select] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [text, edit] = useState('')
  const [busy, setBusy] = useState('')
  const [error, fail] = useState('')
  const controller = useRef<AbortController | null>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const history = useRef<HTMLDivElement>(null)
  async function run(action: 'models' | 'ask') {
    if (controller.current) return
    const request = new AbortController()
    controller.current = request
    setBusy(action)
    fail('')
    try {
      const payload =
        action === 'ask'
          ? {
              model,
              question: text.trim(),
              history: turns
                .slice(-4)
                .map((t) => ({ question: t.question, answer: t.answer.slice(0, 6000) })),
            }
          : {}
      const res = await fetch('/api/coach/' + action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: request.signal,
      })
      const data = await res.json()
      if (!res.ok) throw Error(data.error || 'Could not reach the coach.')
      if (action === 'models') {
        const choices: Model[] = data.models
        setModels(choices)
        select(
          choices.find((m) => m.id === model)?.id ??
            choices.find((m) => m.id === 'auto')?.id ??
            choices[0].id,
        )
      } else {
        setTurns((t) => [
          ...t,
          {
            question: text.trim(),
            answer: data.answer,
            model: models.find((m) => m.id === model)?.name ?? model,
          },
        ])
        edit('')
      }
    } catch (e) {
      if (!request.signal.aborted) fail(e instanceof Error ? e.message : 'The coach is unavailable.')
    } finally {
      controller.current = null
      setBusy('')
    }
  }
  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => {
    if (visible && !models.length && !error && !busy) void run('models')
    if (visible && history.current) history.current.scrollTop = history.current.scrollHeight
  }, [visible, turns])
  return (
    <div className="coach">
      <h1>Business coach</h1>
      <section className="card">
        <div className="heading">
          <h2>
            <Sparkles size={18} /> Pip · Live AI
          </h2>
          <button
            disabled={!!busy || (!turns.length && !text)}
            onClick={() => {
              setTurns([])
              edit('')
              fail('')
            }}
          >
            <Trash2 size={15} />
            Clear chat
          </button>
        </div>
        <div className="conversation" ref={history} role="log" aria-label="Coaching conversation">
          {!turns.length && (
            <>
              <h2>What decision are you weighing?</h2>
              <p>Ask your own question or edit a starting point.</p>
              {ideas.map((idea) => (
                <button
                  key={idea}
                  className="secondary"
                  disabled={!!busy}
                  onClick={() => {
                    edit(idea)
                    field.current?.focus()
                  }}
                >
                  {idea}
                </button>
              ))}
            </>
          )}
          {turns.map((turn, i) => (
            <div key={i}>
              <div className="question">{turn.question}</div>
              <h3>
                <Sparkles size={16} />
                Pip · {turn.model}
              </h3>
              <div className="answer">{turn.answer}</div>
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim() && model && !busy) void run('ask')
          }}
        >
          <textarea
            aria-label="Ask Pip"
            ref={field}
            value={text}
            readOnly={busy === 'ask'}
            maxLength={3000}
            placeholder="Ask Pip a business question…"
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.form?.requestSubmit()
              }
            }}
          />
          <div className="coach-controls">
            <select
              aria-label="Copilot model"
              disabled={!!busy || !models.length}
              value={model}
              onChange={(e) => select(e.target.value)}
            >
              {!models.length && <option value="">{busy ? 'Loading models…' : 'No models'}</option>}
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <button type="button" aria-label="Refresh models" disabled={!!busy} onClick={() => run('models')}>
              <RefreshCw size={16} />
            </button>
            <button className="primary" disabled={!model || !text.trim() || !!busy}>
              {busy === 'ask' ? 'Thinking…' : 'Ask Pip'}
              <ArrowUp size={16} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <small>
            Live GitHub Copilot · Sends your question and up to four previous exchanges to the selected model.
            No roster or Microsoft 365 data is attached. Use fictional details. Copilot usage may apply.
          </small>
        </form>
      </section>
    </div>
  )
}
