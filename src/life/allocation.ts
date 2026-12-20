import { meterSerial, type WaterSupply } from '../story.ts'
import type { Life } from './life.ts'
import type { Form } from './counters.ts'

export type MinistryPage = 'bill' | 'register' | 'valves'

/** In each document the player is looking at the same meter. Closing the
 * document leaves the contact and the checkpoint available for another try. */
export function ministry(life: Life, page: MinistryPage): Form {
  const g = life.g
  const proceed = () => {
    if (life.panel !== page || !g.onTask) return
    life.close()
    g.cue('stamp')
    g.advance()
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
        detail: 'Warm water at home and at four river fountains. Each gives 60 s of sprint.',
        badge: '38 °C',
        select: route('city'),
      },
      {
        title: 'Numai la noi, pe scara B',
        detail: 'Double sprint boost at home. Three radio relays can reopen the city circuit.',
        badge: '60 °C',
        select: route('block'),
      },
    ],
  }
}

export function allocationPrint(life: Life) {
  if (life.panel === 'bill')
    return `<div class="consumption"><div><span>Apă caldă</span><strong>972 <small>m³</small></strong></div>
        <div><span>Persoane</span><strong>1</strong></div><div><span>Serie</span><strong>${meterSerial}</strong></div></div>
        <div class="bill-note">Sesizare nr. 16 &nbsp; / &nbsp; Apa e rece.<br>Răspuns &nbsp; / &nbsp; Actualizați aplicația.</div>`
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
  return ''
}
