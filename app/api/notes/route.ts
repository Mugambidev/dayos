import { owner, readBody, readText } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { hashtags, readTags } from '@/lib/tags'

export const GET = owner(async () => {
  const notes = await prisma.note.findMany({ orderBy: { createdAt: 'desc' } })
  return { notes: notes.map((note) => ({ ...note, tags: readTags(note.tags) })) }
})

export const POST = owner(async (request) => {
  const content = readText((await readBody(request)).content, 'The note', 10_000)
  const tags = hashtags(content)
  const note = await prisma.note.create({ data: { content, tags: JSON.stringify(tags) } })
  return { note: { ...note, tags } }
})

export const DELETE = owner(async (request) => {
  const { id } = await readBody(request)
  await prisma.note.deleteMany({ where: { id: String(id) } })
  return { ok: true }
})
