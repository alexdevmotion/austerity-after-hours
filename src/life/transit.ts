import { distance } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { homeStop } from './life.ts'
import { countersOnMap, isOuting, routes, stations, stops } from './places.ts'
import { unireaHints } from './unirea.ts'
import { metroStops } from '../metro-stops.ts'
import { carried, objectStation } from '../metro/lost.ts'

export const destinations = [...stops, homeStop]
export function timetable(g: Simulation, metro = false) {
  const warning = g.life.travelWarning
  const swap =
    '<button id="swapRide" data-map="train"><kbd>T</kbd> ' + (metro ? 'I.T.B.' : 'Metrou M2') + ' ↔</button>'
  if (metro) {
    const selected = g.life.trackedMetro
    const picked =
      selected ??
      metroStops.reduce((a, b) => (distance(g.player, a.landing) < distance(g.player, b.landing) ? a : b))
    const item = carried(g.pocket)
    const rows = `<div class="book-count caps">Magistrala II  /  1 leu ${swap}</div>
      <div id="metroStops">${metroStops
        .map(
          (s, i) => `<button data-map="stop-metro-${s.key}" aria-pressed="${s === selected}">
        <kbd>${i + 1}</kbd><span>${s.name}<small>${['Magazinul Unirea', 'Hotel Intercontinental', 'Ateneul Român', 'Piața Victoriei'][i]}</small></span>
        <b>${Math.round(distance(s.landing, g.player))} m</b></button>`
        )
        .join('')}</div>
      <button id="busRide" data-map="metro-walk"><kbd>E</kbd><b>GPS to entrance</b><span>${picked.name}</span></button>`
    const info = `<b>Metroul București &nbsp; / &nbsp; ${g.pocket.lei} lei</b>
      <p>${warning || 'Press E at the blue M to go underground. One coin covers the whole ride.'}</p>
      <p class="scrap">${item ? item.short + ' → ' + objectStation(g.pocket) : 'Check the benches and return lost property to the booth.'}</p>`
    return { rows, info, picked }
  }
  const fares = g.pocket.lei ? '1 leu' : 'Courtesy ticket'
  const selected = g.life.connection
  const stop = selected ?? destinations[0]
  const destination = countersOnMap.find((p) => stations[p.id] === g.waypoint)
  const target = destination ?? stop
  const storyStop = !g.pin && g.state.stage === 'petition' && stop.key === 'line'
  const returnTrip = !g.pin && g.state.stage === 'tower' && stop.key === 'afi'
  const help = storyStop
    ? 'Take the bus to Alimentara. Follow the gold marker through Scara B to apartment 17.'
    : returnTrip
      ? 'Get off at AFI and follow the gold marker north to the TV tower.'
      : destination
        ? 'GPS · ' + destination.name + '. The bus takes you to ' + stop.name + '.'
        : isOuting(stop.key)
          ? routes[stop.key].hint
          : stop.key === 'see-unirea'
            ? unireaHints
            : stop.key === 'see-concert'
              ? 'Collect the postcard and play țambal with the I.T.B. orchestra.'
              : stop.key === 'afi'
                ? 'Return to the story’s opening street.'
                : 'E for a postcard at the stop. Take a photo with P, R, then Space.'
  const rows = `<div class="book-count caps">I.T.B.  /  ${g.pocket.lei} lei ${swap}</div>
    <div id="busStops">${destinations
      .map(
        (s, i) => `<button data-map="stop-${s.key}" aria-pressed="${s === selected}">
      <b>${String(i + 1).padStart(2, '0')}</b><span>${s.name}<small>${storyStop && s === stop ? 'Scara B · Ap. 17' : s.label === s.name ? 'Carte poștală' : s.label}</small></span></button>`
      )
      .join('')}</div>
    <button id="busRide" data-map="ride" ${g.life.cannotTravel ? 'disabled' : ''}>
      <kbd>E</kbd><b>${warning ? 'Leave queue & ride' : 'Take the bus'}</b><span>${selected?.name ?? 'Alimentara'} &nbsp; / &nbsp; ${fares}</span>
    </button>`
  const info = `<b>${target.name} &nbsp; / &nbsp; ${Math.round(distance(g.player, target))} m</b>
    <p>${g.life.cannotTravel || warning || help}</p><p class="scrap">${destination ? 'Your pin stays on the map after the bus ride.' : 'Pick a stop or a map symbol. Your car stays parked.'}</p>`
  return { rows, info }
}
