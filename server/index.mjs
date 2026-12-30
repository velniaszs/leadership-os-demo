import { createServer } from 'node:http'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import { homedir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { parse } from 'csv-parse/sync'

const base = 'http://127.0.0.1:4317'
const folder = join(process.env.LOCALAPPDATA || homedir(), 'LeadershipOS')
mkdirSync(folder, { recursive: true })
const db = new DatabaseSync(join(folder, 'demo.sqlite'))
db.exec(`CREATE TABLE IF NOT EXISTS workspace (
  id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL
);
INSERT OR IGNORE INTO workspace VALUES (1, 0, 'null')`)
const load = db.prepare('SELECT revision,data FROM workspace WHERE id=1')
const save = db.prepare('UPDATE workspace SET data=?, revision=revision+1 WHERE id=1 AND revision=?')

const hosts = new Set(['example.com'])
const resources = parse(readFileSync(new URL('../data/resource-registry.csv', import.meta.url)), {
  columns: true,
  bom: true,
  skip_empty_lines: true,
}).map((row) => {
  const url = new URL(row.URL)
  const allowed = url.protocol === 'https:' && hosts.has(url.host) && row['URL Type'] === 'Static'
  return {
    name: row['Resource Name'],
    category: row.Category,
    system: row['System of Record'],
    purpose: row['Business Purpose'],
    priority: row.Priority,
    url: allowed ? url.href : null,
    dynamic: row['URL Type'] === 'Dynamic',
  }
})
if (new Set(resources.map((r) => r.name)).size !== resources.length) throw Error('Duplicate registry name')

function staticFile(url) {
  if (url === '/') return 'index.html'
  if (url.startsWith('/assets/') && readdirSync('dist/assets').includes(url.slice(8))) return url.slice(1)
}
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; connect-src 'self' https://login.microsoftonline.com https://graph.microsoft.com https://api.powerbi.com; frame-src 'self' https://login.microsoftonline.com; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
  )
  const reply = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(obj))
  }
  try {
    if (req.headers.host !== new URL(base).host || (req.headers.origin && req.headers.origin !== base))
      return reply(403, 'Local requests only')
    if (req.method === 'GET') {
      if (req.url === '/auth.html') {
        res.setHeader('Content-Type', 'text/html')
        return res.end('<!doctype html><title>Completing Microsoft sign-in</title>')
      }
      if (req.url === '/api/resources') return reply(200, resources)
      if (req.url === '/api/demo') {
        const { revision, data } = load.get()
        return reply(200, { revision, data: JSON.parse(data) })
      }
      const file = staticFile(req.url)
      if (file) {
        res.setHeader('Content-Type', types[extname(file)])
        return res.end(readFileSync(join('dist', file)))
      }
    }
    if (req.method === 'POST' && req.url === '/api/profile/local') {
      if (req.headers.origin !== base || req.headers['x-leadership-os'] !== 'profile')
        return reply(403, 'Open the local profile')
      try {
        const profile = JSON.parse(readFileSync(join(folder, 'profile.json'), 'utf8'))
        if (
          new URL(profile.loop).origin !== 'https://loop.cloud.microsoft' ||
          new URL(profile.source).origin !== 'https://teams.microsoft.com'
        )
          return reply(422, 'Invalid profile links')
        return reply(200, profile)
      } catch (error) {
        if (error.code === 'ENOENT') return reply(404, 'No local notes linked')
        throw error
      }
    }
    if (req.method === 'POST' && ['/api/coach/models', '/api/coach/ask'].includes(req.url)) {
      if (req.headers.origin !== base || req.headers['content-type'] !== 'application/json')
        return reply(403, { error: 'Open the local dashboard to use the coach.' })
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 100000) return reply(413, { error: 'Clear the conversation and try again.' })
      }
      const controller = new AbortController()
      res.on('close', () => controller.abort())
      const { coach } = await import('./coach.mjs')
      const [status, result] = await coach(
        folder,
        req.url.endsWith('/ask') ? JSON.parse(body) : undefined,
        controller.signal,
      )
      return reply(status, result)
    }
    if (req.method === 'POST' && ['/api/briefing', '/api/workiq/login'].includes(req.url)) {
      if (req.headers.origin !== base || req.headers['x-leadership-os'] !== 'personal')
        return reply(403, 'Open Personal mode on this device')
      const { briefing } = await import('./briefing.mjs')
      return reply(200, await briefing(req.url === '/api/workiq/login'))
    }
    if (req.method === 'PUT' && req.url === '/api/demo') {
      if (req.headers.origin !== base || req.headers['content-type'] !== 'application/json')
        return reply(403, 'Invalid request origin or format')
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 500000) return reply(413, 'Demo storage limit reached')
      }
      const { revision, data } = JSON.parse(body)
      if (
        !Number.isInteger(revision) ||
        !Array.isArray(data?.actions) ||
        !Array.isArray(data?.pins) ||
        !data.reviews ||
        !data.actions.every(
          (a) =>
            a && ['id', 'subject', 'title', 'owner', 'due', 'outcome'].every((k) => typeof a[k] === 'string'),
        )
      )
        return reply(400, 'Invalid demo workspace')
      if (!save.run(JSON.stringify(data), revision).changes)
        return reply(409, 'Another tab changed the workspace. Reload to continue.')
      return reply(200, { revision: revision + 1 })
    }
    reply(404, 'Not found')
  } catch (error) {
    reply(error instanceof SyntaxError ? 400 : 500, 'Request failed. Check the local workspace and retry.')
  }
}).listen(4317, '127.0.0.1', () => console.log(`Leadership OS: ${base}`))
