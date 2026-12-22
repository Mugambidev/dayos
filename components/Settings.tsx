import { ACCENTS, api, PRESETS, type Settings as Preferences } from '@/lib/client'
import type { Attempt } from './App'

interface Props {
  settings: Preferences
  change: (settings: Preferences) => void
  attempt: Attempt
}

export default function Settings({ settings, change, attempt }: Props) {
  const set = (patch: Partial<Preferences>) => change({ ...settings, ...patch })
  const custom = !PRESETS.some(({ name }) => name === settings.focusPreset)

  const download = () => attempt(async () => {
    const data = await api('export')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    link.download = 'dayos.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  })

  const signOut = () => attempt(async () => {
    await api('logout', 'POST')
    window.location.assign('/login')
  })

  return (
    <section className="settings">
      <h2>Settings</h2>
      <p className="hint">Changes are saved on this device as you make them.</p>
      <label>Your name <input value={settings.name} maxLength={40} autoComplete="given-name" onChange={(event) => set({ name: event.target.value })} /></label>

      <fieldset>
        <legend>Color</legend>
        <div className="choices">
          {ACCENTS.map(({ name, color }) => (
            <button key={name} aria-pressed={settings.accentColor === color} onClick={() => set({ accentColor: color })}>
              <span className="swatch" style={{ background: color }} />{name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Timer length</legend>
        <div className="choices">
          {PRESETS.map(({ name, focus }) => (
            <button key={name} aria-pressed={settings.focusPreset === name} onClick={() => set({ focusPreset: name })}>{name}, {focus} min</button>
          ))}
          <button aria-pressed={custom} onClick={() => set({ focusPreset: 'Custom' })}>Custom</button>
        </div>
        {custom && (
          <div className="numbers">
            {([['Focus', 'customWork'], ['Short break', 'customShort'], ['Long break', 'customLong']] as const).map(([name, key]) => (
              <label key={key}>{name} <input type="number" min={1} max={120} value={settings[key] || ''} onChange={(event) => set({ [key]: Number(event.target.value) })} /></label>
            ))}
          </div>
        )}
      </fieldset>

      <label className="check"><input type="checkbox" checked={settings.soundEnabled} onChange={() => set({ soundEnabled: !settings.soundEnabled })} /> Play a sound when the timer ends</label>

      <div className="row">
        <button onClick={download}>Download my data</button>
        <button onClick={signOut}>Sign out</button>
      </div>
    </section>
  )
}
