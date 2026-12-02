import { supabase } from '../lib/supabase'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

async function authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const accessToken = data.session?.access_token
  if (!accessToken) throw new Error('Your session has expired. Please sign in again.')

  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${accessToken}`)
  if (!(init.body instanceof FormData) && init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers })
}

async function readResponse<T>(response: Response, fallbackMessage: string): Promise<T> {
  if (!response.ok) {
    let detail = fallbackMessage
    try {
      const body = await response.json()
      if (typeof body.detail === 'string') detail = body.detail
      else if (typeof body.message === 'string') detail = body.message
    } catch { /* retain fallback */ }
    throw new Error(`${detail} (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export interface Document { id: string; filename: string; page_count: number; created_at: string; chunk_count: number }
export interface DocumentListResponse { total_documents: number; documents: Document[] }
export function getDocuments(): Promise<DocumentListResponse> {
  return authorizedFetch('/api/v1/documents').then((r) => readResponse<DocumentListResponse>(r, 'Failed to fetch documents'))
}
export function uploadDocument(file: File): Promise<Record<string, unknown>> {
  const body = new FormData(); body.append('file', file)
  return authorizedFetch('/api/v1/documents/upload', { method: 'POST', body }).then((r) => readResponse<Record<string, unknown>>(r, 'Document upload failed'))
}
export async function deleteDocument(id: string): Promise<void> {
  const r = await authorizedFetch(`/api/v1/documents/${encodeURIComponent(id)}`, { method: 'DELETE' })
  await readResponse<unknown>(r, 'Failed to delete document')
}
export function searchDocuments(question: string, topK = 3): Promise<unknown> {
  const params = new URLSearchParams({ question, top_k: String(topK) })
  return authorizedFetch(`/api/v1/documents/search?${params}`).then((r) => readResponse<unknown>(r, 'Document search failed'))
}
export function askDocuments(question: string, topK = 3): Promise<unknown> {
  const params = new URLSearchParams({ question, top_k: String(topK) })
  return authorizedFetch(`/api/v1/documents/ask?${params}`).then((r) => readResponse<unknown>(r, 'Document question failed'))
}
export interface Conversation { id: string; created_at: string; title: string }
export interface ConversationListResponse { conversations: Conversation[] }
export function getConversations(): Promise<ConversationListResponse> {
  return authorizedFetch('/api/v1/conversations').then((r) => readResponse<ConversationListResponse>(r, 'Failed to fetch conversations'))
}
export interface ChatRequest { message: string; conversation_id?: string }
export interface ChatResponse { conversation_id: string; message: string; reply: string; model: string }
export function sendChatMessage(data: ChatRequest): Promise<ChatResponse> {
  return authorizedFetch('/api/v1/chat', { method: 'POST', body: JSON.stringify(data) }).then((r) => readResponse<ChatResponse>(r, 'Chat request failed'))
}
export async function deleteConversation(id: string): Promise<void> {
  const r = await authorizedFetch(`/api/v1/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' })
  await readResponse<unknown>(r, 'Failed to delete conversation')
}
export interface ConversationMessage { id?: number; role: 'user' | 'assistant'; content: string; created_at?: string }
export interface ConversationDetail { conversation_id: string; messages: ConversationMessage[] }
export function getConversation(id: string): Promise<ConversationDetail> {
  return authorizedFetch(`/api/v1/conversations/${encodeURIComponent(id)}`).then((r) => readResponse<ConversationDetail>(r, 'Failed to load conversation'))
}
export function claimLegacyData(): Promise<{ claimed: boolean; already_claimed: boolean; owned_by_current_user: boolean; conversations?: number; documents?: number }> {
  return authorizedFetch('/api/v1/auth/claim-legacy-data', { method: 'POST' }).then((r) => readResponse(r, 'Could not migrate your existing workspace data'))
}


export interface UserSettings {
  theme: 'dark' | 'light' | 'system'
  temperature: number
  response_style: 'concise' | 'balanced' | 'detailed'
  model: string
}

export interface UserSettingsUpdate {
  theme: 'dark' | 'light' | 'system'
  temperature: number
  response_style: 'concise' | 'balanced' | 'detailed'
}

export function getUserSettings(): Promise<UserSettings> {
  return authorizedFetch('/api/v1/settings').then(
    (response) =>
      readResponse<UserSettings>(response, 'Failed to load settings')
  )
}

export function updateUserSettings(
  settings: UserSettingsUpdate
): Promise<UserSettings> {
  return authorizedFetch('/api/v1/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  }).then(
    (response) =>
      readResponse<UserSettings>(response, 'Failed to save settings')
  )
}

export function deleteAccount(): Promise<{ message: string }> {
  return authorizedFetch('/api/v1/account', {
    method: 'DELETE',
  }).then(
    (response) =>
      readResponse<{ message: string }>(
        response,
        'Account deletion failed'
      )
  )
}
