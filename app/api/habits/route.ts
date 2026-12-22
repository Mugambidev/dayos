import { ApiError, owner, readBody, readDay, readText } from '@/lib/api'
import { streak, weekEnding } from '@/lib/days'
import { prisma } from '@/lib/prisma'

export const GET = owner(async (request) => {
  const today = readDay(request.nextUrl.searchParams.get('day'))
  const week = weekEnding(today)
  const habits = await prisma.habit.findMany({ include: { logs: { select: { date: true } } }, orderBy: { createdAt: 'asc' } })
  return {
    habits: habits.map(({ id, name, emoji, logs }) => {
      const done = logs.map(({ date }) => date)
      return { id, name, emoji, streak: streak(done, today), done: week.filter((day) => done.includes(day)) }
    }),
  }
})

export const POST = owner(async (request) => {
  const { name, emoji } = await readBody(request)
  const { id } = await prisma.habit.create({
    data: { name: readText(name, 'The habit', 100), emoji: readText(emoji, 'The emoji', 16) },
  })
  return { id }
})

/** Ticks or unticks a habit for one day. */
export const PATCH = owner(async (request) => {
  const { id, day, done } = await readBody(request)
  const key = { habitId: String(id), date: readDay(day) }
  if (typeof done !== 'boolean') throw new ApiError(400, 'Say whether the habit is done.')
  if (!done) {
    await prisma.habitLog.deleteMany({ where: key })
    return { ok: true }
  }
  if (!await prisma.habit.count({ where: { id: key.habitId } })) throw new ApiError(404, 'That habit was already deleted.')
  await prisma.habitLog.createMany({ data: [key], skipDuplicates: true })
  return { ok: true }
})

export const DELETE = owner(async (request) => {
  const { id } = await readBody(request)
  await prisma.habit.deleteMany({ where: { id: String(id) } })
  return { ok: true }
})
