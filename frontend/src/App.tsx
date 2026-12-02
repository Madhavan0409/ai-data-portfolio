import './App.css'

import { useEffect, useState } from 'react'
import { getDocuments, getConversations, claimLegacyData } from './services/api'
import ChatPage from './components/ChatPage'
import KnowledgeBasePage from './components/KnowledgeBasePage'
import DocumentQAPage from './components/DocumentQAPage'
import AuthPage from './components/AuthPage'
import { useAuth } from './context/useAuth'

import {
  LayoutDashboard,
  MessageSquare,
  Library,
  FileQuestion,
  Settings,
  Sparkles,
  FileText,
  MessagesSquare,
  ArrowUpRight,
  Upload,
  Search,
  Clock3,
  Plus,
  LogOut,
} from 'lucide-react'
const navigationItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'AI Chat', icon: MessageSquare },
  { name: 'Knowledge Base', icon: Library },
  { name: 'Document Q&A', icon: FileQuestion },
  { name: 'Settings', icon: Settings },
]
import SettingsPage from './components/SettingsPage'


function App() {
  const { user, loading: authLoading, recoveryMode, signOut } = useAuth()
  const [claimReady, setClaimReady] = useState(false)
  const [claimError, setClaimError] = useState('')
  const [activePage, setActivePage] = useState('Dashboard')
  const [documentCount, setDocumentCount] = useState<number | null>(null)
  const [documentError, setDocumentError] = useState('')
  const [conversationCount, setConversationCount] = useState<number | null>(null)
  const [conversations, setConversations] = useState<
    { id: string; created_at: string; title: string }[]
  >([])
  const [conversationError, setConversationError] = useState('')

  useEffect(() => {
    if (!user) {
      setClaimReady(false)
      return
    }
    let active = true
    setClaimReady(false)
    setClaimError('')
    claimLegacyData()
      .catch((error) => {
        if (active) setClaimError(error instanceof Error ? error.message : 'Could not prepare your workspace.')
      })
      .finally(() => {
        if (active) setClaimReady(true)
      })
    return () => { active = false }
  }, [user?.id])

  useEffect(() => {
    if (!user || !claimReady) return
    async function loadDocuments() {
      try {
        const data = await getDocuments()
        setDocumentCount(data.total_documents)
      } catch (error) {
        setDocumentError(
          error instanceof Error ? error.message : 'Something went wrong'
        )
      }
    }

    loadDocuments()
  }, [user?.id, claimReady])

  useEffect(() => {
  if (!user || !claimReady) return
  async function loadConversations() {
    try {
      const data = await getConversations()

      setConversationCount(data.conversations.length)
      setConversations(data.conversations)
    } catch (error) {
      setConversationError(
        error instanceof Error ? error.message : 'Something went wrong'
      )
    }
  }

  loadConversations()
}, [user?.id, claimReady])

  

  if (authLoading) {
    return <div className="auth-screen"><p>Restoring your secure session…</p></div>
  }
  if (recoveryMode || !user) return <AuthPage />
  if (!claimReady) return <div className="auth-screen"><p>Preparing your private workspace…</p></div>
  if (claimError) return <div className="auth-screen"><div className="auth-card"><h2>Could not prepare your workspace</h2><p>{claimError}</p><button className="auth-submit" onClick={() => window.location.reload()}>Try again</button></div></div>

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={22} />
          </div>
          <span>Knowledge AI</span>
        </div>

        <p className="menu-label">WORKSPACE</p>

        <nav>
          {navigationItems.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <p>AI Knowledge Platform</p>
          <span>Version 1.0 · Development</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / {activePage}</span>
          </div>
          <div className="profile">
            <div className="avatar">{(user.email?.[0] || 'U').toUpperCase()}</div>
            <span className="profile-email" title={user.email || ''}>{user.email || 'My Workspace'}</span>
            <button className="signout-button" onClick={() => void signOut()} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
          </div>
        </header>

        {activePage === 'Dashboard' ? (
          <div className="dashboard">
            <section className="welcome-section">
              <div>
                <span className="eyebrow">YOUR AI WORKSPACE</span>
                <h1>Welcome back 👋</h1>
                <p>
                  Your knowledge, documents and AI conversations,
                  all in one place.
                </p>
              </div>
              <div className="welcome-icon">
                <Sparkles size={42} />
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-heading">
                  <span>Documents</span>
                  <FileText size={20} />
                </div>
                <h2>{documentCount ?? '...'}</h2>
                <p>
                  {documentError || 'Documents in your library'}
                </p>
              </div>

              <div className="stat-card">
                <div className="stat-heading">
                  <span>Conversations</span>
                  <MessagesSquare size={20} />
                </div>
                <h2>{conversationCount ?? '...'}</h2>
                <p>{conversationError || 'AI conversations'}</p>
              </div>

              <div className="stat-card">
                <div className="stat-heading">
                  <span>AI Model</span>
                  <Sparkles size={20} />
                </div>
                <h2 className="model-name">Qwen 2.5</h2>
                <p><span className="status-dot"></span> Local model</p>
              </div>
            </section>

            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Quick Actions</h2>
                  <p>What would you like to do today?</p>
                </div>
              </div>

              <div className="actions-grid">
                <button className="action-card" onClick={() => setActivePage('AI Chat')}>
                  <div className="action-icon purple">
                    <MessageSquare size={22} />
                  </div>
                  <h3>Start a Chat</h3>
                  <p>Talk with your AI assistant</p>
                  <ArrowUpRight size={18} className="action-arrow" />
                </button>

                <button className="action-card" onClick={() => setActivePage('Knowledge Base')}>
                  <div className="action-icon blue">
                    <Upload size={22} />
                  </div>
                  <h3>Upload Document</h3>
                  <p>Add knowledge to your library</p>
                  <ArrowUpRight size={18} className="action-arrow" />
                </button>

                <button className="action-card" onClick={() => setActivePage('Document Q&A')}>
                  <div className="action-icon green">
                    <Search size={22} />
                  </div>
                  <h3>Ask Knowledge Base</h3>
                  <p>Find answers in your documents</p>
                  <ArrowUpRight size={18} className="action-arrow" />
                </button>
              </div>
            </section>

            <section className="section recent-section">
              <div className="section-heading">
                <div>
                  <h2>Recent Activity</h2>
                  <p>Your latest workspace activity</p>
                </div>
                <button className="view-all" onClick={() => setActivePage('AI Chat')}>View all <ArrowUpRight size={15} /></button>
              </div>

              <div className="activity-list">
                <div className="activity-item">
                  <div className="activity-icon">
                    <FileText size={19} />
                  </div>
                  <div className="activity-info">
                    <h3>rag_pipeline_4_pages.pdf</h3>
                    <p>Document uploaded</p>
                  </div>
                  <span className="activity-time"><Clock3 size={14} /> Recently</span>
                </div>

                
                {conversations.slice(0, 3).map((conversation) => (
                  <div className="activity-item" key={conversation.id}>
                    <div className="activity-icon chat-activity">
                      <MessageSquare size={19} />
                    </div>

                    <div className="activity-info">
                      <h3>{conversation.title || 'New conversation'}</h3>
                      <p>AI conversation</p>
                    </div>

                    <span className="activity-time">
                      <Clock3 size={14} />
                      {conversation.created_at}
                    </span>
                  </div>
                ))}

              </div>
            </section>
          </div>
        ) : activePage === 'AI Chat' ? (
          <ChatPage />
        ) : activePage === 'Knowledge Base' ? (
          <KnowledgeBasePage />
        ) : activePage === 'Document Q&A' ? (
          <DocumentQAPage />
        ) : activePage === 'Settings' ? (
          <SettingsPage />
        ) : (
          <div className="placeholder-page">
            <h1>{activePage}</h1>
            <p>This workspace section is coming next.</p>
            <button onClick={() => setActivePage('Dashboard')}>
              <Plus size={17} /> Back to Dashboard
            </button>
          </div>
        )}
      </main>
    </div>
  )

  
}

export default App
