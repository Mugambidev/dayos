import { useCallback, useEffect, useRef, useState } from 'react'
import { api, lengths, readStored, store, type Settings, type Task } from '@/lib/client'
import { dayOf } from '@/lib/days'
import type { Attempt } from './App'

const MODES = { focus: 'Focus', short: 'Short break', long: 'Long break' }
type Mode = keyof typeof MODES

interface State {
  mode: Mode
  endsAt: number | null // While running
  left: number | null // Milliseconds left while paused, or null for the full length
  taskId: string
  day: string
  sessions: number // Focus sessions finished on that day
}

const START: State = { mode: 'focus', endsAt: null, left: null, taskId: '', day: '', sessions: 0 }

/**
 * Keeps the timer going across tabs and reloads. It stores when the timer ends
 * instead of counting seconds, because browsers slow down pages in the background.
 */
export function useTimer(settings: Settings) {
  const [state, setState] = useState<State>(START)
  const [now, setNow] = useState(0)
  const audio = useRef<AudioContext | null>(null)
  const full = lengths(settings)[state.mode] * 60_000
  const running = state.endsAt !== null
  const left = state.endsAt !== null ? Math.max(0, state.endsAt - now) : state.left ?? full
  const seconds = Math.ceil(left / 1000)
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  const change = useCallback((patch: Partial<State>) => setState((old) => {
    const next = { ...old, ...patch }
    store('dayos-timer', next)
    return next
  }), [])

  useEffect(() => {
    setNow(Date.now())
    setState({ ...START, ...readStored<State>('dayos-timer') })
  }, [])

  useEffect(() => {
    if (!running) return
    setNow(Date.now())
    const tick = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tick)
  }, [running])

  useEffect(() => {
    if (state.endsAt === null || !now || now < state.endsAt) return
    const day = dayOf(new Date(state.endsAt))
    const sessions = (state.day === day ? state.sessions : 0) + (state.mode === 'focus' ? 1 : 0)
    // A break follows each session, and every fourth break is a long one
    const mode = state.mode !== 'focus' ? 'focus' : sessions % 4 === 0 ? 'long' : 'short'
    change({ mode, endsAt: null, left: null, day, sessions })
    if (settings.soundEnabled) beep(audio.current)
  }, [now, state, settings.soundEnabled, change])

  useEffect(() => {
    document.title = running ? `${clock} ${MODES[state.mode]}` : 'DayOS'
  }, [running, clock, state.mode])

  return {
    running, clock, label: MODES[state.mode], mode: state.mode, taskId: state.taskId, part: Math.min(1, left / full), started: left < full,
    sessions: state.day === dayOf(new Date()) ? state.sessions : 0,
    setTaskId: (taskId: string) => change({ taskId }),
    setMode: (mode: Mode) => change({ mode, endsAt: null, left: null }),
    reset: () => change({ endsAt: null, left: null }),
    toggle() {
      if (running) {
        change({ endsAt: null, left })
        return
      }
      // Browsers only allow sound that was set up by a click
      audio.current ??= new AudioContext()
      audio.current.resume()
      setNow(Date.now())
      change({ endsAt: Date.now() + left, left: null })
    },
  }
}

function beep(audio: AudioContext | null) {
  if (!audio) return
  for (const [index, pitch] of [523, 659, 784].entries()) {
    const start = audio.currentTime + index * 0.25
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = pitch
    volume.gain.setValueAtTime(0.25, start)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.6)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 0.6)
  }
}

interface Props {
  timer: ReturnType<typeof useTimer>
  tasks: Task[] | null
  attempt: Attempt
  loadTasks: () => Promise<void>
}

export default function Focus({ timer, tasks, attempt, loadTasks }: Props) {
  const open = tasks?.filter((task) => !task.completed) ?? []
  const task = open.find(({ id }) => id === timer.taskId)
  const around = 2 * Math.PI * 94

  return (
    <section className="focus">
      <h2 className="hidden">Focus timer</h2>
      <div className="choices" role="group" aria-label="Timer">
        {Object.entries(MODES).map(([mode, name]) => (
          <button key={mode} aria-pressed={timer.mode === mode} onClick={() => timer.setMode(mode as Mode)}>{name}</button>
        ))}
      </div>

      <div className="dial">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="94" />
          <circle cx="100" cy="100" r="94" className="left" strokeDasharray={around} strokeDashoffset={around * (1 - timer.part)} />
        </svg>
        <span role="timer">{timer.clock}</span>
      </div>

      <div className="row">
        <button className="primary" onClick={timer.toggle}>{timer.running ? 'Pause' : timer.started ? 'Continue' : 'Start'}</button>
        <button disabled={!timer.started && !timer.running} onClick={timer.reset}>Reset</button>
      </div>

      <label>Working on
        <select value={task?.id ?? ''} onChange={(event) => timer.setTaskId(event.target.value)}>
          <option value="">No task chosen</option>
          {open.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      {task && (
        <button onClick={() => attempt(async () => {
          await api('tasks', 'PATCH', { id: task.id, completed: true })
          await loadTasks()
        })}>Mark as done</button>
      )}
      <p className="hint">{timer.sessions === 1 ? '1 focus session' : `${timer.sessions} focus sessions`} finished today</p>
    </section>
  )
}
