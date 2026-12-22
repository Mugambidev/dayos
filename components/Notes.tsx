import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, type Note } from '@/lib/client'
import type { Attempt } from './App'

export default function Notes({ attempt }: { attempt: Attempt }) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('')
  const [tagging, setTagging] = useState('')
  const [gemini, setGemini] = useState(false)

  const load = useCallback(() => attempt(async () => setNotes((await api<{ notes: Note[] }>('notes')).notes)), [attempt])
  useEffect(() => {
    load()
    api<{ gemini: boolean }>('plan?day=2000-01-01').then((answer) => setGemini(answer.gemini), () => {})
  }, [load])

  async function save(event?: FormEvent) {
    event?.preventDefault()
    if (busy || !content.trim()) return
    setBusy(true)
    const saved = await attempt(async () => {
      const { note } = await api<{ note: Note }>('notes', 'POST', { content })
      setNotes((old) => [note, ...(old ?? [])])
    })
    if (saved) setContent('')
    setBusy(false)
  }

  async function suggestTags(note: Note) {
    setTagging(note.id)
    await attempt(async () => {
      const { tags } = await api<{ tags: string[] }>('notes/tags', 'POST', { id: note.id })
      setNotes((old) => old?.map((other) => other.id === note.id ? { ...other, tags } : other) ?? null)
    })
    setTagging('')
  }

  const remove = (note: Note) => window.confirm('Delete this note?') && attempt(async () => {
    await api('notes', 'DELETE', { id: note.id })
    setNotes((old) => old?.filter(({ id }) => id !== note.id) ?? null)
  })

  const tags = [...new Set(notes?.flatMap((note) => note.tags))].sort()
  // A chosen tag disappears when its last note is deleted
  const chosen = tags.includes(tag) ? tag : ''
  const shown = notes?.filter((note) =>
    (!chosen || note.tags.includes(chosen)) && note.content.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <section>
      <h2>Notes</h2>
      <form onSubmit={save}>
        <textarea aria-label="New note" placeholder="Write it down. Add #tags anywhere." rows={3} maxLength={10000} required value={content}
          onChange={(event) => setContent(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) save() }} />
        <button className="primary" disabled={busy}>Save note</button>
      </form>

      {notes && notes.length > 0 && (
        <div className="filters">
          <input type="search" aria-label="Search notes" placeholder="Search notes" value={search} onChange={(event) => setSearch(event.target.value)} />
          {tags.length > 0 && (
            <select aria-label="Tag" value={chosen} onChange={(event) => setTag(event.target.value)}>
              <option value="">All tags</option>
              {tags.map((name) => <option key={name}>{name}</option>)}
            </select>
          )}
        </div>
      )}

      {notes && !notes.length && <p className="hint">Your notes will appear here, newest first.</p>}
      {notes && notes.length > 0 && !shown?.length && <p className="hint">No notes match.</p>}
      <ul className="notes">
        {shown?.map((note) => (
          <li key={note.id}>
            <p>{note.content}</p>
            <footer>
              <span className="hint">
                {new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                {note.tags.map((name) => ` #${name}`)}
              </span>
              {gemini && !note.tags.length && (
                <button className="text" disabled={tagging === note.id} onClick={() => suggestTags(note)}>
                  {tagging === note.id ? 'Thinking...' : 'Suggest tags'}
                </button>
              )}
              <button className="text" aria-label="Delete note" onClick={() => remove(note)}>✕</button>
            </footer>
          </li>
        ))}
      </ul>
    </section>
  )
}
