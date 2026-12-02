import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Bot,
  Plus,
  MessageSquare,
  Search,
  Paperclip,
  Send,
  Sparkles,
  LoaderCircle,
  Trash2,
  X,
} from 'lucide-react'
import {
  sendChatMessage,
  getConversations,
  getConversation,
  deleteConversation,
} from '../services/api'

interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
}

interface ConversationItem {
  id: string
  created_at: string
  title: string
}

function cleanTitle(title?: string) {
  return (title ?? '').trim().replace(/\s+/g, ' ')
}

function ChatPage() {
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [conversationId, setConversationId] = useState<string | undefined>()
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [openingId, setOpeningId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const chatContentRef = useRef<HTMLDivElement>(null)
  const latestMessageRef = useRef<HTMLDivElement>(null)

  const filteredConversations = conversations.filter((conversation) =>
    cleanTitle(conversation.title).toLowerCase().includes(searchQuery.trim().toLowerCase()),
  )

  const refreshConversations = useCallback(async () => {
    try {
      const data = await getConversations()
      setConversations(data.conversations ?? [])
    } catch (err) {
      console.error('Failed to load conversations:', err)
    }
  }, [])

  useEffect(() => {
    let isMounted = true

    async function loadHistory() {
      try {
        await refreshConversations()
      } finally {
        if (isMounted) setHistoryLoading(false)
      }
    }

    void loadHistory()
    return () => {
      isMounted = false
    }
  }, [refreshConversations])

  // Keep the beginning of the newest message visible. This is intentional:
  // scrolling to the bottom hides the first sentence of long AI responses.
  useLayoutEffect(() => {
    const container = chatContentRef.current
    const target = latestMessageRef.current
    if (!container || !target) return

    const containerTop = container.getBoundingClientRect().top
    const targetTop = target.getBoundingClientRect().top
    container.scrollTo({
      top: container.scrollTop + targetTop - containerTop - 12,
      behavior: 'auto',
    })
  }, [messages, isLoading])

  async function openConversation(id: string) {
    if (isLoading || openingId || deletingId) return

    setOpeningId(id)
    setError('')
    try {
      const data = await getConversation(id)
      const restoredMessages: Message[] = data.messages.map((item, index) => ({
        id: item.id ?? index + 1,
        role: item.role,
        content: item.content,
      }))
      setMessages(restoredMessages)
      setConversationId(data.conversation_id)
      setMessage('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open conversation.')
    } finally {
      setOpeningId(null)
    }
  }

  async function handleDeleteConversation(id: string) {
    if (isLoading || openingId || deletingId) return
    if (!window.confirm('Are you sure you want to delete this conversation?')) return

    setDeletingId(id)
    setError('')
    try {
      await deleteConversation(id)
      setConversations((previous) => previous.filter((item) => item.id !== id))
      if (conversationId === id) {
        setMessages([])
        setConversationId(undefined)
        setMessage('')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete conversation.')
    } finally {
      setDeletingId(null)
    }
  }

  function startNewChat() {
    if (isLoading || openingId || deletingId) return
    setMessages([])
    setMessage('')
    setConversationId(undefined)
    setError('')
    setSearchQuery('')
  }

  async function handleSend() {
    const trimmedMessage = message.trim()
    if (!trimmedMessage || isLoading || openingId || deletingId) return

    const userMessage: Message = {
      id: Date.now(),
      role: 'user',
      content: trimmedMessage,
    }

    setMessages((previous) => [...previous, userMessage])
    setMessage('')
    setIsLoading(true)
    setError('')

    try {
      const response = await sendChatMessage({
        message: trimmedMessage,
        conversation_id: conversationId,
      })

      setConversationId(response.conversation_id)
      const assistantMessage: Message = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response.reply,
      }
      setMessages((previous) => [...previous, assistantMessage])
      await refreshConversations()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const latestMessageId = messages[messages.length - 1]?.id

  return (
    <div className="chat-layout">
      <aside className="chat-history" aria-label="Conversation history">
        <div className="chat-history-header">
          <span>Conversations</span>
          <span className="history-count">{conversations.length}</span>
        </div>

        <button
          className="new-chat-button"
          onClick={startNewChat}
          disabled={isLoading || Boolean(openingId || deletingId)}
        >
          <Plus size={18} />
          <span>New Chat</span>
        </button>

        <label className="chat-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search conversations"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            aria-label="Search conversations"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </label>

        <p className="history-label">RECENT</p>
        <div className="history-list">
          {historyLoading ? (
            <p className="history-message">Loading conversations...</p>
          ) : conversations.length === 0 ? (
            <div className="history-empty">
              <MessageSquare size={22} />
              <p>No conversations yet.</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="history-empty">
              <Search size={20} />
              <p>No matching conversations.</p>
            </div>
          ) : (
            filteredConversations.map((conversation) => {
              const title = cleanTitle(conversation.title) || 'New conversation'
              return (
                <div
                  className={`history-item ${conversationId === conversation.id ? 'active' : ''}`}
                  key={conversation.id}
                >
                  <button
                    className="history-item-button"
                    onClick={() => void openConversation(conversation.id)}
                    disabled={Boolean(openingId || deletingId || isLoading)}
                    title={title}
                    aria-label={`Open conversation: ${title}`}
                  >
                    <MessageSquare size={16} />
                    <span>{openingId === conversation.id ? 'Opening...' : title.slice(0, 45)}</span>
                  </button>
                  <button
                    className="history-delete-button"
                    onClick={() => void handleDeleteConversation(conversation.id)}
                    disabled={Boolean(openingId || deletingId || isLoading)}
                    title="Delete conversation"
                    aria-label={`Delete conversation: ${title}`}
                  >
                    {deletingId === conversation.id ? (
                      <LoaderCircle size={15} className="loading-spinner" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>

        <div className="chat-history-footer">
          <div className="chat-user-avatar">M</div>
          <div>
            <strong>My Workspace</strong>
            <span>Personal account</span>
          </div>
        </div>
      </aside>

      <section className="chat-main">
        <header className="chat-topbar">
          <div>
            <span className="chat-model-icon"><Bot size={18} /></span>
            <strong>AI Assistant</strong>
            <span className="model-badge">Qwen 2.5</span>
          </div>
          <span className="local-status"><span className="status-dot" />Local model</span>
        </header>

        <div className="chat-content" ref={chatContentRef}>
          {messages.length === 0 ? (
            <div className="chat-welcome">
              <div className="chat-welcome-icon"><Sparkles size={30} /></div>
              <h1>What can I help you with?</h1>
              <p>Ask questions, explore ideas or get help with your documents.</p>
              <div className="suggestion-grid">
                <button onClick={() => setMessage('Explain machine learning')}>
                  <span>Learn something</span><p>Explain machine learning</p>
                </button>
                <button onClick={() => setMessage('Help me write Python code')}>
                  <span>Write code</span><p>Help me write Python code</p>
                </button>
                <button onClick={() => setMessage('Explain Retrieval-Augmented Generation')}>
                  <span>Understand AI</span><p>Explain RAG</p>
                </button>
                <button onClick={() => setMessage('Summarize my document')}>
                  <span>Work with documents</span><p>Summarize my document</p>
                </button>
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((item) => (
                <div
                  className={`message-row ${item.role}`}
                  key={item.id}
                  ref={item.id === latestMessageId ? latestMessageRef : undefined}
                >
                  <div className="message-avatar">
                    {item.role === 'user' ? 'M' : <Bot size={19} />}
                  </div>
                  <div className="message-body">
                    <strong>{item.role === 'user' ? 'You' : 'AI Assistant'}</strong>
                    <div className="message-text">{item.content}</div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="message-row assistant" ref={latestMessageRef}>
                  <div className="message-avatar"><Bot size={19} /></div>
                  <div className="message-body">
                    <strong>AI Assistant</strong>
                    <div className="thinking-indicator">
                      <LoaderCircle size={17} className="loading-spinner" />
                      <span>Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="chat-composer-area">
          {error && <div className="chat-error" role="alert">{error}</div>}
          <form
            className="chat-composer"
            onSubmit={(event) => {
              event.preventDefault()
              void handleSend()
            }}
          >
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Message your AI assistant..."
              rows={2}
              aria-label="Message your AI assistant"
              disabled={isLoading || Boolean(openingId || deletingId)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void handleSend()
                }
              }}
            />
            <div className="composer-bottom">
              <button type="button" className="attach-button" title="Attachments coming soon" disabled>
                <Paperclip size={18} />
              </button>
              <button
                type="submit"
                className="send-button"
                disabled={isLoading || !message.trim() || Boolean(openingId || deletingId)}
                aria-label="Send message"
              >
                {isLoading ? <LoaderCircle size={17} className="loading-spinner" /> : <Send size={17} />}
              </button>
            </div>
          </form>
          <p className="composer-disclaimer">AI can make mistakes. Verify important information.</p>
        </div>
      </section>
    </div>
  )
}

export default ChatPage
