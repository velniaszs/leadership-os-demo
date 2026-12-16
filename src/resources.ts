import { cost, home, team, type Resource } from './model'

export const resources: Resource[] = [
  [cost, 'Finance', 'Compare weekly spending against the agreed budget.'],
  [home, 'Sales', 'Review buyers, budget and next steps.'],
  [team, 'People', 'Plan assignments and coaching conversations.'],
  ['Delivery overview', 'Delivery', 'Check project milestones and staffing.'],
  ['Learning tracker', 'People', 'Review upcoming course deadlines.'],
  ['Account forecast', 'Finance', 'Compare the forecast with booked work.'],
  ['Approval queue', 'Delivery', 'Identify decisions that could block delivery.'],
  ['Opportunity detail', 'Sales', 'Review a specific opportunity once its identifiers are known.'],
].map(([name, category, purpose]) => ({
  name,
  category,
  purpose,
  priority: 'P1',
  system: 'Demo',
  dynamic: name === 'Opportunity detail',
}))
