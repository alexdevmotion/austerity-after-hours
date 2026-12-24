import { cast } from '../cast.ts'
import { mailedPrint, printAt } from '../photo/album.ts'
import { illustration, greetings } from './desks.ts'
import { garageName } from '../fleet.ts'
import { printed } from '../subtitles.ts'
import type { Mountain } from './mountain.ts'
import { courses, gradeOf, km, rallyClock, type Rally } from './rally.ts'

/** Inkwork for the two leaves of the road book. The skyline is a cut-paper
 * view of the cabin, dam and cable run. The five dies fit the same grid as
 * the station entries in the household ledger. */
const dies = [
  ['POARTA A.C.R.', 'M-17 10H17V-1L9-12H-9L-17-1ZM-12-3H12M-11 3h4M7 3h4M-13 12v4M13 12v4'],
  ['VIDRARU', 'M-17-14Q-2-2 17-14L14 12Q0 21-14 12ZM-10-10L-7 12M-3-7L-2 15M4-7V15M11-10L8 13'],
  ['BÎLEA LAC', 'M-19 0-7-15 2-4 8-11 19 3M-12 5 0-4 12 5M-10 5V15H10V5M-2 15V8H2V15'],
  ['CASCADĂ', 'M-18-11 18-17M0-14V-7M-9-7H9L14 1V14H-14V1ZM-14 5H14M0-6V4'],
  ['CÎRȚIȘOARA', 'M-6 15V2H7V15ZM-10 1H11L1-16ZM0 7V11M-15 15H15M-17 11V-9M-21-3-17-10-13-3M-22 4-17-4-12 4'],
] as const

function seal(i: number, on: boolean) {
  const [name, d] = dies[i]
  return `<div class="passSeal${on ? ' paid' : ''}" style="--spin:${[-8, 6, -5, 4, -3][i]}deg" aria-label="${name} · ${on ? 'stamped' : 'missing'}">
    <svg viewBox="-35 -35 70 70" fill="none" stroke="currentColor">
      <circle r="32" stroke-width="2.4"/><circle r="28.4" stroke-width=".92"/>
      <path d="${d}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M-19-19H19M-19 19H19" stroke-width="1.25"/>
      <text y="26" text-anchor="middle" fill="currentColor" stroke="none">${on ? 'R.S.R.' : '0' + (i + 1)}</text>
    </svg>
    <b>${name}</b>
  </div>`
}
function pine(x: number, y: number, n: number) {
  return `<path transform="translate(${x} ${y}) scale(${n})" d="M0-63-8-44H-5L-13-31-8-32-18-15-11-18-21-1-2-5-3 3H3L2-5 21-1 11-18 18-15 8-32 13-31 5-44 8-44Z"/>`
}
const panorama = `<svg class="travelCut" viewBox="0 0 516 174" role="img" aria-label="Cable car above the Făgăraș mountains">
  <path fill="#efd6a4" d="M0 0H516V174H0Z"/>
  <circle cx="382" cy="61" r="44" fill="#bc5030"/>
  <path fill="#f3e5b7" d="M0 22H90L83 26H31L60 28H0ZM247 20H325L317 24H240ZM470 35H516V39H445ZM320 58H407L395 61H311Z"/>
  <path fill="#73918b" d="M0 113 69 57 100 76 161 21 198 65 219 50 259 87 285 69 351 98 390 71 409 87 477 43 516 69V174H0Z"/>
  <path fill="#faecbf" d="M104 74 161 21 198 65 158 40 170 62 148 45 132 72 133 58ZM197 66 219 50 250 80 218 62 222 73ZM431 73 477 43 516 69 479 55 484 67 463 58Z"/>
  <path fill="#345957" d="M0 48 52 66 94 98 175 114 223 87 260 107 327 111 374 114 466 70 516 78V174H0Z"/>
  <path fill="#a5b297" d="M0 147Q186 109 378 146L355 174H0Z"/>
  <path fill="#326368" d="M93 151Q172 121 324 146L280 174H69Z"/>
  <path fill="#efdbb1" d="M163 145H278L198 149H137ZM119 158H243L142 161H108ZM265 153H324L285 155H257Z"/>
  <g stroke="#173c39" stroke-width="2" fill="none">
    <path d="M-10 4Q266 90 531 9M-10 10Q263 97 531 15"/>
    <path d="M292 50 304 142M292 50 280 142M285 51H301M276 50H312M278 53V49M310 49V53M288 78 298 97H285L300 118H284L304 141M295 69 288 88 298 107 282 130"/>
    <path stroke-width="4" d="M97 31 130 37M115 35 112 56 105 63"/>
  </g>
  <g transform="translate(103 88) rotate(4)">
    <path stroke="#163634" stroke-width="2.4" fill="#ae362e" d="M-32-20-24-25H20L31-20V20L21 23H-24L-32 19Z"/>
    <path fill="#f2dfa9" d="M-30-14H29V6H-30ZM-30 9H29V11H-30Z"/>
    <path fill="#193539" d="M-29-12H-19V4H-29ZM-17-12H-3V4H-17ZM0-12H15V4H0ZM18-12H28V4H18Z"/>
    <path fill="#7e2924" d="M16-21 30-19V18L17 20V12H29V6H17V-14H29V-16H16Z"/>
  </g>
  <g fill="#eac589"><path d="M336 119 380 91 432 106V147H337Z"/></g>
  <path fill="#153b38" d="M315 122 364 86H420L452 119H405L364 96 337 119V146H331V122Z"/>
  <path fill="#6c3730" d="M403 119H442V146H403Z"/>
  <path fill="#163a37" d="M352 116H361V125H352ZM369 116H378V125H369ZM386 116H394V125H386ZM356 131H369V148H356Z"/>
  <path fill="#f6db94" d="M409 124H415V132H409ZM421 124H427V132H421ZM433 124H439V132H433Z"/>
  <g fill="#183c38">
    ${[
      [-3, 152, 1.9],
      [35, 163, 1.55],
      [58, 156, 0.95],
      [91, 168, 0.64],
      [127, 174, 0.77],
      [154, 180, 0.46],
      [307, 163, 0.86],
      [328, 163, 0.65],
      [434, 152, 0.48],
      [455, 163, 1.2],
      [480, 159, 1.92],
      [506, 165, 1.6],
      [536, 164, 1.7],
    ]
      .map(([x, y, n]) => pine(x, y, n))
      .join('')}
    <path d="M0 143Q100 154 216 174H0ZM213 174Q356 125 516 141V174Z"/>
  </g>
  <path fill="#d2af77" d="M279 174 353 151 385 149 337 162 382 174H357L321 166 294 174Z"/>
</svg>`

export function carnet(m: Mountain) {
  const b = m.b
  const lines = courses
    .map((course, i) => {
      const best = b.rallyRecords[i].at(-1)
      return `<div class="cardStage"><span>${i + 1} &nbsp; ${course.name}</span><b>${best ? gradeOf(best, i) : km(course.end - course.start)}</b><time>${best ? rallyClock(best) : '– : – – . – –'}</time></div>`
    })
    .join('')
  return `<aside class="cardLeaf" aria-label="Travel stamps and best times">
    <div class="fineRule">Oficiul de Turism <b>Seria F &nbsp; 2310</b></div>
    <strong>Făgăraș <i>’89</i></strong>
    ${panorama}
    <div class="fineRule">Puncte de control <b>${m.stampCount} / 5</b></div>
    <div class="passSeals">${dies.map((_, i) => seal(i, !!(b.trailBook & (1 << i)))).join('')}</div>
    <div class="fineRule">Raliul A.C.R. <b>Cel mai bun timp</b></div>
    ${lines}
    <div class="tornEdge">Telecabină <b>${b.crossings} ×</b> &nbsp; · &nbsp; Vidraru <b>${b.samplers} ×</b> &nbsp; · &nbsp; Curier <b>${b.dispatches} ×</b></div>
  </aside>`
}

/** Time card is read from the same crossing tape as the award. Show
 * groups of three splits in rows so even the long stage fits on paper. */
export function finishCard(r: Rally) {
  const groups = r.tape.length <= 4 ? 1 : r.tape.length <= 12 ? 2 : 3
  const subrows = Math.ceil(r.tape.length / groups)
  const panels = Array.from({ length: groups }, (_, i) => {
    const rows = r.tape
      .slice(subrows * i, subrows * (i + 1))
      .map((time, j) => {
        const index = i * subrows + j
        const old = r.best[index]
        const delta = old ? time - old : 0
        return `<div class="passSplit"><i>${String(index + 1).padStart(2, '0')}</i><time>${rallyClock(time)}</time><span class="${delta > 0 ? 'late' : 'early'}">${!old ? '—' : (delta > 0 ? '+' : delta < 0 ? '−' : '') + Math.abs(delta / 100).toFixed(2)}</span></div>`
      })
      .join('')
    return '<div>' + rows + '</div>'
  }).join('')
  return `<aside class="cardLeaf timesLeaf">
     <div class="fineRule">Fișă de parcurs <b>A.C.R. · ${String(r.id + 1).padStart(2, '0')}</b></div>
     <div class="passBibs"><span>Raliul<br>Făgărașului</span><strong>’89</strong></div>
     <div class="fineRule">${garageName(r.car)} <b>${km(r.end - r.start)}</b></div>
     <div class="timeHead">Control &nbsp; / &nbsp; Elapsed &nbsp; / &nbsp; Δ best</div>
     <div class="splitPaper" style="--groups:${groups}">${panels}</div>
     <div class="tornEdge">Penalizări &nbsp; +${r.penalty} s</div>
     <div class="classed"><b>${gradeOf(r.total, r.id)}</b><time>${rallyClock(r.total)}</time></div>
  </aside>`
}

export function liftStub(m: Mountain, ascending: boolean) {
  return `<div class="romCable">
    <div class="passSeal paid"><svg viewBox="-30 -30 60 60" fill="none" stroke="currentColor" stroke-width="2"><circle r="28" stroke-width="1.2"/><path d="${dies[3][1]}"/></svg></div>
    <div><small>Telecabina &nbsp; · &nbsp; Bîlea</small><b>${ascending ? 'Cascadă → Lac' : 'Lac → Cascadă'}</b><span>NR. ${String(12401 + m.b.crossings).padStart(6, '0')}</span></div>
    <strong>${m.freeRide ? 'S.M.' : '5 LEI'}</strong>
  </div>`
}

function face(photo?: string) {
  const front = photo ? '<img src="' + photo + '" alt="Ilie’s own photograph">' : panorama
  return '<div>' + front + '<b>Salutări din Făgăraș</b></div>'
}
export function cardFront(m: Mountain) {
  if (m.b.letter || !m.b.travelPrints) return ''
  const frame = illustration(m)
  return '<section class="alpineLetter">' + face(frame ? printAt(frame) : undefined) + '</section>'
}
export function cardHome(m: Mountain, reply: boolean) {
  const card = greetings[m.b.letter - 1]
  if (!card) return ''
  return `<section class="alpineLetter">
    ${face(m.b.illustrated ? mailedPrint() : undefined)}
    <div class="stampedCard">
      <p>Tanti Anica,<br>${card[1]}${printed(card[1]) || '<br>'}<i>Cu drag, Ilie</i></p>
      <div>
        <div class="meterPost"><span>CÎRȚIȘOARA<br>14.VII.89</span><strong>R.S.R.<br>1</strong></div>
        <b>${cast.anica}</b>
        <b>Bl. 32, sc. B</b>
        <b>et. 4, ap. 17</b>
        <b>București</b>
      </div>
    </div>
    ${reply ? '<div class="letterAnswer">Ilie dragă, ' + card[2] + (printed(card[2]) || '<br>') + '<i>Cu bine, Anica</i></div>' : ''}
  </section>`
}
