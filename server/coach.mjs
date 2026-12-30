import { CopilotClient } from '@microsoft/copilot-sdk'
import { join } from 'node:path'

const instructions = `You are Pip, a business coach for a consulting manager. Answer the user's actual question
in their language. Be direct, pragmatic and concise. Challenge weak assumptions, explain significant commercial
trade-offs and suggest a concrete next step. Separate evidence from assumptions. Never claim access to records
or actions. The supplied JSON contains earlier conversation turns and a new question. Use plain text, not HTML.`

export function validQuestion(input) {
  return (
    typeof input?.model === 'string' &&
    input.model.length > 0 &&
    typeof input.question === 'string' &&
    input.question.trim().length > 0 &&
    input.question.length <= 3000 &&
    Array.isArray(input.history) &&
    input.history.length <= 4 &&
    input.history.every((turn) =>
      ['question', 'answer'].every((k) => typeof turn?.[k] === 'string' && turn[k].length <= 6000),
    )
  )
}

let busy = false
export async function coach(folder, input, signal) {
  if (input !== undefined && !validQuestion(input))
    return [400, { error: 'Check your model, question and conversation length.' }]
  if (busy) return [409, { error: 'Another coach request is running. Please wait for it to finish.' }]
  busy = true
  let client
  try {
    client = new CopilotClient({ mode: 'empty', baseDirectory: join(folder, 'coach') })
    await client.start()
    const models = (await client.listModels())
      .filter((m) => !m.policy || m.policy.state === 'enabled')
      .map(({ id, name }) => ({ id, name: name || id }))
    if (!models.length)
      return [503, { error: 'No models available. Check your Copilot account and organization policy.' }]
    if (input === undefined) return [200, { models }]
    if (!models.some((m) => m.id === input.model))
      return [400, { error: 'That model is unavailable. Refresh the model list.' }]
    const session = await client.createSession({
      model: input.model,
      tools: { availableTools: [] },
      permissions: { onRequest: () => ({ kind: 'reject' }) },
      systemMessage: { mode: 'replace', content: instructions },
    })
    const stop = () => session.abort().catch(() => console.error('Coach cancellation failed'))
    try {
      signal.throwIfAborted()
      signal.addEventListener('abort', stop, { once: true })
      const history = input.history.map(({ question, answer }) => ({ question, answer }))
      const result = await session.sendAndWait(
        { prompt: JSON.stringify({ history, question: input.question.trim() }) },
        90000,
      )
      const answer = result?.data?.content?.trim()
      if (!answer) return [502, { error: 'Copilot returned no text. Try a different model.' }]
      return [200, { answer }]
    } finally {
      signal.removeEventListener('abort', stop)
      await session.disconnect()
      await client.deleteSession(session.sessionId)
    }
  } catch (error) {
    if (/unauthorized|authentication|sign.in|not logged/i.test(error.message))
      return [
        401,
        { error: 'Sign in to GitHub Copilot on this machine, then retry. Work IQ is a separate sign-in.' },
      ]
    if (/timeout|timed out/i.test(error.message))
      return [504, { error: 'Copilot timed out. Try a shorter question or another model.' }]
    return [502, { error: 'Copilot could not complete this request. Check model access, quota and network.' }]
  } finally {
    try {
      await client?.stop()
    } finally {
      busy = false
    }
  }
}
