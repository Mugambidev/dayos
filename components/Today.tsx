import { useEffect, useState, type FormEvent } from 'react'
import { api, type Habit, type Task } from '@/lib/client'
import { dayOf } from '@/lib/days'
import type { Attempt } from './App'

interface Props {
  today: string
  tasks: Task[] | null
  habits: Habit[] | null
  attempt: Attempt
  loadTasks: () => Promise<void>
  tickHabit: (habit: Habit, day: string) => Promise<boolean>
  openHabits: () => void
  focusOn: (task: Task) => void
}

export default function Today({ today, tasks, habits, attempt, loadTasks, tickHabit, openHabits, focusOn }: Props) {
  const [title, setTitle] = useState('')
  const open = tasks?.filter((task) => !task.completed) ?? []
  const finished = tasks?.filter((task) => task.completedAt && dayOf(new Date(task.completedAt)) === today) ?? []

  async function add(event: FormEvent) {
    event.preventDefault()
    const added = await attempt(async () => {
      await api('tasks', 'POST', { title })
      await loadTasks()
    })
    if (added) setTitle('')
  }

  const change = (method: string, body: object) => attempt(async () => {
    await api('tasks', method, body)
    await loadTasks()
  })

  return (
    <div className="columns">
      <section>
        <h2>Tasks</h2>
        <form className="add" onSubmit={add}>
          <input aria-label="New task" placeholder="Add a task" value={title} maxLength={300} required onChange={(event) => setTitle(event.target.value)} />
          <button className="primary">Add</button>
        </form>
        {tasks && !tasks.length && <p className="hint">Nothing to do yet. Add the first thing on your mind.</p>}
        <ul className="list">
          {[...open, ...finished].map((task) => (
            <li key={task.id}>
              <label>
                <input type="checkbox" checked={task.completed} onChange={() => change('PATCH', { id: task.id, completed: !task.completed })} />
                <span>{task.title}</span>
              </label>
              {!task.completed && <button className="text" aria-label={`Focus on ${task.title}`} onClick={() => focusOn(task)}>Focus</button>}
              <button className="text" aria-label={`Delete ${task.title}`} onClick={() => change('DELETE', { id: task.id })}>✕</button>
            </li>
          ))}
        </ul>
      </section>

      <div>
        <section>
          <h2>Habits</h2>
          {habits && !habits.length && <p className="hint">Small things you want to do every day.</p>}
          <ul className="list">
            {habits?.map((habit) => (
              <li key={habit.id}>
                <label>
                  <input type="checkbox" checked={habit.done.includes(today)} onChange={() => tickHabit(habit, today)} />
                  <span>{habit.emoji} {habit.name}</span>
                </label>
                {habit.streak > 1 && <span className="hint">{habit.streak} days</span>}
              </li>
            ))}
          </ul>
          {habits && !habits.length && <button onClick={openHabits}>Add a habit</button>}
        </section>
        <Plan key={today} today={today} attempt={attempt} />
      </div>
    </div>
  )
}

/** Shows a plan only when asked for, so opening the app doesn't use up Gemini's free quota. */
function Plan({ today, attempt }: { today: string; attempt: Attempt }) {
  const [plan, setPlan] = useState<string[] | null>(null)
  const [available, setAvailable] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    attempt(async () => {
      const saved = await api<{ plan: string[] | null; gemini: boolean }>(`plan?day=${today}`)
      setPlan(saved.plan)
      setAvailable(saved.gemini)
    })
  }, [today, attempt])

  async function suggest() {
    setBusy(true)
    const time = new Date().toTimeString().slice(0, 5)
    await attempt(async () => setPlan((await api<{ plan: string[] }>('plan', 'POST', { day: today, time })).plan))
    setBusy(false)
  }

  if (!plan && !available) return null
  return (
    <section>
      <h2>Plan for today</h2>
      {plan
        ? <ol className="plan">{plan.map((step) => <li key={step}>{step}</li>)}</ol>
        : <p className="hint">Gemini can suggest an order for your open tasks and habits. Their names are sent to Google.</p>}
      {available && <button disabled={busy} onClick={suggest}>{busy ? 'Thinking...' : plan ? 'Suggest again' : 'Suggest a plan'}</button>}
    </section>
  )
}
