import { useState, type FormEvent } from 'react'
import { api, type Habit } from '@/lib/client'
import { weekEnding } from '@/lib/days'
import type { Attempt } from './App'

const EMOJI = ['✅', '💪', '📚', '🧘', '🏃', '💧', '🥗', '😴', '✍️', '🎯', '🧠', '🎨', '🚴', '🌿', '💊']

interface Props {
  today: string
  habits: Habit[] | null
  attempt: Attempt
  loadHabits: () => Promise<void>
  tickHabit: (habit: Habit, day: string) => Promise<boolean>
}

export default function Habits({ today, habits, attempt, loadHabits, tickHabit }: Props) {
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState(EMOJI[0])
  const dayName = (day: string, weekday: 'narrow' | 'long') => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday })

  async function add(event: FormEvent) {
    event.preventDefault()
    const added = await attempt(async () => {
      await api('habits', 'POST', { name, emoji })
      await loadHabits()
    })
    if (added) setName('')
  }

  const remove = (habit: Habit) => window.confirm(`Delete ${habit.name} and its history?`) && attempt(async () => {
    await api('habits', 'DELETE', { id: habit.id })
    await loadHabits()
  })

  return (
    <section>
      <h2>Habits</h2>
      <form className="add" onSubmit={add}>
        <select aria-label="Emoji" value={emoji} onChange={(event) => setEmoji(event.target.value)}>
          {EMOJI.map((option) => <option key={option}>{option}</option>)}
        </select>
        <input aria-label="New habit" placeholder="Something to do every day" value={name} maxLength={100} required onChange={(event) => setName(event.target.value)} />
        <button className="primary">Add</button>
      </form>
      {habits && habits.length > 0 && <p className="hint">Forgot to tick a day? You can still mark any of the last seven.</p>}
      <ul className="habits">
        {habits?.map((habit) => (
          <li key={habit.id}>
            <div>
              <h3>{habit.emoji} {habit.name}</h3>
              <p className="hint">{habit.streak === 0 ? 'No streak yet' : habit.streak === 1 ? '1 day in a row' : `${habit.streak} days in a row`}</p>
            </div>
            <div className="week" role="group" aria-label={`${habit.name}, last seven days`}>
              {weekEnding(today).map((day) => (
                <button key={day} aria-pressed={habit.done.includes(day)} aria-label={day === today ? 'Today' : dayName(day, 'long')} onClick={() => tickHabit(habit, day)}>
                  {dayName(day, 'narrow')}
                </button>
              ))}
            </div>
            <button className="text" aria-label={`Delete ${habit.name}`} onClick={() => remove(habit)}>✕</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
