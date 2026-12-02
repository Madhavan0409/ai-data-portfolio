import { useEffect, useRef, useState } from 'react'
import { FileText, UploadCloud, Trash2, RefreshCw, Search, CheckCircle2, AlertCircle } from 'lucide-react'
import { deleteDocument, getDocuments, uploadDocument, type Document } from '../services/api'

function KnowledgeBasePage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function loadDocuments() {
    setError('')
    try {
      const data = await getDocuments()
      setDocuments(data.documents ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    async function initialLoad() {
      try {
        const data = await getDocuments()
        if (active) setDocuments(data.documents ?? [])
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Could not load documents.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void initialLoad()
    return () => { active = false }
  }, [])

  async function handleUpload(file?: File) {
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.')
      return
    }
    setUploading(true)
    setError('')
    setNotice('')
    try {
      await uploadDocument(file)
      setNotice(`${file.name} uploaded and processed successfully.`)
      await loadDocuments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleDelete(document: Document) {
    if (!window.confirm(`Delete "${document.filename}" and its indexed chunks?`)) return
    setDeletingId(document.id)
    setError('')
    setNotice('')
    try {
      await deleteDocument(document.id)
      setDocuments((current) => current.filter((item) => item.id !== document.id))
      setNotice(`${document.filename} was deleted.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete document.')
    } finally {
      setDeletingId(null)
    }
  }

  const filteredDocuments = documents.filter((document) =>
    document.filename.toLowerCase().includes(query.trim().toLowerCase()),
  )

  return (
    <div className="workspace-page">
      <section className="workspace-heading">
        <div>
          <span className="eyebrow">YOUR PRIVATE LIBRARY</span>
          <h1>Knowledge Base</h1>
          <p>Upload PDFs, manage your documents and build your searchable knowledge library.</p>
        </div>
        <div className="workspace-heading-icon"><FileText size={30} /></div>
      </section>

      <section className="upload-panel">
        <div className="upload-panel-icon"><UploadCloud size={27} /></div>
        <div className="upload-panel-copy">
          <h2>Add a document</h2>
          <p>Choose a PDF to extract its text, create chunks and index it for document Q&amp;A.</p>
          <span>PDF files only · Select a file to upload</span>
        </div>
        <input
          ref={fileInputRef}
          className="visually-hidden-input"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => void handleUpload(event.target.files?.[0])}
          disabled={uploading}
        />
        <button className="primary-action" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          {uploading ? <RefreshCw size={17} className="loading-spinner" /> : <UploadCloud size={17} />}
          {uploading ? 'Uploading...' : 'Choose PDF'}
        </button>
      </section>

      {error && <div className="workspace-alert error" role="alert"><AlertCircle size={17} />{error}</div>}
      {notice && <div className="workspace-alert success" role="status"><CheckCircle2 size={17} />{notice}</div>}

      <section className="documents-panel">
        <div className="documents-toolbar">
          <div><h2>Your documents</h2><p>{documents.length} document{documents.length === 1 ? '' : 's'} indexed</p></div>
          <div className="documents-tools">
            <label className="document-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter documents" /></label>
            <button className="icon-action" onClick={() => void loadDocuments()} title="Refresh documents"><RefreshCw size={17} /></button>
          </div>
        </div>

        {loading ? <div className="workspace-empty">Loading your documents...</div> : filteredDocuments.length === 0 ? (
          <div className="workspace-empty"><FileText size={28} /><strong>{documents.length ? 'No matching documents' : 'Your library is empty'}</strong><span>{documents.length ? 'Try another filename.' : 'Upload your first PDF to get started.'}</span></div>
        ) : (
          <div className="document-list">
            {filteredDocuments.map((document) => (
              <article className="document-row" key={document.id}>
                <div className="document-file-icon"><FileText size={21} /></div>
                <div className="document-file-info"><strong title={document.filename}>{document.filename}</strong><span>{document.page_count} pages · {document.chunk_count} chunks · {document.created_at}</span></div>
                <span className="document-ready"><span className="status-dot" /> Indexed</span>
                <button className="icon-action danger-action" onClick={() => void handleDelete(document)} disabled={deletingId === document.id} title="Delete document" aria-label={`Delete ${document.filename}`}>
                  {deletingId === document.id ? <RefreshCw size={17} className="loading-spinner" /> : <Trash2 size={17} />}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default KnowledgeBasePage
