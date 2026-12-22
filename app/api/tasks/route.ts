import { ApiError, owner, readBody, readText } from '@/lib/api'
import { prisma } from '@/lib/prisma'

const select = { id: true, title: true, completed: true, completedAt: true }

/** Open tasks, and ones finished recently enough to still be shown for today in any time zone. */
export const GET = owner(async () => ({
  tasks: await prisma.task.findMany({
    where: { OR: [{ completed: false }, { completedAt: { gt: new Date(Date.now() - 48 * 3_600_000) } }] },
    orderBy: { createdAt: 'asc' },
    select,
  }),
}))

export const POST = owner(async (request) => {
  const { title } = await readBody(request)
  return { task: await prisma.task.create({ data: { title: readText(title, 'The task', 300) }, select }) }
})

export const PATCH = owner(async (request) => {
  const { id, completed } = await readBody(request)
  if (typeof completed !== 'boolean') throw new ApiError(400, 'Say whether the task is completed.')
  const { count } = await prisma.task.updateMany({
    where: { id: String(id) },
    data: { completed, completedAt: completed ? new Date() : null },
  })
  if (!count) throw new ApiError(404, 'That task was already deleted.')
  return { ok: true }
})

export const DELETE = owner(async (request) => {
  const { id } = await readBody(request)
  await prisma.task.deleteMany({ where: { id: String(id) } })
  return { ok: true }
})
