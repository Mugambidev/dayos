import { ApiError, owner, readBody, readDay } from '@/lib/api'
import { askGemini, hasGemini } from '@/lib/gemini'
import { prisma } from '@/lib/prisma'

export const GET = owner(async (request) => {
  const plan = await prisma.plan.findUnique({ where: { day: readDay(request.nextUrl.searchParams.get('day')) } })
  return { plan: plan ? JSON.parse(plan.content) : null, gemini: hasGemini() }
})

/** Suggests an order for today's tasks and habits, and keeps it for the day. */
export const POST = owner(async (request) => {
  if (!hasGemini()) throw new ApiError(503, "Gemini isn't set up.")
  const body = await readBody(request)
  const day = readDay(body.day)
  const time = typeof body.time === 'string' && /^\d{2}:\d{2}$/.test(body.time) ? body.time : '09:00'

  const [tasks, habits] = await Promise.all([
    prisma.task.findMany({ where: { completed: false }, orderBy: { createdAt: 'asc' }, take: 25 }),
    prisma.habit.findMany({ where: { logs: { none: { date: day } } }, take: 25 }),
  ])
  if (!tasks.length && !habits.length) throw new ApiError(400, 'Add a task or habit first, so there is something to plan.')

  const list = (items: string[]) => items.map((item) => `- ${item}`).join('\n') || '- none'
  const steps = await askGemini(`Help one person plan the rest of their day. It is ${time} on ${day}.

Tasks still open:
${list(tasks.map(({ title }) => title))}

Habits not done yet today:
${list(habits.map(({ name }) => name))}

Choose what matters most and put it in a sensible order. Use only the tasks and habits listed. Write in plain words, with no pep talk.
Answer with only a JSON array of 2 to 5 strings. Each is one step of at most 20 words.`)
  const plan = Array.isArray(steps) ? steps.filter((step) => typeof step === 'string' && step.trim()).slice(0, 5) : []
  if (!plan.length) throw new ApiError(502, "Gemini's answer wasn't usable. Try again.")

  const content = JSON.stringify(plan)
  await prisma.plan.upsert({ where: { day }, create: { day, content }, update: { content } })
  return { plan }
})
