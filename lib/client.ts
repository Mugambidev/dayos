export interface Task { id: string; title: string; completed: boolean; completedAt: string | null }
export interface Habit { id: string; name: string; emoji: string; streak: number; done: string[] }
export interface Note { id: string; content: string; tags: string[]; createdAt: string }

export interface Settings {
  name: string
  accentColor: string
  focusPreset: string
  customWork: number
  customShort: number
  customLong: number
  soundEnabled: boolean
}

export const ACCENTS = [
  { name: 'Amber', color: '#985a00', was: '#f59e0b' },
  { name: 'Blue', color: '#1f63b5', was: '#22d3ee' },
  { name: 'Green', color: '#1b7450', was: '#34d399' },
  { name: 'Violet', color: '#6b4ac0', was: '#a78bfa' },
  { name: 'Rose', color: '#b32d5b', was: '#fb7185' },
]

export const PRESETS = [
  { name: 'Classic', focus: 25, short: 5, long: 15 },
  { name: 'Flow', focus: 50, short: 10, long: 20 },
  { name: 'Sprint', focus: 15, short: 3, long: 10 },
]

export const DEFAULTS: Settings = {
  name: '', accentColor: ACCENTS[1].color, focusPreset: 'Classic', customWork: 25, customShort: 5, customLong: 15, soundEnabled: true,
}

export function readStored<T>(key: string): Partial<T> {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}')
    return stored && typeof stored === 'object' ? stored : {}
  } catch {
    return {}
  }
}

export function store(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage can be blocked. The app still works until the page is closed.
  }
}

export function loadSettings(): Settings {
  const settings = { ...DEFAULTS, ...readStored<Settings>('dayos-settings') }
  // Colors saved by earlier versions were too pale for white text
  const accent = ACCENTS.find(({ color, was }) => settings.accentColor === color || settings.accentColor === was)
  return { ...settings, accentColor: (accent ?? ACCENTS[1]).color }
}

/** Minutes for each timer mode. */
export function lengths(settings: Settings) {
  const minutes = (value: number) => Math.min(120, Math.max(1, Math.round(Number(value)) || 1))
  const preset = PRESETS.find(({ name }) => name === settings.focusPreset)
  return preset ?? { focus: minutes(settings.customWork), short: minutes(settings.customShort), long: minutes(settings.customLong) }
}

/** Calls the DayOS server. Throws an error with a message that can be shown. */
export async function api<T = unknown>(path: string, method = 'GET', body?: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error("Can't reach DayOS. Check your connection.")
  }
  if (response.status === 401 && path !== 'login') {
    window.location.assign('/login')
    throw new Error('Sign in again.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong. Try again.')
  return data
}
