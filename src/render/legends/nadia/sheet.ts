import { fallCost, judges, written, type Protocol } from '../../../legends/nadia/marks.ts'
import type { Simulation } from '../../../simulation.ts'
import { preferences } from '../../../preferences.ts'

const minus = (marks: number) => (marks ? '<td>−' + written(marks) + '</td>' : '<td class="clean">–</td>')

/** What the desk made of a board that says 1.00. */
const confusion = `<div class="beamTen"><b aria-label="The board shows 1.00">1.00</b>
  <p>„A picat virgula?” „N-a picat nimic, tovarășe. Nici el.”</p></div>`
const translated = `<div class="beamTen"><b aria-label="The board shows 1.00">1.00</b>
  <p>„A picat virgula?” „N-a picat nimic, tovarășe. Nici el.”
  <small class="english" lang="en">“Did the decimal point fall off?” “Nothing fell off, comrade. Neither did he.”</small></p></div>`

function print(p: Protocol) {
  const rows = p.rows
    .map(
      (r) =>
        `<tr><td>${r.name}${r.faults.length ? ` <small>${r.faults.map((f) => f.text).join(', ')}</small>` : ''}</td><td>${written(r.earned)}</td>${r.judges.map(minus).join('')}</tr>`
    )
    .join('')
  const part = (label: string, value: string, fault = false) =>
    `<span${fault ? ' class="fault"' : ''}>${label}<b>${value}</b></span>`
  const landing = p.landingFaults.map((f) => `${f.text} −${written(f.marks)}`).join(', ')
  return `${p.total >= 10000 ? (preferences.english ? translated : confusion) : ''}<table class="beamSheet">
    <thead><tr><th>Element</th><th>Dificultate</th>${judges.map((j) => `<th>${j.name.replace(' ', '<br>')}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>Total</td><td>${written(p.difficulty)}</td>${p.execution.map((n) => `<td>${written(n)}</td>`).join('')}</tr></tfoot>
  </table>
  <div class="beamSum">${part('Dificultate', written(p.difficulty))}${part('Execuție, media', '+ ' + written(p.average))}${part('Aterizare', '+ ' + written(p.landing))}${
    p.falls ? part(p.falls > 1 ? 'Căderi × ' + p.falls : 'Cădere', '− ' + written(p.falls * fallCost), true) : ''
  }${part('Nota', '= ' + written(p.total))}</div>
  ${landing && `<p class="beamNote">Aterizare: ${landing}</p>`}`
}

/** Lays the protocol on the counter form as soon as that page is written. */
export function protocolPage() {
  return (g: Simulation) => {
    if (g.life.panel !== 'nadiaResult') return
    const result = g.life.legends.nadia.run?.result
    const details = document.getElementById('formDetails')!
    if (!result || details.querySelector('.beamSheet')) return
    details.insertAdjacentHTML('beforeend', print(result))
    details.scrollTop = 0
  }
}
