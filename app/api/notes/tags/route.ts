import { ApiError, owner, readBody } from '@/lib/api'
import { askGemini, hasGemini } from '@/lib/gemini'
import { prisma } from '@/lib/prisma'
import { cleanTags, readTags } from '@/lib/tags'

/** Asks Gemini for tags for a saved note and adds them to its own. */
export const POST = owner(async (request) => {
  if (!hasGemini()) throw new ApiError(503, "Gemini isn't set up.")
  const { id } = await readBody(request)
  const note = await prisma.note.findUnique({ where: { id: String(id) } })
  if (!note) throw new ApiError(404, 'That note was already deleted.')
  const suggested = await askGemini(
    `Suggest 1 to 3 short tags for the note below. Answer with only a JSON array of lowercase strings, such as ["work","idea"].\n\nNote:\n${note.content}`,
  )
  const tags = cleanTags([...readTags(note.tags), ...cleanTags(suggested).slice(0, 3)])
  await prisma.note.updateMany({ where: { id: note.id }, data: { tags: JSON.stringify(tags) } })
  return { tags }
})
