import { useState, type FormEvent } from 'react'
import { Search, Sparkles, FileText, LoaderCircle, AlertCircle, BookOpen, MessageCircle } from 'lucide-react'
import { askDocuments, searchDocuments } from '../services/api'

type ResultRecord = Record<string, unknown>

function asRecord(value: unknown): ResultRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as ResultRecord : null
}

function extractAnswer(value: unknown): string {
  const record = asRecord(value)
  if (!record) return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
  for (const key of ['answer', 'response', 'result', 'message']) {
    if (typeof record[key] === 'string') return record[key] as string
  }
  return ''
}

function extractSources(value: unknown): ResultRecord[] {
  const record = asRecord(value)
  if (!record) return []
  for (const key of ['sources', 'results', 'chunks', 'matches']) {
    const candidate = record[key]
    if (Array.isArray(candidate)) return candidate.map(asRecord).filter((item): item is ResultRecord => item !== null)
  }
  return []
}

function sourceText(source: ResultRecord, keys: string[], fallback: string) {
  for (const key of keys) if (typeof source[key] === 'string' || typeof source[key] === 'number') return String(source[key])
  return fallback
}

function DocumentQAPage() {
  const [question, setQuestion] = useState('')
  const [mode, setMode] = useState<'ask' | 'search'>('ask')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<unknown>(null)
  const [lastQuestion, setLastQuestion] = useState('')

  async function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = question.trim()
    if (!trimmed || loading) return
    setLoading(true)
    setError('')
    setResult(null)
    setLastQuestion(trimmed)
    try {
      const response = mode === 'ask' ? await askDocuments(trimmed, 3) : await searchDocuments(trimmed, 3)
      setResult(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The document request failed.')
    } finally {
      setLoading(false)
    }
  }

  const answer = result === null ? '' : extractAnswer(result)
  const sources = result === null ? [] : extractSources(result)

  return (
    <div className="workspace-page qa-page">
      <section className="workspace-heading">
        <div>
          <span className="eyebrow">RETRIEVAL AUGMENTED GENERATION</span>
          <h1>Document Q&amp;A</h1>
          <p>Ask questions grounded in your uploaded documents, or search for relevant passages.</p>
        </div>
        <div className="workspace-heading-icon"><Sparkles size={30} /></div>
      </section>

      <section className="qa-panel">
        <div className="qa-mode-switch" role="group" aria-label="Document operation">
          <button className={mode === 'ask' ? 'selected' : ''} onClick={() => { setMode('ask'); setResult(null); setError('') }}><MessageCircle size={16} /> Ask a question</button>
          <button className={mode === 'search' ? 'selected' : ''} onClick={() => { setMode('search'); setResult(null); setError('') }}><Search size={16} /> Search passages</button>
        </div>
        <form className="qa-form" onSubmit={(event) => void submitQuestion(event)}>
          <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={3} placeholder={mode === 'ask' ? 'Ask something about your uploaded documents...' : 'Search for a topic or phrase in your documents...'} aria-label="Question for your documents" />
          <div className="qa-form-footer"><span>{mode === 'ask' ? 'Answers use retrieved document context.' : 'Find the most relevant document chunks.'}</span><button className="primary-action" type="submit" disabled={loading || !question.trim()}>{loading ? <LoaderCircle size={17} className="loading-spinner" /> : mode === 'ask' ? <Sparkles size={17} /> : <Search size={17} />}{loading ? 'Working...' : mode === 'ask' ? 'Ask documents' : 'Search documents'}</button></div>
        </form>
      </section>

      {error && <div className="workspace-alert error" role="alert"><AlertCircle size={17} />{error}</div>}

      {result !== null && (
        <section className="qa-results">
          <div className="qa-result-heading"><div><span className="eyebrow">{mode === 'ask' ? 'GENERATED ANSWER' : 'RETRIEVAL RESULTS'}</span><h2>{lastQuestion}</h2></div></div>
          {mode === 'ask' && answer ? <div className="qa-answer"><div className="qa-answer-icon"><Sparkles size={18} /></div><div className="qa-answer-content"><strong>Answer</strong><p>{answer}</p></div></div> : null}
          {sources.length > 0 && <div className="qa-sources"><h3><BookOpen size={17} /> Sources ({sources.length})</h3>{sources.map((source, index) => {
            const filename = sourceText(source, ['filename', 'document_name', 'source', 'file_name'], `Source ${index + 1}`)
            const page = sourceText(source, ['page_number', 'page', 'page_num'], '')
            const content = sourceText(source, ['content', 'text', 'chunk', 'page_content'], '')
            return <article className="qa-source-card" key={`${filename}-${index}`}><div className="qa-source-meta"><FileText size={16} /><strong>{filename}</strong>{page && <span>Page {page}</span>}</div>{content && <p>{content}</p>}</article>
          })}</div>}
          {!answer && sources.length === 0 && <pre className="qa-raw-result">{JSON.stringify(result, null, 2)}</pre>}
        </section>
      )}
    </div>
  )
}

export default DocumentQAPage
