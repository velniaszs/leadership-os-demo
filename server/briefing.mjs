import { CopilotClient } from '@microsoft/copilot-sdk'
import { isDeepStrictEqual } from 'node:util'

export function queries(now) {
  const day = new Date(now)
  day.setHours(0, 0, 0, 0)
  const tomorrow = new Date(day)
  tomorrow.setDate(day.getDate() + 1)
  const from = encodeURIComponent(day.toISOString())
  const to = encodeURIComponent(tomorrow.toISOString())
  return [
    `/me/calendarView?startDateTime=${from}&endDateTime=${to}&$select=subject,start,end,isCancelled&$top=50`,
    `/me/messages?$filter=receivedDateTime%20ge%20${from}%20and%20receivedDateTime%20lt%20${to}&$select=subject,receivedDateTime,isRead,importance,isDraft&$top=50`,
    '/me/chats?$select=topic,chatType,lastUpdatedDateTime&$top=50',
  ]
}

function instant(value) {
  if (!value) return NaN
  if (typeof value === 'string') return Date.parse(value)
  if (value.timeZone !== 'UTC' || !value.dateTime) return NaN
  return Date.parse(value.dateTime.replace(/Z?$/, 'Z'))
}
export function summarize(results, now) {
  const midnight = new Date(now).setHours(0, 0, 0, 0)
  const clock = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
  return ['Calendar', 'Email', 'Teams'].map((name, index) => {
    const result = results[index]
    const rows = result?.data?.value
    if (result?.statusCode !== 200 || !Array.isArray(rows))
      return { name, error: `Unavailable (${result?.statusCode ?? 'unexpected response'})` }
    const items = []
    let incomplete = !!result.data['@odata.nextLink']
    for (const row of rows) {
      if (row.isCancelled || row.isDraft) continue
      const time = instant([row.start, row.receivedDateTime, row.lastUpdatedDateTime][index])
      if (!Number.isFinite(time)) {
        incomplete = true
        continue
      }
      if (index !== 0 && (time < midnight || time > now.getTime())) continue
      if (index === 0) {
        const end = instant(row.end)
        if (!Number.isFinite(end)) {
          incomplete = true
          continue
        }
        if (end <= now.getTime()) continue
        items.push({
          time,
          title: row.subject || 'Calendar event',
          action: time <= now.getTime() ? 'In progress' : 'Prepare an agenda',
        })
      } else if (index === 1) {
        if (row.importance === 'high' || row.isRead === false)
          items.push({
            time,
            title: row.subject || 'No subject',
            action: row.importance === 'high' ? 'High importance · Review' : 'Unread · Triage',
            high: row.importance === 'high',
          })
      } else
        items.push({
          time,
          title: row.topic || `${row.chatType || 'Teams'} chat`,
          action: 'Chat updated · Check Teams',
        })
    }
    items.sort(
      (a, b) => Number(!!b.high) - Number(!!a.high) || (index === 0 ? a.time - b.time : b.time - a.time),
    )
    return {
      name,
      incomplete,
      count: items.length,
      items: items
        .slice(0, 5)
        .map(({ time, title, action }) => ({ time: clock.format(time), title, action })),
    }
  })
}

export function allowRead(request, entityUrls) {
  return (
    request.kind === 'mcp' &&
    request.serverName === 'workiq' &&
    request.toolName === 'workiq-fetch' &&
    !request.managedApprovalRequired &&
    !!entityUrls &&
    isDeepStrictEqual(request.args, { entityUrls })
  )
}

let client,
  session,
  authorizedQueries,
  busy = false,
  timer
async function release() {
  clearTimeout(timer)
  const previous = client
  session = client = authorizedQueries = undefined
  await previous?.stop()
}
export async function briefing(login) {
  if (busy) return { error: 'A Work IQ request is already running.' }
  busy = true
  clearTimeout(timer)
  try {
    if (!session) {
      client = new CopilotClient({ mode: 'coding-agent' })
      session = await client.createSession({
        permissions: {
          onRequest: (req) => ({
            kind: allowRead(req, authorizedQueries) ? 'approve-once' : 'reject',
          }),
        },
      })
    }
    const mcp = session.rpc.mcp
    const server = (await mcp.listConfigured()).servers.find((s) => s.name === 'workiq')
    if (!server?.enabled || server.sourcePlugin !== 'workiq')
      return { error: 'Enable the Microsoft Work IQ plugin in Copilot and restart the dashboard.' }
    const serverName = 'workiq'
    if (login) {
      const result = await mcp.oauth.login({ serverName, clientName: 'Leadership OS' })
      if (result.authorizationUrl) {
        const url = new URL(result.authorizationUrl)
        if (url.origin !== 'https://login.microsoftonline.com')
          return { error: 'Unsupported sign-in destination. Check the Work IQ configuration.' }
        return { signIn: url.href }
      }
      return { ready: true }
    }
    if (server.live.status !== 'connected') await mcp.startServer({ serverName })
    const now = new Date()
    authorizedQueries = queries(now)
    const result = await mcp.callTool({
      serverName,
      toolName: 'fetch',
      arguments: { entityUrls: authorizedQueries },
    })
    if (!result || result.isError)
      return { error: 'Work IQ could not complete this read. Check the account and tenant permissions.' }
    const payload =
      result.structuredContent ?? JSON.parse(result.content.find((part) => part.type === 'text').text)
    if (!Array.isArray(payload.results))
      return { error: 'Unexpected Work IQ response. No briefing generated.' }
    return { asOf: now.toISOString(), sections: summarize(payload.results, now) }
  } catch (error) {
    if (/requires authentication|not authenticated/i.test(error.message)) return { needsLogin: true }
    if (/permission request|permission denied|rejected/i.test(error.message))
      return { error: 'The Copilot runtime blocked the Work IQ read. No dashboard changes were made.' }
    if (error instanceof SyntaxError)
      return { error: 'The Work IQ response could not be decoded. No briefing generated.' }
    return {
      error: login
        ? 'Work IQ sign-in could not start. Check Copilot’s Work IQ settings.'
        : 'Work IQ read failed. Check the plugin, dashboard sign-in and network.',
    }
  } finally {
    authorizedQueries = undefined
    busy = false
    timer = setTimeout(() => release().catch(() => console.error('Work IQ shutdown failed')), 300000)
    timer.unref()
  }
}
