import type { Plan } from './activity.ts'
import { headlines, plain, type Press, type Switchboard } from './boards.ts'
import type { Tape } from './districts.ts'
import { printed } from '../subtitles.ts'
import './workbench.css'

const stills = import.meta.glob<string>('./stills/*.webp', { query: '?url', import: 'default', eager: true })
export const still = (n: number) => stills['./stills/' + n + '.webp']
const close = '<button class="leave" data-key="Escape"><kbd>Esc</kbd> Leave</button>'
const esc = (n: number) => String(n).padStart(2, '0')
function keybed() {
  return ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
    .map(
      (keys) =>
        '<div class="key-row">' +
        [...keys].map((k) => '<button data-key="Key' + k + '">' + k + '</button>').join('') +
        '</div>'
    )
    .join('')
}
function typesetter() {
  return `<div id="pressDesk" class="bench">
    <article>
      <span class="overline">Anexa 01 &nbsp; / &nbsp; Tipografia</span>
      <h2>Ediție<br>specială</h2>
      <p>The Ministry blacked out three words. Type each word before the censor catches up.</p>
      <div class="typed-hint">Type without accents</div><strong id="nextWord"></strong>
      <div class="ribbon"><i></i></div><div id="typo"></div>
      ${close}
    </article>
    <div class="machine" lang="ro">
      <div class="platen"></div>
      <div class="proof">
        <small>EDIȚIE CLANDESTINĂ &nbsp; ● &nbsp; 1 LEU &nbsp; ● &nbsp; BUCUREȘTI</small>
        <div class="masthead">SCÂNTEIUȚA</div>
        <div class="motto">ORGAN NEAUTORIZAT AL SCĂRII B</div>
        ${headlines.map((l, i) => '<div class="headline"><small>0' + (i + 1) + ' &nbsp; / &nbsp; ' + l.lie + '</small><p>' + l.text + '</p><div></div></div>').join('')}
      </div>
      <div class="roller"><i></i></div>
      <div class="keys">
        <div class="brand">CARPAȚI &nbsp; ▴ &nbsp; MODEL 98</div>
        ${keybed()}<i class="spacebar"></i>
      </div>
    </div>
  </div>`
}
function transformer() {
  const screw = '<i class="screw"></i>'
  return `<div id="powerDesk" class="bench">
    <article>
      <span class="overline">Anexa 02 &nbsp; / &nbsp; Electrica</span>
      <h2>Lumină<br>la bloc</h2>
      <p>Connect the feed on the left to all three bulbs. Current flows through matching contacts.</p>
      <div class="typed-hint">Click a dial to turn it</div>
      <div class="directions"><kbd>← ↑ ↓ →</kbd> Select &nbsp; <kbd>E</kbd> Rotate</div>
      <div id="gridProgress"></div>
      ${close}
    </article>
    <div class="enclosure">
      ${screw.repeat(4)}
      <div class="nameplate">⚡ &nbsp; ÎNTREPRINDEREA DE REȚELE ELECTRICE <b>NR. 07</b></div>
      <section>
        <div class="feed"><b>220 V</b><i></i></div>
        <div id="switches">${Array.from({ length: 12 }, (_, i) => '<button data-dial="' + i + '" aria-label="Rotate switch ' + (i + 1) + '"><svg viewBox="0 0 100 100"><path/><circle cx="50" cy="50" r="13"/></svg><i></i></button>').join('')}</div>
        <div id="bulbs">${['Lift', 'Bucătărie', 'TV'].map((t) => '<div><i></i><b>' + t + '</b></div>').join('')}</div>
      </section>
      <div class="safety">NU ATINGEȚI &nbsp; ★ &nbsp; PERICOL DE NORMALITATE</div>
    </div>
  </div>`
}
function television(t: Tape, radio: boolean) {
  return `<div class="film-playback">
    <div class="playback-title"><i>VHS</i> Arhiva subterană &nbsp; / &nbsp; 0${t.n} &nbsp; — &nbsp; ${t.label}</div>
    <div class="television">
      <div class="playhead"><span>▶ PLAY</span><span id="time-code">00:00:00</span></div>
      <img alt="" src="${still(t.n) ?? ''}">
      <div class="subtitles" lang="ro"><b>${t.voice}</b><p>${t.transcript}${printed(t.transcript)}</p></div>
      <div class="tracking-line"></div>
    </div>
    <div class="videokeys"><span>${radio ? 'Radio 89,9 unlocked &nbsp; / &nbsp; U on foot' : 'M then V &nbsp; / &nbsp; Replay tapes and follow leads'}</span><button data-key="KeyE"><kbd>E</kbd> Eject tape</button></div>
  </div>`
}

const line = (mask: number) =>
  ['M50 50V0', 'M50 50H100', 'M50 50V100', 'M50 50H0'].filter((_, i) => mask & (1 << i)).join('')
export class Workbench {
  private readonly node = document.getElementById('workbench')!
  private prev: Plan['panel'] = null
  private state = ''
  private clock = 0
  update(plan: Plan) {
    const p = plan.panel
    if (p !== this.prev) {
      this.prev = p
      this.node.hidden = !p
      this.state = ''
      this.node.parentElement!.classList.toggle('at-bench', !!p)
      this.clock = performance.now()
      this.node.innerHTML = !p
        ? ''
        : p.kind === 'cache'
          ? television(p.tape, plan.archive.radio)
          : p.kind === 'press'
            ? typesetter()
            : transformer()
    }
    if (!p) return
    if (p.kind === 'press') this.type(p.press)
    else if (p.kind === 'power') this.light(p.board)
    else {
      const sec = Math.floor((performance.now() - this.clock) / 1000)
      if (String(sec) === this.state) return
      this.state = String(sec)
      this.node.querySelector('#time-code')!.textContent = '00:' + esc(Math.floor(sec / 60)) + ':' + esc(sec % 60)
    }
  }
  private type(p: Press) {
    const word = plain(p.current.word),
      flash = p.flash > 0
    const status = [p.row, p.letters, p.strikes, flash].join()
    const bar = this.node.querySelector<HTMLElement>('.ribbon i')!
    bar.style.transform = 'scaleX(' + p.progress.toFixed(3) + ')'
    if (status === this.state) return
    this.state = status
    this.node.querySelector('#nextWord')!.textContent = word
    this.node.querySelector('#typo')!.textContent =
      (flash && p.warning) || (p.deadline ? 'Line 0' + (p.row + 1) + ' / 03' : 'Start typing when ready')
    this.node.querySelectorAll('.headline').forEach((el, i) => {
      const w = headlines[i].word
      const n = i < p.row ? w.length : i === p.row ? p.letters : 0
      el.classList.toggle('complete', i < p.row)
      el.classList.toggle('now', p.row === i)
      el.lastElementChild!.innerHTML = '<b>' + w.slice(0, n) + '</b><s>' + '▇'.repeat(w.length - n) + '</s>'
    })
    for (const k of this.node.querySelectorAll<HTMLElement>('.key-row button')) {
      k.classList.toggle('struck', flash && k.textContent === p.lastKey)
      k.classList.toggle('needed', k.textContent === word[p.letters])
    }
  }
  private light(b: Switchboard) {
    const state = [b.moves, b.selected].join()
    if (this.state === state) return
    this.state = state
    this.node.querySelector('#gridProgress')!.textContent =
      b.sockets.filter(Boolean).length + ' / 3 lit   ·   ' + b.moves + ' turns'
    this.node.querySelectorAll('#switches button').forEach((el, i) => {
      el.querySelector('path')!.setAttribute('d', line(b.mask[i]))
      el.classList.toggle('live', b.live.has(i))
      el.classList.toggle('focus', b.selected === i)
    })
    this.node.querySelectorAll('#bulbs>div').forEach((el, i) => el.classList.toggle('live', b.sockets[i]))
  }
}
