import { test } from 'node:test'
import assert from 'node:assert/strict'
import { allowRead, queries } from '../server/briefing.mjs'

test('only the SDK-qualified Work IQ fetch for the current briefing is allowed', () => {
  const entityUrls = queries(new Date())
  const request = { kind: 'mcp', serverName: 'workiq', toolName: 'workiq-fetch', args: { entityUrls } }
  assert.equal(allowRead(request, entityUrls), true)
  for (const change of [
    { toolName: 'workiq-do_action' },
    { serverName: 'other' },
    { managedApprovalRequired: true },
    { args: { entityUrls: ['/me/messages'] } },
  ]) assert.equal(allowRead({ ...request, ...change }, entityUrls), false)
  assert.equal(allowRead(request, undefined), false)
})
