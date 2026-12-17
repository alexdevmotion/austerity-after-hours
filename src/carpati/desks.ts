import { printAt, mailPrint } from '../photo/album.ts'
import { views } from '../photo/viewpoints.ts'
import { garageName } from '../fleet.ts'
import type { Choice, Form } from '../life/counters.ts'
import { stations } from '../life/places.ts'
import { distance } from '../world.ts'
import { signs, type Desk, type Mountain, type MountainPage } from './mountain.ts'
import { courses, gradeOf, km, rallyClock } from './rally.ts'
import { Panou } from './panou.ts'

export const crew: Record<Desk, string> = {
  villageBread: 'Tanti Floarea',
  villagePost: 'Liviu',
  control: 'Mircea',
  hydro: 'Lidia',
  chalet: 'Nelu',
  cableHigh: 'Sanda',
  cableLow: 'Mitu',
  rescue: 'Vasile',
  workshop: 'Tanti Leana',
  hiker: 'Ina',
}
function soup(m: Mountain, tea: boolean) {
  const g = m.g,
    l = m.life
  const price = tea ? 3 : 7
  if (!g.pocket.post(tea ? 'Ceai de afine' : 'Ciorbă de fasole', -price))
    return l.error('Not enough lei. The exhibition at Vidraru pays for a shift.')
  if (!tea) g.hero.hp = g.state.health = Math.min(100, g.hero.hp + 42)
  else l.energy = Math.max(l.energy, g.time + 65)
  l.close()
  g.cue('bite')
  g.notice(tea ? 'Ceai de afine   /   Sprint boost · 65 s' : 'Ciorbă cu afumătură   /   +42 health')
}
function takeCase(m: Mountain) {
  const { life: l, g, b } = m
  if (b.salvage || !g.pocket.post('', 0, {}, { salvage: 1 })) return
  l.trackStation('cableLow')
  g.cue('stamp')
  g.line('Vasile|O iei pe potecă de la cabană. Să-mi dai de veste când îi găsești!')
  g.save(g.state)
}
function help(m: Mountain) {
  const { life: l, g, b } = m
  if (b.salvage !== 1 || distance(g.hero, stations.hiker) > 4 || !g.pocket.post('', 0, {}, { salvage: 2 })) return
  l.trackStation('chalet')
  g.cue('mission')
  g.line('Ina|Bine că ne-ai găsit! Anunță-l pe Nelu la cabană, noi venim încet.')
  g.save(g.state)
}
function report(m: Mountain) {
  const { life: l, g, b } = m
  if (b.salvage !== 2 || !g.pocket.post('Salvamont · Bâlea', 72, {}, { salvage: 3, rescueReturn: true })) return
  l.trackStation('cableHigh')
  g.cue('win')
  g.notice('Salvamont   /   +72 lei   ·   Return ticket stamped', 4)
  g.save(g.state)
}
function cheese(m: Mountain, deliver: boolean) {
  const { life: l, g, b } = m
  if (deliver !== b.cheese) return
  if (
    !g.pocket.post(
      deliver ? 'Cârțișoara · burduf' : '',
      deliver ? 58 : 0,
      {},
      { cheese: !deliver, dispatches: b.dispatches + Number(deliver) }
    )
  )
    return
  if (deliver) {
    l.close()
    g.cue('stamp')
    g.notice('Brânză de burduf   /   Delivered   ·   +58 lei')
  } else {
    l.trackStation('chalet')
    g.cue('paper')
    g.line('Tanti Leana|Să-i spui lui Nelu să-mi trimită și burdufurile goale.')
  }
  g.save(g.state)
}

// Ilie can tell Anica about things that actually happened in this household.
export const greetings = [
  [
    'Despre munte',
    'Peste noapte s-a lăsat frigul. Bine că mi-ai pus și puloverul acela mare în rucsac.',
    'Ți-am zis eu că sus e iarnă și-n iulie! Am întors mînecile de două ori, să nu-ți fie lungi.',
  ],
  [
    'Despre raliu',
    'M-am dat cu Dacia la raliu. Să vezi cum se ține în curbe! N-am putut să-i spun tatei la telefon.',
    'I-am dat eu vestea lui taică-tău. A întrebat întîi de mașină, apoi de tine. Așa-l știi!',
  ],
  [
    'Despre Salvamont',
    'I-am găsit pe amîndoi la lac. Cînd am anunțat cabana prin stație m-au trecut toate apele.',
    'Ți-am pus vederea în vitrină lîngă fotografia de la nuntă. Să știe toată scara pe cine avem noi la 16.',
  ],
  [
    'Despre baraj',
    'La Vidraru m-au pus să arăt copiilor macheta. Noroc că știu cu becurile, de la tabloul de pe scară.',
    'Ei, atunci vii direct la mine. Iar s-a dus siguranța și m-am săturat de stat pe întuneric!',
  ],
] as const
export function illustrations(m: Mountain) {
  return [17, 19, 16, 18].filter((n) => m.b.travelPrints & (1 << (n - 12)) && printAt(n))
}
export function illustration(m: Mountain) {
  return illustrations(m)[m.illustration]
}
function post(m: Mountain, index: number) {
  const { life: l, g, b } = m
  if (
    b.letter ||
    index < 0 ||
    index >= greetings.length ||
    l.panel !== 'villagePost' ||
    distance(g.hero, stations.villagePost) > 4
  )
    return
  const frame = illustration(m)
  const print = frame && printAt(frame)
  if (!g.pocket.post('P.T.T.R. · ilustrată', -2, {}, { letter: index + 1, illustrated: !!print }))
    return l.error('Two lei covers the postcard and stamp.')
  if (print) mailPrint(print)
  g.cue('stamp')
  l.show('postmark')
  g.save(g.state)
}
function loaf(m: Mountain) {
  const { life: l, g, b } = m
  if (l.panel !== 'villageBread' || b.ration || !(b.trailBook & 1) || distance(g.hero, stations.villageBread) > 4)
    return
  if (!g.pocket.post('Cârțișoara · pîine', -4, { bread: 1 }, { ration: true }))
    return l.error('Check your bag and set aside four lei.')
  g.cue('stamp')
  l.close()
  g.notice('O pîine cu cartofi   /   −4 lei   ·   Food coupon used')
  g.save(g.state)
}
function unwrap(m: Mountain) {
  const { life: l, g, b } = m
  if (
    !b.letter ||
    b.answered ||
    l.panel !== 'reply' ||
    Math.min(distance(g.hero, stations.landing), distance(g.hero, stations.phone)) > 4.5
  )
    return
  if (!g.pocket.post('', 0, { cake: 1 }, { answered: true }))
    return l.error('Leave room for a pastry, then come back.')
  l.close()
  g.cue('paper')
  g.line('Tanti Anica|E de la cofetăria de peste drum. Mănînc-o tu, că eu n-am voie!')
  g.notice('Un pachețel   /   Amandină ×1')
  g.save(g.state)
}

export function mountainDesk(m: Mountain, page: MountainPage): Form {
  const { life: l, g, b } = m
  const gap = (id: Desk) => distance(g.player, stations[id])
  const go = (id: Desk, how: string = signs[id][1]): Choice => ({
    title: signs[id][0],
    detail: how,
    badge: gap(id) < 950 ? Math.round(gap(id)) + ' m' : km(gap(id)),
    select: () => l.trackStation(id),
  })
  const map: Choice = {
    title: 'Carnet de drum',
    detail: 'All stops · earn 55 lei for five stamps',
    badge: m.stampCount + ' / 5',
    select: () => l.show('mountains'),
  }
  const drive = (i: number): Choice => {
    const c = courses[i],
      best = b.rallyRecords[i].at(-1)
    return {
      title: c.name,
      detail: km(c.end - c.start) + ' · ' + c.description,
      badge: best ? rallyClock(best) : 'Aur ' + rallyClock(c.gold * 100),
      select: () => m.launch(i),
    }
  }
  const loan: Choice = {
    title: m.club ? 'Dacia 1310 A.C.R.' : garageName(g.state.style),
    detail: m.club
      ? m.eligible
        ? 'Club car · select to use yours'
        : 'Loan included · road cars only'
      : 'Your car · select for a club 1310',
    badge: m.club ? 'A.C.R.' : 'Personal',
    select: () => {
      if (m.club && !m.eligible)
        return l.error('Bring a roadworthy passenger car to enter it. The club 1310 is ready.')
      m.club = !m.club
      l.show(page)
    },
  }
  if (page === 'mountains') {
    const urgent = m.target
    const places: Desk[] = ['control', 'hydro', 'chalet', 'cableHigh', 'rescue', 'cableLow', 'workshop']
    return {
      issuer: 'Oficiul de Turism · Transfăgărășan',
      title: map.title,
      stamp: m.stampCount + ' / 5',
      text:
        (m.stampCount === 5
          ? 'Five stamps complete · 55 lei collected.'
          : 'Visit all five turnouts for 55 lei. E at any desk for a stamp.') +
        (b.salvage === 1
          ? ' You have the rescue case.'
          : b.salvage === 2
            ? ' Radio the rescue team.'
            : b.cheese
              ? ' You have Leana’s cheese.'
              : ' B for the road map.'),
      choices: [
        ...(urgent
          ? [
              go(
                urgent,
                urgent === 'hiker'
                  ? 'Salvamont · search the lake shore'
                  : urgent === 'chalet'
                    ? b.salvage === 2
                      ? 'Salvamont · call in the rescue'
                      : 'Deliver the cheese'
                    : 'Salvamont · free ticket'
              ),
            ]
          : []),
        ...places.filter((id) => id !== urgent).map((id) => go(id)),
        { title: 'Sacoșa mea', detail: 'Back to your bag', select: () => l.show('bag') },
      ],
    }
  }
  if (page === 'postmark' || page === 'reply') {
    const reply = page === 'reply'
    const gift: Choice[] = !b.answered
      ? [
          {
            title: 'Deschide pachețelul',
            detail: 'A parcel from apartment 17',
            badge: 'Anica',
            select: () => unwrap(m),
          },
        ]
      : []
    return {
      issuer: reply ? 'Blocul 32 · Scara B   /   Cutia 16' : 'Oficiul poștal · Cîrțișoara',
      title: reply ? 'Bilet de la Anica' : 'Drum bun, vedere!',
      text: reply
        ? 'A note in your letter box. She’s left your card tucked inside.'
        : 'The afternoon mail van leaves for Făgăraș. Look for an answer by the noticeboard in your block.',
      choices: reply
        ? [...gift, { title: 'Pune la loc', detail: 'Keep the letters', select: () => l.close() }]
        : [
            {
              title: 'Scara B',
              detail: 'Your letter box · B for the bus',
              badge: 'GPS',
              select: () => l.trackStation('landing'),
            },
            go('villageBread'),
            go('workshop'),
          ],
    }
  }
  if (page === 'rallyResults' && m.report) {
    const { run: r, better, pay } = m.report
    const saved = b.rallyRecords[r.id].at(-1)
    const next = r.id + 1
    return {
      issuer: 'Automobil Clubul Român · Clasament',
      title: r.course.name,
      stamp: gradeOf(r.total, r.id),
      text:
        rallyClock(r.total) +
        ' · ' +
        (better ? 'Personal best' : saved ? 'Best ' + rallyClock(saved) : 'Time only') +
        ' · ' +
        (pay ? '+' + pay + ' lei' : 'Record already changed') +
        (r.penalty ? ' · ' + r.penalty + ' s recovery included.' : '.') +
        ' Gold at ' +
        rallyClock(100 * r.course.gold) +
        '.',
      choices: [
        { title: 'Drum bun!', detail: 'Stay here with the car', select: () => l.close() },
        ...(next < courses.length ? [{ ...drive(next), title: 'Next · ' + courses[next].name }] : []),
        { ...drive(r.id), title: 'Retry · ' + r.course.name },
        {
          title: 'Carnet de drum',
          detail: 'Park here and pick a destination',
          select: () => {
            l.close()
            l.show('mountains')
          },
        },
      ],
    }
  }
  if (page === 'generator')
    return {
      issuer: 'Barajul Vidraru · Expoziție',
      title: 'Schimb încheiat',
      stamp: '+' + m.panelPay + ' lei',
      text: 'All three patterns matched. The next group is already at the exhibition.',
      choices: [
        { title: 'Încă o dată', detail: 'Try the next shift', select: () => l.show('hydro') },
        map,
        { title: 'La revedere', detail: 'Return to the dam', select: () => l.close() },
      ],
    }
  if (page === 'rallyResults') return mountainDesk(m, 'mountains')
  const form = (text: string, choices: Choice[]): Form => ({
    issuer: signs[page][0] + '  /  ' + crew[page],
    title: signs[page][0],
    text,
    speaker: crew[page],
    choices,
  })
  switch (page) {
    case 'control':
      return {
        ...form(
          '„Numărul, vă rog!“ Choose a stage. Follow the co-driver, brake before the bend and cross every time control. No entry fee.',
          [...courses.map((_, i) => drive(i)), loan, map]
        ),
        title: 'Raliul Făgărașului',
      }
    case 'hydro':
      return form(
        '„Ia să vedem dacă ții minte!“ Run the exhibition model for visiting school groups. Watch the lamps and repeat three patterns.',
        [
          {
            title: 'Macheta barajului',
            detail: 'Copy the lights with 1–4 or arrow keys',
            badge: '30–48 lei',
            select: () => {
              l.close()
              m.game = new Panou(b.samplers)
              g.cue('whistle')
            },
          },
          go('chalet'),
          drive(1),
          map,
        ]
      )
    case 'chalet':
      return form(
        b.salvage === 2
          ? '„I-ai găsit?“ Tell the patrol Ina and her friend are safe.'
          : b.cheese
            ? '„De la Leana? Tocmai la țanc!“ Hand Nelu the delivery from the village.'
            : '„Închide ușa, că trage!“ Warm up by the stove and watch the clouds roll over the lake.',
        [
          ...(b.salvage === 2
            ? [
                {
                  title: 'Prin stație',
                  detail: 'Report to Salvamont by radio',
                  badge: '+72 lei',
                  select: () => report(m),
                },
              ]
            : []),
          ...(b.cheese
            ? [
                {
                  title: 'Brânză de burduf',
                  detail: 'Unload the village delivery',
                  badge: '+58 lei',
                  select: () => cheese(m, true),
                },
              ]
            : []),
          {
            title: 'Ciorbă de fasole',
            detail: 'Bean soup with smoked pork · +42 health',
            badge: '7 lei',
            select: () => soup(m, false),
          },
          {
            title: 'Ceai de afine',
            detail: 'Bilberry tea · 65 s sprint boost',
            badge: '3 lei',
            select: () => soup(m, true),
          },
          b.salvage === 1 ? go('hiker') : go('cableHigh'),
          drive(2),
          map,
        ]
      )
    case 'rescue':
      return form(
        !b.salvage
          ? '„S-a lăsat ceața pe lac.“ Two hikers have missed their check-in. Take the rescue case uphill. Look for the trail sign on the north shore.'
          : b.salvage === 3
            ? '„Sunt amândoi la cabană. Mulțumim!“ Both hikers made it back to the chalet.'
            : 'The patrol is waiting for news from the lake.',
        [
          ...(!b.salvage
            ? [
                {
                  title: 'Trusa Salvamont',
                  detail: 'Carry the case · cable car included',
                  badge: '+72 lei',
                  select: () => takeCase(m),
                },
              ]
            : []),
          go('cableLow'),
          go('workshop'),
          map,
        ]
      )
    case 'hiker':
      return form(
        b.salvage >= 2
          ? '„Încet, dar sigur.“ Our friends at the chalet are waiting for us.'
          : b.salvage === 1
            ? '„De la Vasile veniți?“ Ina spots the orange rescue case. Her friend is sheltering below the trail sign.'
            : '„Mai vine cineva?“ Two hikers are waiting for the Salvamont patrol. The post is beside the waterfall.',
        [
          b.salvage === 1
            ? { title: 'Dă-le trusa', detail: 'Give them the case and mark the chalet', select: () => help(m) }
            : b.salvage >= 2
              ? go('chalet')
              : go('rescue'),
          map,
        ]
      )
    case 'villagePost': {
      if (b.letter)
        return form('„V-am pus-o la cutie.“ The postcard has gone to Anica in apartment 17.', [
          {
            title: 'Citește ilustrata',
            detail: 'Read your copy',
            badge: 'P.T.T.R.',
            select: () => l.show('postmark'),
          },
          go('villageBread'),
          go('workshop'),
          map,
        ])
      const topics = [true, b.rallyRecords.some((t) => t.length), b.salvage === 3, b.samplers > 0]
      const prints = illustrations(m)
      const photo = prints[m.illustration]
      const change: Choice[] = prints.length
        ? [
            {
              title: 'Alege vederea',
              detail: photo ? views[photo - 12].name : 'Salutări din Făgăraș',
              badge: m.illustration + 1 + ' / ' + (prints.length + 1),
              select: () => {
                m.illustration = (m.illustration + 1) % (prints.length + 1)
                l.show('villagePost')
                l.selected = topics.filter(Boolean).length
              },
            },
          ]
        : []
      return form('„Aveți adresa?“ Send a postcard to Anica next door. Pick a story to tell her.', [
        ...greetings.flatMap(([title], i) =>
          topics[i]
            ? [
                {
                  title,
                  detail: [
                    'Pack a warm pullover',
                    'My stage in a Dacia',
                    'The two hikers',
                    'My shift at the model',
                  ][i],
                  badge: '2 lei',
                  select: () => post(m, i),
                },
              ]
            : []
        ),
        ...change,
        go('villageBread'),
        go('workshop'),
        map,
      ])
    }
    case 'villageBread':
      return form(
        b.ration
          ? '„Pe seria asta s-a dat.“ This food coupon is already stamped. A paid factory shift earns another.'
          : b.trailBook & 1
            ? '„Vă trec pe foaia de drum.“ Floarea will take your travel slip. One village loaf uses the same coupon as the whole milk-line order at home.'
            : '„Buletinul, vă rog.“ You live in București. Bring your road book stamped at the A.C.R. gate to use a coupon here.',
        [
          b.ration
            ? {
                title: 'Uzina 23 August',
                detail: 'Earn a fresh coupon',
                badge: 'GPS',
                select: () => l.trackStation('inspection'),
              }
            : b.trailBook & 1
              ? {
                  title: 'O pîine cu cartofi',
                  detail: 'Use the Alimentara coupon · one loaf',
                  badge: '4 lei',
                  select: () => loaf(m),
                }
              : go('control', 'Collect the A.C.R. stamp'),
          go('villagePost'),
          go('workshop'),
          map,
        ]
      )
    case 'workshop':
      return form(
        '„Avem lapte, brânză și bujii.“ Leana keeps a spare toolbox and supplies the kitchen at Bâlea Lac.',
        [
          b.cheese
            ? go('chalet', 'Deliver the cheese · 58 lei')
            : {
                title: 'Până la cabană',
                detail: 'Take cheese to the innkeeper at Bâlea Lac',
                badge: '+58 lei',
                select: () => cheese(m, false),
              },
          {
            title: 'Trusă auto',
            detail: 'A spare repair kit · use from your bag',
            badge: '38 lei',
            select: () => l.purchase('kit'),
          },
          {
            title: 'La atelier',
            detail: 'Repair the parked car nearby',
            badge: '12 lei',
            select: () => {
              if (distance(g.car, stations.workshop) > 48 || g.car.speed > 1 || g.car.hp >= 100)
                return l.error('Park a damaged car in the village forecourt.')
              if (!g.pocket.post('Cârțișoara · service', -12)) return l.error('You need 12 lei.')
              l.close()
              g.repairCar()
            },
          },
          go('villageBread'),
          go('villagePost'),
          go('rescue'),
          map,
        ]
      )
    case 'cableLow':
    case 'cableHigh':
      return form(
        '„Atenție, se închid ușile!“ The ride takes 46 seconds. C changes the view. Your car stays here.',
        [
          {
            title: page === 'cableLow' ? 'Sus la Bâlea Lac' : 'Jos la Cascadă',
            detail: m.freeRide ? 'Salvamont · pass issued' : 'One way · the road is free',
            badge: m.freeRide ? 'Free' : '5 lei',
            select: () => m.board(),
          },
          page === 'cableLow' ? go('rescue') : b.salvage === 1 ? go('hiker') : go('chalet'),
          map,
        ]
      )
  }
}
