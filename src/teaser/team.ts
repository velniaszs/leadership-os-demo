import { shift } from '../model'

export const teaserDate = '2026-12-16'
const courses = [
  'Responsible AI in practice',
  'Customer data protection',
  'Standards of business conduct',
  'Accessible presentations',
  'Security awareness',
]

// Everyone has the five demo courses. Only outstanding courses have deadlines below.
export const trainingTotal = courses.length
const assignments: [number, number][][] = [
  [
    [0, 2],
    [1, 15],
  ],
  [[2, 12]],
  [],
  [
    [1, 0],
    [3, 7],
    [4, 20],
  ],
  [[3, 8]],
  [[0, 5]],
  [
    [4, -2],
    [2, 4],
  ],
  [],
  [[1, 7]],
  [
    [3, 18],
    [0, 22],
  ],
  [],
  [
    [4, 1],
    [1, 10],
  ],
]

export const team = [
  ['Maya Reed', 'Consultant', 'Harbor', 'Lead a discovery workshop'],
  ['Theo Park', 'Analyst', 'Summit', 'Build an adoption scorecard'],
  ['Leila Ross', 'Designer', 'Riverside', 'Facilitate a design review'],
  ['Jon Bell', 'Engineer', 'Summit', 'Plan a migration rehearsal'],
  ['Sam Okafor', 'Consultant', 'Harbor', 'Mentor a new facilitator'],
  ['Nora Finch', 'Data specialist', 'Riverside', 'Define a measurable pilot'],
  ['Eli Ortiz', 'Delivery lead', 'Harbor', 'Run a retrospective'],
  ['Ana Hale', 'Strategist', 'Riverside', 'Map customer decisions'],
  ['Robin Vale', 'Architect', 'Summit', 'Share a delivery pattern'],
  ['Kit Green', 'Engineer', 'Harbor', 'Coach a technical lead'],
  ['Ivy Nash', 'Designer', 'Summit', 'Review accessibility goals'],
  ['Leon Woods', 'Consultant', 'Riverside', 'Prepare a handover plan'],
].map(([name, role, city, focus], id) => ({
  name,
  role,
  city,
  focus,
  id,
  training: assignments[id]
    .map(([course, days]) => ({
      title: courses[course],
      due: shift(teaserDate, days),
      status: days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days <= 7 ? 'Due soon' : 'Pending',
    }))
    .sort((a, b) => a.due.localeCompare(b.due)),
}))

export type Person = (typeof team)[number]
export const loopSnapshot = { date: 'Sample', filled: 4, total: 5 }
