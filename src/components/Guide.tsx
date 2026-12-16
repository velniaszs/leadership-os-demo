import { useState } from 'react'
import { ArrowRight, ChevronDown, PartyPopper } from 'lucide-react'

export function Guide({
  next,
  hint,
  review,
  board,
}: {
  next?: string
  hint: string
  review: () => void
  board?: boolean
}) {
  const [expanded, toggle] = useState(false)
  const done = !next
  return (
    <div className={'guide' + (done ? ' complete' : '')}>
      <button aria-expanded={expanded} onClick={() => toggle(!expanded)}>
        <svg width="64" height="64" viewBox="0 0 80 80" aria-hidden="true">
          <defs>
            <linearGradient id="shell" x2=".3" y2="1">
              <stop stopColor="#fff" />
              <stop offset=".55" stopColor="#e6ebff" />
              <stop offset="1" stopColor="#a3ade7" />
            </linearGradient>
          </defs>
          <ellipse cx="40" cy="74" rx="17" ry="3" fill="#7161bf" opacity=".18" />
          <g className="bot">
            <path d="M40 21V12" stroke="#7962c4" strokeWidth="3" />
            <circle cx="40" cy="10" r="4.5" fill={done ? '#11ad81' : '#2020bd'} />
            <rect x="25" y="46" width="30" height="22" rx="11" fill="url(#shell)" stroke="#6b6da4" />
            <path
              d="M35 57l4 4 7-7"
              fill="none"
              stroke={done ? '#008a68' : '#2020bd'}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <g fill="#828bd4">
              <ellipse cx="18" cy={done ? 43 : 56} rx="5" ry="8" transform="rotate(27 18 56)" />
              <ellipse className="wave" cx="64" cy="46" rx="5" ry="9" />
            </g>
            <rect x="12" y="17" width="56" height="36" rx="17" fill="url(#shell)" stroke="#6b6da4" />
            <rect x="18" y="22" width="44" height="26" rx="13" fill="#141745" />
            {done ? (
              <path
                d="M26 35q4-8 8 0m12 0q4-8 8 0"
                stroke="#80ffe1"
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ) : (
              <g className="eyes" fill="#a6ffed">
                <rect x="27" y="29" width="6" height="10" rx="3" />
                <rect x="47" y="29" width="6" height="10" rx="3" />
              </g>
            )}
            <path d="M36 39q4 5 8 0" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
        <span className="grow" aria-live="polite">
          <b>{done ? 'All clear, Jordan!' : 'Pip · Your guide'}</b>
          <small>
            {done
              ? board
                ? 'All priority cards completed.'
                : 'All decisions closed and reviews up to date.'
              : hint}
          </small>
        </span>
        {done ? <PartyPopper size={22} /> : <ChevronDown size={17} />}
      </button>
      {expanded && (
        <div className="tips">
          {done ? (
            board ? (
              'Use Show completed to revisit or reopen a card.'
            ) : (
              'Your outcomes are in Decisions → Closed. Enjoy the breathing room!'
            )
          ) : (
            <>
              {board
                ? 'High priority comes first, then the earliest target date. Use the slider to change the order.'
                : 'Open the item, choose a suggested action, then mark the review complete or record the outcome. Drafting a message does not close the task.'}
              <button className="link" onClick={review}>
                {next}
                <ArrowRight size={14} />
              </button>
            </>
          )}
        </div>
      )}
      {done && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${3 + i * 5.5}%`,
                animationDelay: `${((i * 7) % 9) / 10}s`,
                background: ['#8b5cf6', '#f3a839', '#26b897', '#ed718f'][i % 4],
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
