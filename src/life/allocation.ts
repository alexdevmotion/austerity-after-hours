import { overleaf } from '../paperwork.ts'
import { jobs, tapes } from '../plan/districts.ts'
import { preferences } from '../preferences.ts'
import { meterSerial, type WaterSupply } from '../story.ts'
import { distance, kiosks } from '../world.ts'
import type { Life } from './life.ts'
import type { Choice, Form } from './counters.ts'

export type MinistryPage = 'bill' | 'register' | 'valves' | 'aviz'

/** What is still open in the city once the water runs. Each lead sets the
 * GPS, so nobody has to go looking for something to do. */
function leads(life: Life): Choice[] {
  const g = life.g,
    { done } = g.plan.archive
  const follow = (title: string, detail: string, badge: string, go: () => void): Choice => ({
    title,
    detail,
    badge,
    select: () => {
      life.close()
      go()
      g.cue('ping')
    },
  })
  const list: Choice[] = []
  const relays = kiosks.filter((_, i) => !g.state.hacked.includes(i))
  if (g.state.supply === 'block' && g.state.hacked.length < 3)
    list.push(
      follow(
        'Dă și la vecini',
        'Pirate three radio relays, then share the hot water from home.',
        g.state.hacked.length + ' / 3',
        () => {
          g.plan.track(null)
          g.waypoint = relays.reduce((a, b) => (distance(a, g.player) <= distance(b, g.player) ? a : b))
        }
      )
    )
  list.push(
    follow('Du-te acasă', 'Take a hot bath. Dad’s savings book is by the phone.', 'Ap. 16', () =>
      life.trackStation('landing')
    )
  )
  const job = jobs.find((id) => !done.has(id))
  if (job)
    list.push(
      follow(
        'Planul cincinal',
        'Five street jobs, five stolen pages. They pay 55 to 175 lei.',
        jobs.filter((id) => done.has(id)).length + ' / 5',
        () => g.plan.track(job)
      )
    )
  const tape = tapes.find((t) => !done.has(t.id))
  if (tape)
    list.push(
      follow(
        'Casete sub tejghea',
        'Eight hidden VHS tapes tune in Radio 89,9.',
        tapes.filter((t) => done.has(t.id)).length + ' / 8',
        () => g.plan.track(tape)
      )
    )
  return list.slice(0, 3)
}

/** In each document the player is looking at the same meter. Closing the
 * document leaves the contact and the checkpoint available for another try. */
export function ministry(life: Life, page: MinistryPage): Form {
  const g = life.g
  const proceed = () => {
    if (life.panel !== page || !g.onTask) return
    life.close()
    g.cue('stamp')
    g.advance()
    if (page === 'register') g.hand(overleaf, 12)
  }
  if (page === 'aviz') {
    const shared = g.state.supply !== 'block'
    return {
      issuer: 'Blocul 32  /  Scara B  /  Avizier',
      title: 'Aviz',
      text: shared
        ? 'S-a dat apă la toată lumea. Rugăm locatarii să nu facă baie toți deodată.'
        : 'Apă caldă numai la scara B. Musafirii cu prosop așteaptă la scara A.',
      choices: [
        ...leads(life),
        { title: 'Ieși la plimbare', detail: 'M opens the map with everything else.', select: () => life.close() },
      ],
    }
  }
  if (page === 'bill')
    return {
      issuer: 'Blocul 32  /  Scara B  /  20 XII 2039',
      title: 'Lista de întreținere',
      speaker: 'Mara · administrator de bloc',
      text: 'Am făcut contestație în aplicație. Mi-au trimis o poză cu robinetul deschis. Al lor.',
      stamp: 'Consum normal',
      choices: [
        {
          title: 'Ia lista de la avizier',
          detail: 'Find the matching water meter under the Ministry stairs.',
          badge: 'Ap. 16',
          select: proceed,
        },
      ],
    }
  if (page === 'register') {
    const reject = (message: string) => () => {
      life.message = message
      g.cue('fail')
    }
    return {
      issuer: 'M.N.D.  /  Registru de consum  /  Ex. 2',
      title: 'Cine a făcut baie?',
      speaker: 'Alex · contabil',
      text: 'Vezi unde apare seria de pe apometru. Prima coloană e cine consumă. Cine plătește scrie pe verso.',
      choices: [
        {
          title: 'Cantina Ministerului',
          detail: 'Kitchen · 12 m³',
          badge: 'Seria 2463',
          select: reject('Aici au spălat vasele. Mai uită-te la ultimele două cifre.'),
        },
        {
          title: 'Bazinul de protocol',
          detail: 'Primăverii · 972 m³',
          badge: 'Seria ' + meterSerial,
          select: proceed,
        },
        {
          title: 'Spălătoria Miliției',
          detail: 'Laundry · 31 m³',
          badge: 'Seria 2346',
          select: reject('Aici se spală uniformele. Verifică seria, nu culoarea.'),
        },
      ],
    }
  }
  const route = (supply: WaterSupply) => () => {
    if (g.state.stage !== 'desk' || !g.state.upstairs || life.panel !== page || !g.onTask) return
    g.state.supply = supply
    proceed()
  }
  return {
    issuer: 'Dispecerat central  /  Sector 6  /  Etaj 01',
    title: 'Cine prinde apă?',
    speaker: 'e-Căldură · repartizare manuală',
    text: 'Apa din bazin ajunge pentru un bloc întreg. Sau, dacă nu țineți morțiș să vă opăriți, pentru tot Bucureștiul.',
    choices: [
      {
        title: 'Selectează tot Bucureștiul',
        detail: 'Lukewarm, but for everyone. Warm up at home or at four river fountains for 60 s of sprint.',
        badge: '38 °C',
        select: route('city'),
      },
      {
        title: 'Numai la noi, pe scara B',
        detail: 'Hot at home, cold for everyone else. 120 s of sprint. Three radio relays can share it later.',
        badge: '60 °C',
        select: route('block'),
      },
    ],
  }
}

export function allocationPrint(life: Life) {
  const { clock, arrests, supply } = life.g.state
  if (life.panel === 'bill')
    return `<div class="consumption"><div><span>Apă caldă</span><strong>972 <small>m³</small></strong></div>
        <div><span>Persoane</span><strong>1</strong></div><div><span>Serie</span><strong>${meterSerial}</strong></div></div>
        <div class="bill-note">Sesizare nr. 16 &nbsp; / &nbsp; Apa e rece.<br>Răspuns &nbsp; / &nbsp; Actualizați aplicația.<br>Penalități &nbsp; / &nbsp; De la naștere. Aprobat: Indescifrabil.${english('Complaint: the water is cold. Reply: please update the app. Late fees: from birth. Approved: Illegible.')}</div>
        <div class="pencil-note">Ne trebuie apometrul, nu poza lui. Seria e și în registrul lor. <i>Mara</i>${english('We need the meter, not a photo of it. The number is in their register too.')}</div>`
  if (life.panel === 'register')
    return `<div class="counterfoil"><b>Apometru &nbsp; / &nbsp; Scara B</b><span>Seria ${meterSerial}</span></div>`
  if (life.panel === 'valves')
    return `<div class="valve-diagram" aria-hidden="true">
      <svg viewBox="0 0 360 56" fill="none" stroke="currentColor">
        <path d="M5 28H350 M142 28V5H320V28 M142 28V51H320V28" stroke-width="4"/>
        <g fill="#203d3d" stroke-width="2.5"><circle cx="92" cy="28" r="20"/><circle cx="230" cy="5" r="4"/><circle cx="230" cy="51" r="4"/></g>
        <path d="M77 28H107M92 13V43M81 17L103 39M81 39L103 17" stroke-width="4"/>
        <path d="M335 17L350 28L335 39" stroke-width="4"/>
      </svg><div><span>Bazin &nbsp; / &nbsp; închis</span><b>Deschide circuitul</b></div></div>`
  if (life.panel === 'aviz')
    return `<div class="consumption"><div><span>Apă caldă</span><strong>${supply === 'block' ? 60 : 38} <small>°C</small></strong></div>
        ${clock > 0 ? `<div><span>Rezolvat în</span><strong>${Math.max(1, Math.round(clock / 60))} <small>min</small></strong></div>` : ''}
        <div><span>Amenzi</span><strong>${arrests}</strong></div></div>
        <div class="signature"><span>Aprobat: I. Bolojănescu, ap. 16</span><b>${supply === 'block' ? 'Indescifrabil' : 'Citeț'}</b>${english(supply === 'block' ? 'Signed: illegible' : 'Signed: legibly')}</div>`
  return ''
}
const english = (line: string) =>
  preferences.english ? '<small class="english" lang="en">' + line + '</small>' : ''
