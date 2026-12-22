'use client'

import { useCallback, useEffect, useState } from 'react'
import { api, DEFAULTS, loadSettings, store, type Habit, type Settings as Preferences, type Task } from '@/lib/client'
import { dayOf } from '@/lib/days'
import Focus, { useTimer } from './Focus'
import Habits from './Habits'
import Notes from './Notes'
import Settings from './Settings'
import Today from './Today'

const TABS = [['today', 'Today'], ['focus', 'Focus'], ['notes', 'Notes'], ['habits', 'Habits']] as const
type Tab = (typeof TABS)[number][0] | 'settings'

function readTab(): Tab {
  const tab = new URLSearchParams(window.location.search).get('tab')
  if (tab === 'settings') return tab
  return TABS.find(([id]) => id === tab)?.[0] ?? 'today'
}

export default function App() {
  // Filled in after loading, because the server doesn't know the owner's time zone or settings
  const [now, setNow] = useState<Date | null>(null)
  const [tab, setTab] = useState<Tab>('today')
  const [settings, setSettings] = useState<Preferences>(DEFAULTS)
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [habits, setHabits] = useState<Habit[] | null>(null)
  const [notice, setNotice] = useState('')
  const timer = useTimer(settings)
  const today = now && dayOf(now)

  /** Runs an action and shows a message if it fails. Returns whether it worked. */
  const attempt = useCallback(async (action: () => Promise<unknown>) => {
    try {
      await action()
      return true
    } catch (problem) {
      setNotice((problem as Error).message)
      return false
    }
  }, [])

  const loadTasks = useCallback(async () => setTasks((await api<{ tasks: Task[] }>('tasks')).tasks), [])
  const loadHabits = useCallback(async () => {
    setHabits((await api<{ habits: Habit[] }>(`habits?day=${dayOf(new Date())}`)).habits)
  }, [])

  useEffect(() => {
    setNow(new Date())
    setSettings(loadSettings())
    setTab(readTab())
    const tick = setInterval(() => setNow(new Date()), 15_000)
    const back = () => setTab(readTab())
    window.addEventListener('popstate', back)
    return () => {
      clearInterval(tick)
      window.removeEventListener('popstate', back)
    }
  }, [])

  // Loads at the start, after midnight, and when returning from another device or app
  useEffect(() => {
    if (!today) return
    const load = () => {
      if (document.visibilityState === 'visible') attempt(() => Promise.all([loadTasks(), loadHabits()]))
    }
    load()
    document.addEventListener('visibilitychange', load)
    return () => document.removeEventListener('visibilitychange', load)
  }, [today, attempt, loadTasks, loadHabits])

  useEffect(() => {
    if (!notice) return
    const hide = setTimeout(() => setNotice(''), 8000)
    return () => clearTimeout(hide)
  }, [notice])

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', settings.accentColor)
  }, [settings.accentColor])

  function open(next: Tab) {
    setTab(next)
    window.history.pushState(null, '', next === 'today' ? '/' : `/?tab=${next}`)
    window.scrollTo(0, 0)
  }

  if (!now || !today) return null

  const hour = now.getHours()
  const sky = hour < 5 || hour >= 20 ? 'night' : hour < 10 ? 'morning' : hour < 17 ? 'day' : 'evening'
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const tickHabit = (habit: Habit, day: string) => attempt(async () => {
    await api('habits', 'PATCH', { id: habit.id, day, done: !habit.done.includes(day) })
    await loadHabits()
  })

  return (
    <>
      <header className={`sky ${sky}`}>
        <div className="bar">
          <strong>DayOS</strong>
          {timer.running && tab !== 'focus' && (
            <button className="quiet" onClick={() => open('focus')}>{timer.label} {timer.clock}</button>
          )}
          <button className="quiet" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => open('settings')}>Settings</button>
        </div>
        {tab === 'today' && (
          <div className="greeting">
            <h1>{greeting}{settings.name.trim() && `, ${settings.name.trim()}`}</h1>
            <p>{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
        )}
      </header>

      <nav aria-label="Main">
        {TABS.map(([id, name]) => (
          <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => open(id)}>{name}</button>
        ))}
      </nav>

      <main>
        {tab === 'today' && (
          <Today {...{ today, tasks, habits, attempt, loadTasks, tickHabit }} openHabits={() => open('habits')}
            focusOn={(task) => { timer.setTaskId(task.id); open('focus') }} />
        )}
        {tab === 'focus' && <Focus {...{ timer, tasks, attempt, loadTasks }} />}
        {tab === 'notes' && <Notes attempt={attempt} />}
        {tab === 'habits' && <Habits {...{ today, habits, attempt, loadHabits, tickHabit }} />}
        {tab === 'settings' && (
          <Settings settings={settings} attempt={attempt} change={(next) => {
            setSettings(next)
            store('dayos-settings', next)
          }} />
        )}
      </main>

      <div className="notice" role="alert">
        {notice && <p>{notice} <button onClick={() => setNotice('')}>Close</button></p>}
      </div>
    </>
  )
}

export type Attempt = (action: () => Promise<unknown>) => Promise<boolean>
