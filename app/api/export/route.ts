import { owner } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { readTags } from '@/lib/tags'

/** Everything the owner has saved. */
export const GET = owner(async () => {
  const [tasks, habits, notes] = await Promise.all([
    prisma.task.findMany({ orderBy: { createdAt: 'asc' }, select: { title: true, completed: true, completedAt: true, createdAt: true } }),
    prisma.habit.findMany({ orderBy: { createdAt: 'asc' }, include: { logs: { orderBy: { date: 'asc' } } } }),
    prisma.note.findMany({ orderBy: { createdAt: 'asc' } }),
  ])
  return {
    tasks,
    habits: habits.map(({ name, emoji, createdAt, logs }) => ({ name, emoji, createdAt, done: logs.map(({ date }) => date) })),
    notes: notes.map(({ content, tags, createdAt }) => ({ content, tags: readTags(tags), createdAt })),
  }
})
