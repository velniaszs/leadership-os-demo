import type { Person } from './team'

// Randomize local illustrations once per page, so repeated cards stay consistent.
const offset = Math.floor(Math.random() * 12)
export function Portrait({ person }: { person: Person }) {
  const index = (person.id + offset) % 12
  const hue = index * 30
  const face = ['#ffd5ad', '#b9704a', '#edaa78', '#925438'][index % 4]
  const hair = ['#35283f', '#653f31', '#292f48', '#a35435', '#503127'][index % 5]
  return (
    <svg className="portrait" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill={`hsl(${hue} 75% 86%)`} />
      <path d="M6 66Q10 46 32 46T58 66" fill={`hsl(${hue} 55% 41%)`} />
      <rect x="26" y="40" width="12" height="13" rx="5" fill={face} />
      <ellipse cx="32" cy="29" rx="17" ry="20" fill={face} />
      <path
        fill={hair}
        d={
          [
            'M14 33Q5 4 32 5Q55 4 50 32L42 17Q29 26 15 24Z',
            'M15 31Q3 18 16 12Q18 1 28 6Q40 0 44 10Q58 12 49 33L44 20Q32 27 19 19Z',
            'M14 38Q5 6 32 4Q58 4 51 42L44 25Q31 21 27 14Q25 22 16 27Z',
          ][index % 3]
        }
      />
      <g fill="#211c2d">
        <circle cx="25" cy="30" r="2" />
        <circle cx="39" cy="30" r="2" />
      </g>
      <g stroke="#312439" fill="none" strokeWidth="1.6" strokeLinecap="round">
        <path d="M27 38Q32 43 37 38" />
        {index % 2 === 0 && (
          <>
            <circle cx="25" cy="30" r="6" />
            <circle cx="39" cy="30" r="6" />
            <path d="M31 30h2" />
          </>
        )}
      </g>
    </svg>
  )
}
