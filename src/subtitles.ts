import { inEnglish } from './audio/english.ts'
import { preferences } from './preferences.ts'

/** The English under a Romanian line, or nothing when it is switched off. */
export const subtitle = (line: string) => (preferences.english ? (inEnglish(line) ?? '') : '')

/** For pages written as HTML. Every subtitle is our own copy, without markup. */
export const printed = (line: string) => {
  const english = subtitle(line)
  return english && '<small class="english" lang="en">' + english + '</small>'
}

/** Write a Romanian line and its subtitle, touching the page only on a change. */
export function bilingual(node: Element, line: string, label = '') {
  const english = subtitle(line)
  if (node.textContent === label + line + english) return
  node.textContent = label + line
  if (!english) return
  const small = document.createElement('small')
  small.className = 'english'
  small.lang = 'en'
  small.textContent = english
  node.append(small)
}
