import { storage } from './storage.ts'

const key = 'after-hours:preferences:v1'
export const channels = ['master', 'music', 'voices', 'effects'] as const
export type Channel = (typeof channels)[number]

type Range = readonly [min: number, max: number]
export const brightnessRange: Range = [0.7, 1.5]
export const lookRange: Range = [0.3, 3]
const within = (value: unknown, [min, max]: Range, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback

function read(): Record<string, unknown> {
  try {
    const saved: unknown = JSON.parse(storage.getItem(key) ?? '{}')
    return saved && typeof saved === 'object' ? (saved as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}
const saved = read()
const mix = (saved.levels ?? {}) as Record<string, unknown>
// Graphics, look speed and sound had a key each before this page was saved whole.
const earlier = (name: string) => Number(storage.getItem(name) ?? NaN)
const quality = saved.quality ?? earlier('quality')
const silent = storage.getItem('muted') === 'true'

/** Everyone who lists Romanian among their browser languages starts
 * without English subtitles. The switch in Settings overrides that. */
const readsRomanian =
  typeof navigator !== 'undefined' && !!navigator.languages?.some((language) => /^(ro|mo)\b/i.test(language))

/** Choices from the Settings page that several parts of the game follow.
 * Change a field and call save(). */
export const preferences = {
  quality: quality === 0 || quality === 2 ? quality : 1,
  brightness: within(saved.brightness, brightnessRange, 1),
  english: typeof saved.english === 'boolean' ? saved.english : !readsRomanian,
  lookSpeed: within(saved.lookSpeed ?? earlier('sensitivity'), lookRange, 1),
  invertLook: saved.invertLook === true,
  levels: {
    master: within(mix.master, [0, 1], silent ? 0 : 1),
    music: within(mix.music, [0, 1], 1),
    voices: within(mix.voices, [0, 1], 1),
    effects: within(mix.effects, [0, 1], 1),
  } satisfies Record<Channel, number>,
  save() {
    storage.setItem(key, JSON.stringify(this))
  },
}

/** Vertical look for a mouse or stick, which some players expect to be reversed. */
export const tilt = () => (preferences.invertLook ? -1 : 1)
