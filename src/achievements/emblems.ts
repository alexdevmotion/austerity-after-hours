import { groupSize, ids, type Medal } from './profile.ts'

// Each die is drawn on a 64-unit face. Solid details use the enamel colour
// to cut through the raised linework, even at the small in-game size.
const waves = `<path d="M7 43q6 5 12 0t12 0 12 0 12 0M14 51q6 5 12 0t12 0 12 0" stroke="var(--glaze)" stroke-width="3.1"/>`
const dies: Record<Medal, string> = {
  pila: `<rect x="5" y="22" width="32" height="20" rx="10" stroke="var(--foil)" stroke-width="6"/><path d="M37 26a10 10 0 0 1 0 12h12a10 10 0 0 0 0-20H37a10 10 0 0 0-8 4" stroke-width="6" transform="translate(0 4)"/>`,
  tenEggs: `<path d="M8 38c0-9 4-16 9-16s9 7 9 16-4 11-9 11-9-2-9-11Zm30 0c0-9 4-16 9-16s9 7 9 16-4 11-9 11-9-2-9-11Z" fill="var(--band)"/><path d="M21 34c0-13 5-22 11-22s11 9 11 22-5 15-11 15-11-2-11-15Z" fill="var(--foil)" stroke="var(--enamel)"/><path d="M4 55h56"/>`,
  revelion: `<path d="m12 12 16 5-5 14q-3 6-9 4t-4-8Zm40 0-16 5 5 14q3 6 9 4t4-8Z" fill="var(--band)"/><path d="m15 35-5 16m-6-2 12 5m33-19 5 16m6-2-12 5"/><path d="M32 4v6m-8-4 3 5m13-5-3 5" stroke="var(--foil)"/>`,
  eleven: `<circle cx="32" cy="32" r="29" stroke="var(--foil)" stroke-width="3"/><g fill="var(--foil)" stroke="none"><circle cx="32.0" cy="12.0" r="3.6"/><circle cx="42.8" cy="15.2" r="3.6"/><circle cx="50.2" cy="23.7" r="3.6"/><circle cx="51.8" cy="34.8" r="3.6"/><circle cx="47.1" cy="45.1" r="3.6"/><circle cx="37.6" cy="51.2" r="3.6"/><circle cx="26.4" cy="51.2" r="3.6"/><circle cx="16.9" cy="45.1" r="3.6"/><circle cx="12.2" cy="34.8" r="3.6"/><circle cx="13.8" cy="23.7" r="3.6"/><circle cx="21.2" cy="15.2" r="3.6"/></g><path d="M32 23v13m-5 5h10l-2-6h-6Z" stroke-width="3"/>`,
  freeKick: `<path d="M5 54V24h54v30M5 34h54M5 44h54M18 24v30M32 24v30M46 24v30" stroke-width="2"/><circle cx="32" cy="23" r="15" fill="var(--foil)" stroke="var(--enamel)" stroke-width="2.4"/><path d="m32 15 7 5-3 8h-8l-3-8Z" fill="var(--enamel)" stroke="none"/><path d="M32 15V8m7 12 7-3m-10 11 4 6m-12-6-4 6m1-14-7-3" stroke="var(--enamel)" stroke-width="2"/>`,
  longLob: `<path d="M40 54V34h20v20M40 44h20M50 34v20" stroke-width="2.4"/><path d="M6 52Q24-14 49 38" stroke="var(--glaze)" stroke-width="3" stroke-dasharray="6 4"/><circle cx="26" cy="12" r="7" fill="var(--foil)" stroke="var(--enamel)"/><path d="M3 56h58"/>`,
  perfectTen: `<path d="M6 48h52M14 48v10m36-10v10" stroke-width="5"/><path d="M32 45V29m0 0L15 18m17 11 17-11M32 45l-13-8" stroke="var(--foil)" stroke-width="4.6"/><circle cx="32" cy="19" r="5.5" fill="var(--foil)"/><path d="m45 5 1 3 3 .2-2.4 2 .8 3L45 11.500l-2.400 1.700.8-3-2.400-2 3-.2Z" fill="var(--band)" stroke="none"/>`,
  nightPorter: `<path d="M8 56V30l6-7 6 7v6h6V20l6-9 6 9v16h6v-6l6-7 6 7v26Z" fill="var(--band)" stroke-linejoin="round"/><path d="M28 56V46q4-6 8 0v10M14 35v5m36-5v5M32 24v5" stroke="var(--glaze)"/><path d="M3 12q6-5 9 0 2-3 3 0 3-5 9 0-5 0-6 4-4-2-9 0-1-4-6-4Z" fill="currentColor" stroke="none"/>`,
  stowaway: `<path d="M4 38h11l4-8h20l3 8h18l-7 14H13Z" fill="var(--band)" stroke-linejoin="round"/><path d="M22 30V17h12v13M28 17V8m16 30V11l12 20M44 14 34 24" stroke-width="2.6"/><path d="M16 45h2m7 0h2m7 0h2m7 0h2" stroke="var(--foil)" stroke-width="4.4"/>${waves}`,
  morningBell: `<path d="M10 47a22 22 0 0 1 44 0M32 17v-7M17 23l-5-5m35 5 5-5M8 36l-6-2m54 2 6-2" stroke="var(--glaze)" stroke-width="2.8"/><path d="M32 20q-10 0-11 15-.5 8-5 12h32q-4.5-4-5-12-1-15-11-15Z" fill="var(--foil)" stroke-linejoin="round"/><path d="M29 47a3.5 3.5 0 0 0 6 0" fill="currentColor"/><path d="M4 56h56"/>`,
  bowDive: `<path d="M3 13h23l-7 14 4 30" stroke-width="4.4" fill="var(--band)" stroke-linejoin="round"/><path d="M8 19h9M9 26h6" stroke="var(--foil)"/><path d="M27 10q18-6 20 15" stroke="var(--glaze)" stroke-width="2.4" stroke-dasharray="4 5"/><circle cx="46" cy="43" r="4.3" fill="var(--foil)"/><path d="m45 37-3-8 7-8M44 30l-6-4" stroke-width="5"/><path d="M33 57q7-5 12-2 7-4 14 2"/>`,
  wreckAlbum: `<path d="M9 9h46v46H9Z" fill="var(--foil)"/><path d="M14 14h36v28H14Z" fill="var(--glaze)" stroke="var(--enamel)" stroke-width="2"/><circle cx="41" cy="21" r="4" fill="var(--band)" stroke="none"/><path d="M15 36h34" stroke="var(--enamel)" stroke-width="2.4"/><path d="m18 36-2-5h8v-5h7v5h15l-4 5Z" fill="var(--enamel)" stroke="none"/><path d="M27 26v-6" stroke="var(--enamel)" stroke-width="2"/><path d="M19 48h17" stroke="var(--enamel)" stroke-width="2.4"/>`,
  cable: `<path d="M5 19 59 5M33 12v8m-7 0h14m-25 7 6-7h23l6 7 3 19-4 7H16l-4-7zM14 44h36M29 22v20M39 22v20"/><path d="m20 33 4-6m17 9 5-7" stroke="var(--glaze)"/>`,
  circuitBoard: `<path d="M11 35Q32 24 53 35L46 50Q32 42 18 50ZM25 31L23 45M39 31L41 45M28 52v6M36 52v6"/><path d="M34 4 22 17h9l-3 10 14-14h-9l4-9Z" fill="var(--foil)" stroke-width="1"/>`,
  saved: `<path d="M12 47 28 14l6 12 6-17 16 38Z"/><circle cx="31" cy="40" r="15" fill="var(--band)"/><path d="M31 32v16M23 40h16" stroke-width="6" stroke-linecap="square"/>`,
  mountainBook: `<path d="M8 16q12-6 24 1 11-7 24-1v35q-12-5-24 0-13-5-24 0zM32 17v34M15 22l10 1m-10 6 8 1"/><circle cx="44" cy="33" r="8" stroke="var(--glaze)"/><path d="m17 38 6 4 7-8"/>`,
  cheese: `<path d="M31 25v29L7 43V26q4-8 12-10ZM7 26l24 7 24-17-24 10m0 28 24-14V16Q35 7 19 16" stroke-linejoin="round"/><circle cx="43" cy="37" r="3" fill="currentColor"/><circle cx="19" cy="38" r="2"/>`,
  stageDriver: `<path d="M12 51 24 8M23 11l30 9-5 18-30-9zM22 20l28 8M33 15l-5 17M42 17l-5 18"/><path d="m27 16 19 15M25 25l23-1" stroke-width="5" stroke-dasharray="3 8"/>`,
  passDriver: `<path d="m9 30 14-18 10 12 9-14 14 20M6 38l12-2c17-7 32-8 32-3 0 7-30 6-32 13-1 6 18 2 26 10" stroke-width="4"/><path d="m18 19 6 2 4-3m9-1 4 3 6-4" stroke="var(--foil)"/>`,
  raceGold: `<path d="M19 11h26l-2 17c0 12-9 13-11 13s-10-1-11-13zM20 17H9q1 14 13 14m22-14h11q-1 14-13 14M32 42v9m-12 3h24"/><path d="m32 17 2 5h6l-5 4 2 5-5-4-5 4 2-5-5-4h6Z" fill="var(--foil)" stroke-width="1"/>`,
  swimTime: `<g stroke="var(--foil)">
    <path d="M9 35l14-10-10-7 14-9 12 6" stroke-width="6.2"/>
    <path d="M10 36l13-10q4-3 10 0l11 9 10 1M13 18l14-9" stroke-width="8"/>
    <path d="M11 17l16-10 10 6" stroke="currentColor" stroke-width="2.1"/>
    <g transform="rotate(-16 45 25)">
      <circle cx="45" cy="25" r="8" fill="var(--foil)" stroke="var(--enamel)" stroke-width="2"/>
      <path d="M37 24a8 8 0 0 1 16 0Z" fill="var(--band)" stroke="currentColor" stroke-width="1.7"/>
      <path d="M41 25h11" stroke="var(--enamel)" stroke-width="2.7"/>
    </g>
  </g><path d="M4 27l5 2m46 4 4-2" stroke="var(--glaze)" stroke-width="2.4"/>${waves}`,
  lakeTime: `<path d="M32 17V4l11 4-11 5" fill="var(--band)" stroke="currentColor" stroke-width="1.7"/>
    <path d="M5 31h9m-6 5h8m34-5h9m-12 5h8M23 51h18m-14 5h10" stroke="var(--glaze)" stroke-width="2.4"/>
    ${[1, -1]
      .map(
        (s) => `<g transform="translate(32 30) scale(${s} 1) rotate(44)">
      <path d="M0-24v34" stroke="var(--enamel)" stroke-width="7.5"/>
      <path d="M0-24v34" stroke="var(--foil)" stroke-width="4.3"/>
      <path d="M-2-24h4M-2-12h4" stroke="currentColor" stroke-width="3.1"/>
      <path d="M-1 9l-4 5-1 14Q0 31 6 28L5 14 1 9Z" fill="var(--foil)" stroke="var(--enamel)" stroke-width="1.5"/>
      <path d="M-4 23h8" stroke="var(--band)" stroke-width="4"/>
      <path d="M-3 15v5" stroke="currentColor" stroke-width="2"/>
    </g>`
      )
      .join('')}`,
  seaTime: `<g transform="rotate(-7 32 32)" stroke-linejoin="round">
    <path d="M13 31v-9h9v-6h10v13M21 25h12m8 4V12m-5 5h10" stroke-width="2.6"/>
    <path d="M44 11l10 4-10 4Z" fill="var(--band)" stroke="var(--foil)" stroke-width="1.6"/>
    <path d="M55 25l-8 13-34 2-6-10h27l6-5Z" fill="var(--band)" stroke="var(--foil)" stroke-width="2.9"/>
    <path d="M14 33h14m14-4h3" stroke-width="2.5"/>
  </g><path d="M11 15l4-1 3 2m10-8 5-1 3 2" stroke="var(--glaze)" stroke-width="2.1"/>${waves}`,
  tripleGold: `<g stroke="var(--foil)" stroke-width="3">
    <path d="M20 20H9q1 14 16 16M44 20h11q-1 14-16 16M32 38v10m-9 2h18m-23 5h28" stroke-width="4.5"/>
    <path d="M19 17h26q-1 22-13 22T19 17Z" fill="var(--foil)"/>
    <path d="M19 17h26m-24 3q2 12 6 14" stroke="currentColor" stroke-width="2.6"/>
    <path d="M32 21l2 4 5 .8-3.5 3.2.9 5-4.4-2.5-4.4 2.5.9-5-3.5-3.2 5-.8Z" fill="var(--enamel)" stroke="none"/>
    ${[
      [19, 11],
      [32, 7],
      [45, 11],
    ]
      .map(
        ([x, y]) =>
          `<path transform="translate(${x} ${y})" d="m0-5 1.6 3.2 3.4.4-2.4 2.6.5 3.5L0 3l-3.1 1.7.5-3.5L-5-1.4l3.4-.4Z" fill="var(--foil)" stroke="none"/>`
      )
      .join('')}
  </g>`,
  forumKey: `<g stroke-width="2.6">
    <path d="M7 50q6-4 12 0t12 0 12 0 12 0M16 56q5-3 10 0t10 0 10 0" stroke="var(--glaze)"/>
    <g transform="rotate(-17 44 31)" stroke="var(--foil)">
      <path d="M41 23v21h8v-4h-3v-4h4v-5h-4v-8" fill="var(--foil)"/>
      <circle cx="44" cy="17" r="8" fill="var(--enamel)" stroke-width="4.3"/>
    </g>
    <path d="M22 18Q24 5 35 6q10 .5 11 12" stroke="currentColor"/>
    <g transform="rotate(-8 22 32)">
      <path d="M7 26l12-10h8l11 10v17l-3 3H10l-3-3Z" fill="var(--band)" stroke="var(--foil)"/>
      <path d="M8 27h29v15H8z" fill="var(--foil)" stroke="none"/>
      <path d="M12 30h5v4h-5v5h5m3-9h5v9h-5zm8 0h5v9h-5zm0 4h5" stroke="var(--enamel)" stroke-width="2.1"/>
      <circle cx="23" cy="21" r="2" fill="var(--enamel)" stroke-width="1.8"/>
    </g>
    <path d="m22 13-1 7" stroke-width="3"/>
  </g>`,
  doubles: `<g stroke="var(--glaze)" stroke-width="2.2">
    <path d="M9 29v15m46-15v15M9 31q23 7 46 0v12q-23 7-46 0ZM10 37q22 7 44 0M16 33v11m8-9v11m8-9v10m8-12v11m8-13v11"/>
    <path d="M9 31q23 7 46 0" stroke-width="4"/>
    <path d="M18 51q7 3 14 2m4 0q5 0 10-2"/>
  </g>
  <path d="m9 23 10-7m-2 9-4 3M49 10l3-3m2 10h4" stroke="var(--foil)" stroke-width="2.6"/>
  <g transform="translate(34 23) rotate(-17)" stroke="var(--enamel)" stroke-width="2.4">
    <circle r="19.3" fill="var(--enamel)" stroke="var(--foil)" stroke-width="1.8"/>
    ${['currentColor', 'var(--foil)', 'var(--band)']
      .map(
        (fill, i) =>
          `<g transform="rotate(${i * 120})"><path d="M0 0Q-5-9 0-18A18 18 0 0 1 15.59 9Q5 9 0 0Z" fill="${fill}"/><path d="M8-15q-6 10-2 20"/></g>`
      )
      .join('')}
  </g>`,
  checkmate: `<path d="M10 48h44v8H10Z" fill="var(--foil)" stroke="none"/>
    <path d="M11 49h7v6h-7zm14 0h7v6h-7zm14 0h7v6h-7z" fill="var(--enamel)" stroke="none"/>
    <path d="M44 44q1-12-3-19-3 6-7 9-7 4-9 10Zm-31-15 5-9 4-4 1-10 7 6 6-6 2 7q16 4 14 31H24q1-8 9-14l-11 3-5 3-7-5Z" fill="var(--foil)" stroke="none" fill-rule="evenodd"/>
    <path d="M13 44h39" stroke-width="3.2"/>
    <path d="M36 15q10 8 11 23M21 27l-5 2m13-10-3 1" stroke="var(--enamel)" stroke-width="3"/>
    <path d="M10 15h6m-3-3v6M49 10h5m-2.5-2.5v5" stroke="var(--glaze)" stroke-width="2.2"/>`,
  ringDance: `<path d="M32 4v7" stroke="var(--foil)" stroke-width="2.6"/>
    <g transform="translate(32 31) rotate(18)" stroke="var(--enamel)" stroke-width="2.3">
      <circle r="20" fill="var(--glaze)"/>
      <path d="M0-20A20 20 0 0 1 20 0H0ZM0 0H-20A20 20 0 0 0 0 20Z" fill="var(--foil)" stroke="none"/>
      <path d="M0-10h9l2 10H0ZM0 0h-11l2 10h9Z" fill="currentColor" stroke="none"/>
      <ellipse rx="11" ry="20"/><path d="M0-20v40M-20 0h40M-17-10q17-3 34 0M-17 10q17 3 34 0"/>
      <circle r="20.5" stroke="var(--foil)" stroke-width="2.2"/>
    </g>
    <path d="M13 8l2 7 7 2-7 2-2 7-2-7-7-2 7-2ZM49 35l2.5 8.5L60 46l-8.5 2.5L49 57l-2.5-8.5L38 46l8.5-2.5Z" fill="currentColor" stroke="var(--enamel)" stroke-width="1.6"/>
    <path d="m18 51-4 4m15-1-1 5m26-35 5-2m-9-6 3-3" stroke="var(--band)" stroke-width="3.2"/>`,
  subway: `<path d="M12 43V15q0-7 20-7t20 7v28q0 5-6 5H18q-6 0-6-5ZM12 31h40M32 17v14M12 17h40M23 48l-8 9m26-9 8 9m-29-4h24"/><path d="M19 39h3m20 0h3m-17-26h8" stroke-width="4"/>`,
  property: `<rect x="7" y="19" width="50" height="32" rx="5"/><path d="M24 18v-6h16v6M17 19v32m30-32v32M8 31h48M30 30h5v6h-5zM17 52v3m30-3v3"/>`,
  prints: `<path d="M7 19h12l4-7h14l4 7h15v32H7ZM7 26h16m20 0h12M13 14h4"/><circle cx="32" cy="35" r="13"/><path d="M24 35a8 8 0 0 1 8-8M47 22h3"/>`,
  prize: `<path d="M10 31l6-14h32l6 14v15H10ZM10 31h44M22 37h20m-20 4h20M14 46v6h7v-6m22 0v6h7v-6M9 29H5m54 0h-4M29 10h6"/><circle cx="16" cy="38" r="3"/><circle cx="48" cy="38" r="3"/>`,
  tuning: `<path d="M7 20h50v31H7zM20 6l12 14L43 7M14 51v5m35-5v5M14 27h27v17H14zM48 30h2m-2 7h2"/>`,
  supper: `<path d="M9 35h46M13 34a19 18 0 0 1 38 0m-23-18a4 4 0 1 1 8 0M5 43l9-2 14 3 9-2c5-1 6 3 2 6l11-3c7-3 10 0 6 3l-18 8H23l-18-5"/>`,
  festival: `<path d="M9 45h46L47 20H17zM17 37h30m-27-8h24m-26 16-3 9m31-9 3 9M9 8l17 20M55 8 38 28"/><circle cx="8" cy="8" r="3"/><circle cx="56" cy="8" r="3"/>`,
  album: `<path d="M10 19h45v33H10zM15 14l35-6 2 10M17 46l10-12 5 5 11-13 8 11M22 30a3 3 0 1 1 .1 0"/>`,
  provisions: `<path d="M12 27h40l-4 26H16zM20 26l7-15h10l7 15M20 36h24m-23 8h22M27 27v25m10-25v25"/><path d="M10 26h44" stroke-width="5"/>`,
  norm: `<path d="M31 8l6 1 2 7 6 3 6-2 5 7-5 5v6l5 4-5 8-7-2-5 4-2 7H27l-2-7-5-4-7 2-5-8 5-4v-6l-5-5 5-7 6 2 6-3 2-7Z"/><path d="m22 32 7 7 13-15" stroke-width="5"/>`,
  calendar: `<path d="M14 11h34v42H13c-5 0-5-7-5-8V23h6Zm1 37V22m7-3h18m-18 17h18m-18 8h10"/><path d="M23 27h14" stroke-width="6"/>`,
  feast: `<path d="M12 32h40a20 18 0 0 1-40 0ZM21 53h22M21 25c6-7-5-9 1-15m10 15c6-7-5-9 1-17m10 17c6-7-5-9 1-15"/><path d="M9 33h46" stroke-width="5"/>`,
  shift: `<path fill="currentColor" stroke="none" d="M37 5A25 25 0 0 0 7 28h5a20 20 0 0 1 11-14c-1 16 15 26 29 21a20 20 0 0 1-7 11v6a25 25 0 0 0 13-27C43 36 27 19 37 5Z"/>
    <path d="M8 48V35h13v20M22 33v-8l17 7v24H23M28 37v2m5-2v2m-5 5v2m5-2v2m-19-4v3"/>
    <path fill="currentColor" stroke="none" d="m44 9 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/>`,
  backup: `<path d="m12 24 7-12h26l7 12M11 24h42v27H11ZM12 37h40M17 30h1m6 0h1m-8 14h1m6 0h1m8-14h12M33 44h12"/>
    <path fill="currentColor" stroke="none" d="M18 53h7v3h-7zm21 0h7v3h-7z"/>`,
  broadcast: `<path d="M16 54h32M21 53l11-29 11 29M26 41h12M20 33a16 16 0 0 1 0-22m24 0a16 16 0 0 1 0 22M14 39a24 24 0 0 1 0-33m36 0a24 24 0 0 1 0 33"/>
    <circle cx="32" cy="21" r="5" fill="currentColor"/>`,
  house: `<path fill="currentColor" stroke="none" d="M9 35h9v16h-9zm12-17 19-9v44H21zm22 6 11 5v22H43z"/>
    <path stroke="var(--enamel)" d="M27 22v23m7-26v26M48 33v10"/><path d="M15 54h35M12 26l3-6m-7 1 7 4"/>`,
  combo: `<g transform="rotate(-16 32 32)"><path d="M18 32V16l4-3h4l2 3v9m0-7V9h8v15m0-11h7l1 4v10m0-9 5-1 3 3v14l-8 11v10H22V44l-9-11 1-8 9-1 10 5-4 7-8-3m0 11h23"/>
    <path d="M28 51h9" stroke-width="4"/></g><path d="M5 22h5M8 15h5M11 8h6"/>`,
  parry: `<path d="M32 6c-7 5-14 8-21 8v14c0 12 9 23 21 29 12-6 21-17 21-29V14c-7 0-14-3-21-8Z"/>
    <path fill="currentColor" stroke="none" d="m31 16 12 13-7-1 3 9 7 4-9 1-7-4-3-8-7 4Z"/>`,
  spectrum: `<path d="M6 38h15M19 48 32 13l15 35Z"/>
    <path d="m40 29 14-9M43 35l15-3M46 41l10 3" stroke-width="5"/><path d="m28 42 5-12 5 12Z" fill="currentColor" stroke="none"/>`,
  contender: `<path d="M18 12h28v12a14 16 0 0 1-28 0ZM17 17H8c0 11 4 15 12 15m27-15h9c0 11-4 15-12 15M32 42v8m-12 4h24M25 51h14"/>
    <path fill="currentColor" stroke="none" d="m32 16 2.3 5.2 5.6.7-4.1 3.8 1.1 5.6-4.9-2.7-5 2.7 1.2-5.6-4.2-3.8 5.6-.7Z"/>`,
  takeover: `<path d="M32 17a13 13 0 1 1 12 18l-7-1-4 5h-6v6h-6v6H10V41l20-19Z"/>
    <circle cx="44" cy="21" r="4.25" fill="currentColor"/><path d="m15 43 14-14" stroke-width="2.5"/>`,
  patrol: `<path d="M14 44h36l-3-20q-1-6-15-6T17 24ZM10 45v6h44v-6ZM32 5v6M13 11l5 5m33-5-5 5M5 25l5 2m49-2-5 2"/>
    <path fill="currentColor" stroke="none" d="m26 25 7-1-3 15h-7z"/>`,
  redline: `<path d="M10 46a25 25 0 1 1 44 0M13 36h5m-2-10 4 2m3-10 2 4m7-6v4m9-2-2 4m12 14h-5m-30 14h32"/>
    <path fill="currentColor" stroke="none" d="m27 36 27-16-19 22Z"/><circle cx="32" cy="38" r="4" fill="currentColor"/>`,
  getaway: `<path fill="currentColor" stroke="none" d="M10 46q26-7 20-18 17 11-7 26Zm17 10q22-16 9-28 20 11 4 27Z"/>
    ${[
      [-21, 21],
      [-12, 12],
      [0, 9],
      [12, 12],
      [21, 21],
    ]
      .map(
        ([x, y]) =>
          `<path transform="translate(${32 + x} ${y})" fill="currentColor" stroke="none" d="m0-6 2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1Z"/>`
      )
      .join('')}`,
  paper: `<g transform="rotate(-12 32 30)"><path d="M14 36q0-5 11-6 4-1 0-8-3-4-1-10c2-7 14-7 16 0q2 6-1 10-4 7 0 8 11 1 11 6v6H14ZM13 48h38"/>
    <path d="M17 37h30" stroke-width="2"/></g><path d="M18 55h28"/>`,
  relays: `<path d="M13 22h38q4 0 4 4v20q0 4-4 4H13q-4 0-4-4V26q0-4 4-4Zm3 0L42 8m-6 22h12m-12 7h12m-12 7h1m6 0h1"/>
    <circle cx="22" cy="36" r="8"/><circle cx="22" cy="36" r="2" fill="currentColor"/>`,
  tapes: `<g transform="rotate(-10 32 32)"><path d="M8 15h48v34H8Zm8 34 3-8h26l3 8M23 23h18M23 34h18"/>
    <circle cx="21" cy="28.5" r="5.5"/><circle cx="43" cy="28.5" r="5.5"/></g>`,
  jobs: `<path d="M13 29V15h13l6 6h20v7m-33-4H9l4 26h38l5-21H17m2 14h8"/>
    <path fill="currentColor" stroke="none" d="m39 31 2.7 5 5.3.8-4 4 .8 5.2-4.8-2.5-4.8 2.5.8-5.2-4-4 5.3-.8Z"/>`,
  journey: `<path d="M21 24 9 29v23l16-6 14 6 16-6V23l-9 3M25 37v7m14-7v14M32 37l-9-13c-5-7-1-17 9-17s14 10 9 17Z"/>
    <circle cx="32" cy="18" r="3" fill="currentColor"/>`,
  midnight: `<path d="M30 7a25 25 0 1 0 27 26 20 20 0 0 1-27-26Z"/>
    <path fill="currentColor" stroke="none" d="m43 8 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/><path d="M20 26v14h12"/>`,
  rally: `<g transform="rotate(-14 32 32)"><path d="M14 53V12h37v25H14"/>
    <path fill="currentColor" stroke="none" d="M14 12h9v9h-9zm18 0h9v9h-9zm-9 9h9v8h-9zm18 0h10v8H41zm-27 8h9v8h-9zm18 0h9v8h-9z"/></g>`,
  circuit: `<path stroke-width="5" d="M23 14h18q9 0 13 9t-4 16L36 51q-4 3-10 0T13 40Q4 32 10 23t13-9Z"/>
    <path fill="currentColor" stroke="none" d="M16 27h15l6-7 10 11-12 10-4-7H16l4-4Z"/>`,
}

function rays(count: number, inner: number, radius: number) {
  const vertices = []
  for (let i = 0; i < count * 2; i++) {
    const a = (i * Math.PI) / count,
      d = i % 2 ? inner : radius
    vertices.push(Math.round(64 + d * Math.sin(a)) + ',' + Math.round(64 - d * Math.cos(a)))
  }
  return vertices.join(' ')
}

const mount = [
  `<polygon points="${rays(5, 37, 63)}" fill="var(--foil)"/>
    <polygon points="${rays(5, 33, 54)}" fill="var(--band)"/>`,
  `<path d="M13 31 64 8l51 23-8 57-43 33-43-33Z" fill="var(--foil)"/>
    <path d="M20 36 64 16l44 20-7 47-37 30-37-30Z" fill="var(--band)"/>`,
  `<path d="M64 9 101 36h26l-15 39H99L64 119 29 75H16L1 36h26Z" fill="var(--foil)"/>
    <path d="M9 42h110L108 69H20Zm36 43h38l-19 26Z" fill="var(--band)"/>
    <path d="M9 50h110M14 60h100" stroke="var(--foil)" stroke-width="4"/>`,
  `<polygon points="${rays(16, 49, 56)}" fill="var(--foil)"/>
    <circle cx="64" cy="64" r="47" fill="var(--band)"/>`,
  `<polygon points="${rays(8, 41, 62)}" fill="var(--foil)"/>
    <polygon points="${rays(8, 37, 53)}" fill="var(--band)"/>`,
  `<polygon points="${rays(12, 48, 61)}" fill="var(--foil)"/>
    <polygon points="${rays(12, 44, 55)}" fill="var(--band)"/>`,
  `<polygon points="${rays(10, 45, 59)}" fill="var(--foil)"/>
    <polygon points="${rays(10, 40, 54)}" fill="var(--band)"/>`,
  `<polygon points="${rays(20, 51, 60)}" fill="var(--foil)"/>
    <path d="M13 40 40 13h48l27 27v48l-27 27H40L13 88Z" fill="var(--band)"/>`,
  `<g fill="var(--foil)">${Array.from(
    { length: 11 },
    (_, i) =>
      `<path transform="rotate(${(i - 5) * 17} 64 64)" d="M56 25l4-${i % 2 ? 18 : 23}h8l4 ${i % 2 ? 18 : 23}Z"/>`
  ).join('')}</g>
  <path fill="var(--band)" d="M10 65a54 54 0 0 1 108 0v17L95 108l-31 16-31-16-23-26Z"/>
  <path fill="var(--foil)" d="M3 73q14 6 24 0h74q12 6 24 0l-4 12q-10 5-20 1H27q-10 4-20-1ZM12 92l17 3h70l17-3-9 12-15 4H36l-15-4Z"/>
  <path d="M40 107q6-4 12 0t12 0 12 0 12 0m-36 6q6 4 12 0t12 0" fill="none" stroke="var(--foil)" stroke-width="3.2"/>`,
  `<circle cx="64" cy="64" r="58.5" fill="none" stroke="var(--foil)" stroke-width="3.8"/>
   <circle cx="64" cy="64" r="54" fill="currentColor"/>
   <circle cx="64" cy="64" r="49" fill="none" stroke="var(--band)" stroke-width="10" stroke-dasharray="27 49.97" stroke-dashoffset="13.5"/>
   ${[45, 135, 225, 315]
     .map(
       (angle) => `<g transform="rotate(${angle} 64 64)">
     <rect x="59.5" y="2.5" width="9" height="13" rx="2" fill="var(--foil)"/>
     <path d="M62 7h4" stroke-width="2.5"/>
   </g>`
     )
     .join('')}
   <circle cx="64" cy="64" r="44" stroke-width="2.3" fill="var(--foil)"/>`,
  `<path d="M5 81 30 21l17 12L64 4l21 31 16-11 22 56-23 27-36 17-34-17Z" fill="var(--band)"/><path d="M13 78 32 30l15 16 17-32 25 32 10-10 17 43L97 104l-33 11-35-12Z" fill="var(--glaze)"/>`,
  `<polygon points="${rays(12, 50, 62)}" fill="var(--band)"/><circle cx="64" cy="64" r="50" stroke="var(--foil)" stroke-width="9" stroke-dasharray="13.08997 13.08997" fill="var(--bevel)"/>`,
  `<path d="M64 3 79 19l21-5 2 22 21 8-9 20 9 20-21 8-2 22-21-5-15 16-15-16-21 5-2-22-21-8 9-20-9-20 21-8 2-22 21 5Z" fill="var(--band)"/><circle cx="64" cy="64" r="47" stroke-width="3" stroke="var(--foil)" fill="var(--glaze)"/>`,
  `<circle cx="64" cy="64" r="60" fill="var(--foil)"/><circle cx="64" cy="64" r="54" fill="var(--band)"/>
    <g fill="var(--foil)">${Array.from(
      { length: 12 },
      (_, i) => `<circle cx="64" cy="13.5" r="3.7" transform="rotate(${i * 30 + 15} 64 64)"/>`
    ).join('')}</g>
    <path d="M57 1h14v9H57Zm0 117h14v9H57Z" fill="var(--foil)"/>`,
  `<circle cx="64" cy="64" r="59" fill="var(--band)"/><g fill="none" stroke="var(--foil)" stroke-width="3.4">${Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5} 64 64)" d="M56 12q8-11 16 0"/>`).join('')}</g><circle cx="64" cy="64" r="48" fill="var(--glaze)"/>`,
]

// The large certificate, small cabinet pins and HUD share the same dies.
export function emblem(id: Medal) {
  const group = Math.floor(ids.indexOf(id) / groupSize)
  return `<svg class="merit-seal die-${group}" aria-hidden="true" viewBox="0 0 128 128">
    <g stroke="var(--bevel)" stroke-width="1.5" stroke-linejoin="round">${mount[group]}</g>
    <circle cx="64" cy="64" r="43" fill="var(--bevel)"/>
    <circle cx="64" cy="63" r="42" fill="var(--foil)"/>
    <circle cx="64" cy="63" r="39" fill="var(--band)" stroke="var(--bevel)" stroke-width="1.5"/>
    <circle cx="64" cy="63" r="36" fill="var(--enamel)" stroke="var(--foil)" stroke-width="1.5" stroke-dasharray="2.35 2.35"/>
    <g transform="translate(32 31)" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${dies[id]}</g>
  </svg>`
}
