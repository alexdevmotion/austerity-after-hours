import { storage } from '../storage.ts'
import { sights } from '../life/places.ts'

// Keep photographic prints out of the tiny, transactional wallet. One
// bounded thumbnail per landmark plus four personal frames replaces a roll.
const prefix = 'after-hours:print:v1:'
// Film 1 uses the original slots. Film 2 appends eight more assignments,
// keeping both the earlier album and its rotating personal frames intact.
export const slots = 20
export const rollSize = 12
export const onRoll = (position: number, travel: boolean) =>
  travel && position < 8 ? position + rollSize : position
export const onSheet = (slot: number) => (slot >= rollSize ? slot - rollSize : slot)
export const reelSlot = () => {
  const i = Number(storage.getItem(prefix + 'next'))
  return 8 + (Number.isInteger(i) && i >= 0 && i < 4 ? i : 0)
}
function valid(raw: string | null): raw is string {
  return !!raw && raw.length <= 98000 && /^data:image\/(webp|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(raw)
}
function readPrint(key: string) {
  const raw = storage.getItem(key)
  return valid(raw) ? raw : undefined
}
export function printAt(i: number) {
  return readPrint(prefix + i)
}
// A posted illustration is a separate print, like the one on the dash.
// Retaking a negative should not change something already in the post.
const postKey = prefix + 'ilustrata'
export function mailedPrint() {
  return readPrint(postKey)
}
export function mailPrint(frame: string) {
  if (valid(frame)) storage.setItem(postKey, frame)
}
export const familyKey = prefix + 'familie'
export function familyPrint() {
  return readPrint(familyKey)
}
export function keepFamilyPrint(data: string) {
  if (!valid(data)) return
  storage.setItem(familyKey, data)
  return storage.saved(familyKey)
}
export function filePrint(i: number, data: string) {
  if (!Number.isInteger(i) || i < 0 || i >= slots || !valid(data)) return false
  const key = prefix + i
  storage.setItem(key, data)
  if (i >= sights.length && i < rollSize) storage.setItem(prefix + 'next', String((i - 7) % 4))
  return storage.saved(key)
}
export function smallPrint(source: HTMLCanvasElement) {
  const page = document.createElement('canvas'),
    s = Math.min(1, 556 / source.width, 408 / source.height)
  page.width = Math.max(1, Math.round(source.width * s))
  page.height = Math.max(1, Math.round(source.height * s))
  const c = page.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(source, 0, 0, page.width, page.height)
  const frame = page.toDataURL('image/webp', 0.81)
  if (frame.startsWith('data:image/webp;') && frame.length < 98000) return frame
  return page.toDataURL('image/jpeg', 0.52)
}
export const revelionKey = prefix + 'revelion'
export function revelionPrint() {
  return readPrint(revelionKey)
}
export function keepRevelionPrint(data: string) {
  if (!valid(data)) return
  storage.setItem(revelionKey, data)
  return storage.saved(revelionKey)
}
