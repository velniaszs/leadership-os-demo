import { InteractionRequiredAuthError, PublicClientApplication, type AccountInfo } from '@azure/msal-browser'

const graph = 'https://graph.microsoft.com/v1.0'
const power = 'https://api.powerbi.com/v1.0/myorg'
const guid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
export const redirectUri = location.origin + '/auth.html'

export function reportPath(url: string | null) {
  if (!url) return
  const { hostname, pathname } = new URL(url)
  if (hostname !== 'app.powerbi.com') return
  const match = pathname.match(/^\/groups\/me\/(?:apps\/([^/]+)\/)?reports\/([^/]+)/)
  if (!match || !guid.test(match[2]) || (match[1] && !guid.test(match[1]))) return
  return `${match[1] ? `/apps/${match[1]}` : ''}/reports/${match[2]}`
}

type Member = { userId?: string; tenantId?: string }
type Chat = { id: string; chatType: string; members?: Member[] }
type Profile = { id: string; mail: string | null; userPrincipalName: string }
type Page<T> = { value: T[]; '@odata.nextLink'?: string }
export function onlyMe(members: Member[] | undefined, id: string, tenant: string) {
  return !!members?.length && members.every((m) => m.userId === id && m.tenantId === tenant)
}
export async function connect(clientId: string) {
  if (!guid.test(clientId)) throw Error('Enter a valid public application ID.')
  const app = new PublicClientApplication({
    auth: { clientId, authority: 'https://login.microsoftonline.com/organizations', redirectUri },
    cache: { cacheLocation: 'memoryStorage' },
  })
  await app.initialize()
  const { account } = await app.loginPopup({ scopes: ['User.Read'], prompt: 'select_account' })
  if (!account) throw Error('No Microsoft account selected.')
  const client = new MicrosoftClient(app, account)
  const me = await client.profile()
  return { client, me }
}

class MicrosoftClient {
  constructor(
    private app: PublicClientApplication,
    private account: AccountInfo,
  ) {}
  async disconnect() {
    await this.app.clearCache()
  }

  private async call<T>(path: string, scopes: string[], body?: object, report = false): Promise<T> {
    const request = { scopes, account: this.account }
    const result = await this.app.acquireTokenSilent(request).catch((error) => {
      if (!(error instanceof InteractionRequiredAuthError)) throw error
      return this.app.acquireTokenPopup(request)
    })
    if (
      result.account?.homeAccountId !== this.account.homeAccountId ||
      result.account?.tenantId !== this.account.tenantId ||
      result.account?.localAccountId !== this.account.localAccountId
    )
      throw Error('Account changed. Disconnect and sign in again.')
    const response = await fetch((report ? power : graph) + path, {
      method: body ? 'POST' : 'GET',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${result.accessToken}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok)
      throw Error(
        `Microsoft returned ${response.status}. ${response.status === 403 ? 'Check permissions and tenant consent.' : response.status === 404 ? 'Item unavailable to this account or not found.' : 'Check access and connectivity.'}`,
      )
    if (response.status === 202) return undefined as T
    return response.json()
  }
  async profile() {
    const me = await this.call<Profile>('/me?$select=id,mail,userPrincipalName', ['User.Read'])
    if (!me.id || me.id !== this.account.localAccountId)
      throw Error('Mailbox identity could not be verified.')
    return me
  }
  async report(url: string | null) {
    const path = reportPath(url)
    if (!path) throw Error('Unsupported report link.')
    const data = await this.call<{ id: string; name: string }>(
      path,
      ['https://analysis.windows.net/powerbi/api/Report.Read.All'],
      undefined,
      true,
    )
    if (!data.id || !path.endsWith('/' + data.id)) throw Error('Report ID mismatch.')
    return `${data.name}: report metadata verified. No measures or export rights checked.`
  }
  async check(start: Date, end: Date) {
    const query = new URLSearchParams({
      startDateTime: start.toISOString(),
      endDateTime: end.toISOString(),
      $select: 'showAs,isCancelled',
      $top: '100',
    })
    const events = await this.call<Page<{ showAs: string; isCancelled: boolean }>>(
      '/me/calendarView?' + query,
      ['Calendars.ReadBasic'],
    )
    if (events['@odata.nextLink']) throw Error('Calendar response incomplete. Availability unknown.')
    const conflicts = events.value.filter((e) => !e.isCancelled && e.showAs !== 'free')
    return conflicts.length
      ? `${conflicts.length} non-free calendar item(s) overlap.`
      : 'No conflicts found on your default calendar.'
  }
  async hold(start: Date, end: Date, text: string) {
    const utc = (d: Date) => ({ dateTime: d.toISOString().slice(0, 19), timeZone: 'UTC' })
    await this.call('/me/events', ['Calendars.ReadWrite'], {
      subject: 'Leadership OS · Private focus time',
      body: { contentType: 'text', content: text },
      sensitivity: 'private',
      start: utc(start),
      end: utc(end),
      attendees: [],
      transactionId: crypto.randomUUID(),
    })
    return 'Private event created. No attendees invited.'
  }
  async email(text: string, previewMail: string | null) {
    const { mail } = await this.profile()
    if (!mail || mail !== previewMail || !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(mail))
      throw Error('Your primary mailbox could not be verified.')
    await this.call('/me/sendMail', ['Mail.Send'], {
      message: {
        subject: 'Leadership OS · Personal reminder',
        body: { contentType: 'Text', content: text },
        toRecipients: [{ emailAddress: { address: mail } }],
      },
    })
    return 'Microsoft accepted your self-email for delivery.'
  }
  async teams(text: string) {
    const { id } = await this.profile()
    const tenant = this.account.tenantId
    const chats = await this.call<Page<Chat>>('/me/chats?$expand=members&$top=50', ['Chat.ReadBasic'])
    const matches = chats.value.filter((c) => c.chatType === 'oneOnOne' && onlyMe(c.members, id, tenant))
    if (matches.length !== 1)
      throw Error(
        'No unique self-chat verified in the first 50 chats. Nothing sent. Open Teams and use Chat with yourself.',
      )
    const path = '/chats/' + encodeURIComponent(matches[0].id)
    const members = await this.call<Page<Member>>(path + '/members', ['ChatMember.Read'])
    if (members['@odata.nextLink'] || !onlyMe(members.value, id, tenant))
      throw Error('Could not verify sole membership. Nothing sent.')
    await this.call(path + '/messages', ['ChatMessage.Send'], {
      body: { contentType: 'text', content: text },
    })
    return 'Posted to your verified self-chat.'
  }
}
export type Connection = Awaited<ReturnType<typeof connect>>
