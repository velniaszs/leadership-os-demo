import { useEffect, useRef, useState } from 'react'
import { ChevronUp, Library, Moon, Sun, Sunrise, CalendarDays, Check } from 'lucide-react'

type Props = {
  personal: boolean
  switchWorkspace: (personal: boolean) => void
  resources: () => void
}

export function ProfileMenu({ personal, switchWorkspace, resources }: Props) {
  const [dark, theme] = useState(() => localStorage.getItem('leadership-theme') === 'dark')
  const [expanded, show] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    if (!expanded) return
    function dismiss(e: Event) {
      if (e.target instanceof Node && !container.current?.contains(e.target)) show(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        show(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [expanded])
  function choose(fn: () => void) {
    show(false)
    trigger.current?.focus()
    fn()
  }
  const slider = (
    <div className="theme-slider" role="group" aria-label="Appearance">
      {[Sun, Moon].map((Icon, i) => (
        <button
          key={i}
          aria-pressed={dark === !!i}
          onClick={() => {
            theme(!!i)
            localStorage.setItem('leadership-theme', i ? 'dark' : 'light')
          }}
        >
          <Icon size={16} />
          {i ? 'Dark' : 'Light'}
        </button>
      ))}
    </div>
  )
  return (
    <div className="account" ref={container}>
      {slider}
      <button
        className="profile"
        ref={trigger}
        aria-label="Profile and workspace"
        aria-expanded={expanded}
        aria-controls="profile-panel"
        onClick={() => show(!expanded)}
      >
        <span className="avatar">J</span>
        <span className="grow">
          <b>{personal ? 'Personal' : 'Jordan'}</b>
          <small>{personal ? 'Microsoft 365' : 'Architect Manager'}</small>
        </span>
        <ChevronUp size={16} />
      </button>
      <div className="profile-panel" id="profile-panel" inert={!expanded}>
        <div className="source">
          <span className="avatar">J</span>
          <div>
            <b>{personal ? 'Personal workspace' : 'Jordan'}</b>
            <small>{personal ? 'Self-only testing' : 'Demo · Synthetic data'}</small>
          </div>
        </div>
        {slider}
        <div className="eyebrow">Workspace</div>
        {[Sunrise, CalendarDays].map((Icon, i) => (
          <button
            key={i}
            aria-pressed={personal === !!i}
            onClick={() =>
              choose(() => {
                if (personal !== !!i) switchWorkspace(!!i)
              })
            }
          >
            <Icon size={17} />
            {i ? 'Personal' : 'Demo mode'}
            {personal === !!i && <Check size={16} />}
          </button>
        ))}
        <button className="secondary" onClick={() => choose(resources)}>
          <Library size={16} />
          Browse resources
        </button>
      </div>
    </div>
  )
}
