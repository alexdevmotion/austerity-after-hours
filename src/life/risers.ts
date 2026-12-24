import { printed } from '../subtitles.ts'
import type { Form } from './counters.ts'
import type { Life } from './life.ts'

// The code is both audible and printed. A neighbour signs for one floor at a
// time. A wrong knock only resets that neighbour's part of the call.
const floors = [
  {
    label: 'Etajul 1',
    text: 'Ăștia vor semnătură electronică. La noi, cine e de acord bate în țeavă. Hai, dă semnalul!',
    notes: [0, 1],
  },
  {
    label: 'Etajul 2',
    text: 'A semnat și nea Gică. El a scos caloriferul în martie. Tot i-a venit de plată în aprilie.',
    notes: [1, 1, 0],
  },
  {
    label: 'Etajul 3',
    text: 'Mai e unu’ deasupra. A zis că nu se bagă în politică. Zi-i că-i pentru baie.',
    notes: [0, 0, 1, 0],
  },
] as const

export class Risers {
  floor = 0
  note = 0

  reset() {
    this.floor = this.note = 0
  }

  private tap(life: Life, side: number, floor: number, note: number) {
    const g = life.g
    if (this.floor !== floor || this.note !== note) return
    if (g.state.stage !== 'petition' || life.panel !== 'pipes' || !g.onTask) return
    const code = floors[this.floor].notes
    g.cue(side ? 'pipeRight' : 'pipeLeft')
    if (side !== code[this.note]) {
      this.note = 0
      life.message = 'Ai chemat liftul. Mai încearcă o dată.'
    } else {
      this.note++
      life.message = ''
      if (this.note === code.length) {
        this.note = 0
        if (++this.floor === floors.length) {
          this.reset()
          life.close()
          g.advance()
          g.notice('Scara B   /   32 de semnături, 31 de locatari', 4.5)
          return
        }
        g.cue('pipeReply')
      }
    }
    life.form = this.form(life)
  }

  form(life: Life): Form {
    const { floor, note } = this
    const round = floors[floor]
    return {
      issuer: 'Scara B   /   Proces-verbal   /   ' + round.label,
      title: 'Semnătura electronică',
      speaker: 'Tanti Anica · Ap. 17',
      text: round.text,
      choices: [
        { title: 'Tur', detail: 'Left pipe', badge: '←', select: () => this.tap(life, 0, floor, note) },
        { title: 'Retur', detail: 'Right pipe', badge: '→', select: () => this.tap(life, 1, floor, note) },
      ],
    }
  }

  print() {
    return `<div class="petition">
      <div class="roll">${floors
        .map(
          ({ label }, i) =>
            `<span class="${i < this.floor ? 'signed' : i === this.floor ? 'asking' : ''}">${label} ${i < this.floor ? '✓' : ''}</span>`
        )
        .join('')}</div>
      <p class="consent" lang="ro">Canal 0 cere acordul tuturor celor filmați. Blocul semnează. Bazinul n-a fost întrebat.${printed('Canal 0 cere acordul tuturor celor filmați. Blocul semnează. Bazinul n-a fost întrebat.')}</p>
      <p>Repeat the knocks in order. Use the arrows or tap a pipe.</p>
      <div class="knocks" role="status" aria-label="Knock ${this.note + 1} of ${floors[this.floor].notes.length}">${floors[
        this.floor
      ].notes
        .map(
          (side, i) =>
            `<b class="${i < this.note ? 'played' : i === this.note ? 'next' : ''}">${side ? '→' : '←'}<small>${side ? 'Retur' : 'Tur'}</small></b>`
        )
        .join('')}</div></div>`
  }
}
