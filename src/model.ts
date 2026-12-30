export type Resource = {
  name: string
  category: string
  system: string
  purpose: string
  priority: string
  url: string | null
  dynamic: boolean
}
export type Action = {
  id: string
  subject: string
  title: string
  due: string
  owner: string
  outcome: string
}
export type Workspace = {
  pins: string[]
  actions: Action[]
  reviews: Record<string, { date: string; next: string }>
}
export const cost = 'Budget monitor'
export const team = 'Team capacity'
export const home = 'Opportunity hub'
export const start = '2026-12-15'
export function shift(date: string, days: number) {
  const d = new Date(date)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export function format(date: string, long = false) {
  return new Date(date).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: long ? 'long' : 'short',
    weekday: long ? 'long' : undefined,
  })
}
export const initial: Workspace = {
  pins: [cost, home, team],
  reviews: {},
  actions: [
    { id: '1', subject: team, title: 'Prepare for Maya’s 1:1', owner: 'Jordan', due: start, outcome: '' },
    {
      id: '2',
      subject: home,
      title: 'Confirm the Contoso renewal timeline',
      owner: 'Alex',
      due: shift(start, 1),
      outcome: '',
    },
    {
      id: '3',
      subject: 'Delivery overview',
      title: 'Review Fabrikam staffing plan',
      owner: 'Jordan',
      due: shift(start, 3),
      outcome: '',
    },
  ],
}
export const modes = ['Sample summary', 'View only', 'No access', 'Stale data', 'Different currency'] as const
export type Mode = (typeof modes)[number]
export const history = [1800, 3200, 2600, 4800, 4000, 7000].map((value, i) => ({
  date: shift(start, (i - 5) * 7),
  value,
}))
export const euro = (n: number) => '€' + n.toLocaleString('en-US')
export function evidence(source: string, mode: Mode, today: string) {
  if (source !== cost || mode === 'View only')
    return 'View only. No report values are available to the dashboard.'
  if (mode === 'No access') return 'Report unavailable. Request access or schedule a later review.'
  if (mode === 'Different currency') return 'Comparison withheld: 8 Dec is in EUR and 15 Dec is in USD.'
  if (mode === 'Stale data' || today > shift(start, 7))
    return 'Stale snapshot: €7,000 over plan on 15 Dec 2026. Refresh before making a comparison.'
  return `Northwind • ${history
    .slice(-2)
    .map((v) => `${format(v.date)}: ${euro(v.value)} over plan`)
    .join(' → ')}. Variance increased by ${euro(history[5].value - history[4].value)}. Cause unknown.`
}
export function suggestion(subject: string) {
  if (subject === cost)
    return 'Ask the delivery lead to reconcile actual costs with scope and staffing changes'
  if (subject === team) return 'Agree on one development opportunity and a date to check progress'
  if (subject === home) return 'Confirm the decision maker, renewal date and next customer conversation'
  return 'Verify the latest update with the owner and agree on a next step'
}
