import assert from 'node:assert/strict'
import test from 'node:test'
import { menuSounds } from '../../src/audio/menu.ts'

// Just enough of a page for the listeners: buttons that know their menu.
class Node {
  constructor(menu) {
    this.menu = menu
  }
  closest(query) {
    return query === 'button' ? (this instanceof Button ? this : null) : (this.menu ?? null)
  }
}
class Button extends Node {}
function page(t) {
  const names = ['document', 'window', 'Element', 'HTMLButtonElement']
  const before = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name))
  const target = () => {
    const heard = new Map()
    return {
      addEventListener: (type, f) => heard.set(type, [...(heard.get(type) ?? []), f]),
      removeEventListener: (type, f) =>
        heard.set(
          type,
          heard.get(type).filter((g) => g !== f)
        ),
      send: (type, event) => heard.get(type)?.forEach((f) => f({ type, isTrusted: true, ...event })),
    }
  }
  const made = [target(), target(), Node, Button]
  names.forEach((name, i) => Object.defineProperty(globalThis, name, { value: made[i], configurable: true }))
  t.after(() =>
    names.forEach((name, i) =>
      before[i] ? Object.defineProperty(globalThis, name, before[i]) : delete globalThis[name]
    )
  )
  const calls = []
  menuSounds({ menu: (kind) => calls.push(kind), wake: () => calls.push('wake') })
  return { document: made[0], window: made[1], calls }
}

test('Moving along a menu ticks. Opening one, closing one or using the city does not', (t) => {
  const { document, calls } = page(t)
  const main = {},
    garage = {}
  const [start, settings, car, form] = [new Button(main), new Button(main), new Button(garage), new Button(null)]
  const focus = (target, relatedTarget = null) => document.send('focusin', { target, relatedTarget })
  focus(start)
  focus(car, start)
  focus(form, start)
  focus(start, form)
  focus(new Node(main), start)
  assert.deepEqual(calls, [])
  focus(settings, start)
  assert.deepEqual(calls, ['focus'])
  document.send('click', { target: settings })
  document.send('click', { target: form })
  document.send('click', { target: new Node(main) })
  assert.deepEqual(calls, ['focus', 'confirm'])
})

test('The first real gesture wakes the sound, once', (t) => {
  const { window, calls } = page(t)
  window.send('keydown', { isTrusted: false })
  assert.deepEqual(calls, [])
  window.send('keydown')
  window.send('pointerdown')
  window.send('keydown')
  assert.deepEqual(calls, ['wake'])
})
