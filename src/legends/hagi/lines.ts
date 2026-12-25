/** What Hagi says, with English for whoever wants it. He is a perfectionist
 * with a soft spot: he scolds the kick, never the man. */
export type Line = readonly [ro: string, en: string]
export const lines = {
  hello: [
    [
      'Tu ești Ilie, de la apă? Lasă bidonul. Azi înveți lovitura liberă.',
      'You’re Ilie, the water man? Put the can down. Today you learn free kicks.',
    ],
    [
      'Bună, Ilie. Mingea e umedă, iarba e udă. Perfect. Hai să vezi.',
      'Hello, Ilie. Wet ball, wet grass. Perfect. Come and see.',
    ],
    [
      'Iar ai venit? Bine. Cine vine de două ori are caracter.',
      'Back again? Good. A man who comes twice has character.',
    ],
  ],
  demo: [
    ['Te uiți la piciorul de sprijin. Restul e poezie.', 'Watch the standing foot. The rest is poetry.'],
    ['Nu dau tare. Dau unde trebuie. Fii atent.', 'I don’t hit it hard. I hit it where it should go. Watch.'],
    [
      'Zidul e ca statul la coadă: găsești tu pe unde să treci.',
      'A wall is like a queue: you find a way around it.',
    ],
  ],
  after: [
    ['Ai văzut? Simplu. Mie mi-au trebuit zece ani.', 'See? Simple. It only took me ten years.'],
    ['Asta e cu latul. Acum tu, și fără frică.', 'That was the inside of the foot. Now you, and no fear.'],
  ],
  turn: [
    ['Respiră. Mingea nu pleacă fără tine.', 'Breathe. The ball won’t leave without you.'],
    [
      'De aici se vede greu poarta. Se vede, dar greu.',
      'From here you can hardly see the goal. Hardly, but you can.',
    ],
    ['Dă-i efect. Lasă portarul să creadă ce vrea.', 'Give it some bend. Let the keeper believe what he likes.'],
    ['Nu te uita la mine, uită-te la vinclu.', 'Don’t look at me, look at the top corner.'],
    ['Ultima. Aici se vede cine a mâncat fotbal pe pâine.', 'Last one. Now we see who was raised on football.'],
  ],
  corner: [
    [
      'La păianjen! Să mai prindă muște acolo, dacă poate.',
      'In the spider’s web! Let’s see it catch flies up there now.',
    ],
    ['Drept în vinclu! Pe asta o semnam și eu.', 'Right in the corner! I’d have signed that one myself.'],
    [
      'Acolo nu ajunge nici cu scara de la ICRAL.',
      'He couldn’t reach that with a ladder from the housing office.',
    ],
  ],
  goal: [
    ['Gol! Așa, Ilie! Cu capul sus și cu piciorul moale.', 'Goal! That’s it, Ilie! Head up and a soft foot.'],
    ['Frumos. Nu perfect. Frumos.', 'Beautiful. Not perfect. Beautiful.'],
    ['Portarul a plecat după pâine și s-a dus mingea.', 'The keeper popped out for bread and the ball went by.'],
    [
      'Ai văzut ce liniște s-a făcut înainte să intre? Pentru asta jucăm.',
      'Did you hear how quiet it went before it dropped in? That’s why we play.',
    ],
    [
      'Bravo! Acum mai dă una la fel, să vedem dacă a fost intenție.',
      'Bravo! Now do it again, so we know you meant it.',
    ],
  ],
  bent: [
    [
      'A ocolit zidul ca tramvaiul 41! Extraordinar.',
      'It went round that wall like the number 41 tram! Extraordinary.',
    ],
    [
      'Ce efect! Mingea aia trebuia să plătească taxă de ocolire.',
      'What bend! That ball should have paid a detour fee.',
    ],
  ],
  under: [['Pe sub zid! Ei au sărit, tu ai gândit.', 'Under the wall! They jumped, you thought.']],
  kiss: [['Bară și gol! Bara e al doisprezecelea jucător.', 'Off the post and in! The post is the twelfth man.']],
  save: [
    [
      'A apărat, dar l-ai scos din casă. E un început.',
      'He saved it, but you got him out of the house. It’s a start.',
    ],
    [
      'Prea la mijloc. Portarul și-a făcut o fotografie cu ea.',
      'Too central. The keeper had his picture taken with it.',
    ],
    ['Ți-a citit gândul. Schimbă gândul.', 'He read your mind. Change your mind.'],
    [
      'Bună lovitură. Mai bun el. Se întâmplă, și mie mi s-a întâmplat.',
      'Good strike. He was better. It happens, it’s happened to me.',
    ],
  ],
  wall: [
    ['Ai dat în zid. Și zidul are familie, Ilie.', 'You hit the wall. That wall has a family, Ilie.'],
    [
      'În zid. Ori pe lângă, ori pe deasupra. Prin el, nu.',
      'Into the wall. Around it or over it. Never through it.',
    ],
    ['Săracul om, abia ieșise din tură. Ridică mingea.', 'Poor man, he’d just come off his shift. Lift the ball.'],
  ],
  over: [
    [
      'La etajul patru stă o doamnă. O să ne-o arunce ea înapoi.',
      'There’s a lady on the fourth floor. She’ll throw it back.',
    ],
    ['Peste. Te-ai lăsat pe spate. Capul pe minge!', 'Over. You leaned back. Head over the ball!'],
    ['Asta a plecat cu CFR-ul. Mai ușor din gleznă.', 'That one left by rail. Easier with the ankle.'],
  ],
  wide: [
    ['Pe lângă. Poarta are doi stâlpi, alege unul.', 'Wide. The goal has two posts, choose one.'],
    ['Aproape. La „aproape” nu dă nimeni puncte.', 'Close. Nobody gives points for close.'],
  ],
  post: [
    ['Bară! Se aude până la Gara de Nord.', 'The post! They heard that at the North Station.'],
    [
      'Bara! Un deget mai la stânga și îți făceau statuie.',
      'The woodwork! A finger to the left and they’d build you a statue.',
    ],
  ],
  short: [
    [
      'Asta a fost pasă la portar. Lovește, nu mângâia!',
      'That was a pass to the keeper. Hit it, don’t stroke it!',
    ],
  ],
  mine: [
    ['Rândul meu. Trei pași și o părere.', 'My turn. Three steps and an opinion.'],
    ['Acum eu. Uită-te la gleznă, nu la minge.', 'Now me. Watch the ankle, not the ball.'],
    ['Să vedem dacă mai știu.', 'Let’s see if I still remember how.'],
    [
      'Asta o dau cu exteriorul, să nu te plictisești.',
      'This one with the outside of the foot, so you won’t be bored.',
    ],
    ['De aici îmi place cel mai mult.', 'This is my favourite spot.'],
  ],
  scored: [
    ['Așa.', 'Like that.'],
    ['Nu-i supărare. Portarul e băiat bun.', 'No hard feelings. The keeper’s a good lad.'],
    [
      'Și a fost cu stângul cel slab. Glumesc, n-am drept.',
      'And that was the weak left. I’m joking, there’s no right.',
    ],
    ['Vezi? N-am dat tare.', 'See? I didn’t hit it hard.'],
  ],
  missed: [
    [
      'Nu spui nimănui. Rămâne între noi și patru blocuri.',
      'You tell no one. It stays between us and four blocks of flats.',
    ],
    ['Eh! Asta mai trebuie repetată. O sută de ori.', 'Eh! That needs another go. A hundred, in fact.'],
    ['Bravo lui, a apărat. Mâine îl pun să alerge.', 'Good for him, he saved it. Tomorrow I’ll make him run.'],
  ],
  level: [
    [
      'Egal! Atunci încă una fiecare. Moarte subită, viață lungă.',
      'Level! One more each, then. Sudden death, long life.',
    ],
  ],
  won: [
    [
      'M-ai bătut, Ilie. Nu mi se întâmplă des. Bravo ție!',
      'You beat me, Ilie. That doesn’t happen often. Well done!',
    ],
  ],
  lost: [
    [
      'Azi eu, mâine tu. Mai stai o oră după antrenament. Eu așa am făcut.',
      'Me today, you tomorrow. Stay an hour after training. I always did.',
    ],
  ],
  lob: [
    [
      'De aici toată lumea centrează. Portarul știe asta. Uită-te unde stă.',
      'Everybody crosses from here. The keeper knows it. Look where he’s standing.',
    ],
  ],
  angle: [
    [
      'Ține minte unghiul ăsta. Într-o zi o să-mi trebuiască.',
      'Remember this angle. One day I’m going to need it.',
    ],
  ],
  lobShort: [['Prea scurt, a ajuns la ea. Mai lung și mai sus.', 'Too short, he got there. Longer and higher.']],
  lobLong: [
    [
      'Prea lung. Trebuie să cadă, Ilie, nu să plece în vacanță.',
      'Too long. It has to drop, Ilie, not go on holiday.',
    ],
  ],
  kids: [
    ['Nene, dă și nouă mingea!', 'Mister, give us the ball!'],
    ['Nenea Ilie, bate un gol!', 'Mister Ilie, score one!'],
    ['Goool! L-ai văzut? L-ai văzut?', 'Goal! Did you see it? Did you see it?'],
  ],
} as const satisfies Record<string, readonly Line[]>
export type Topic = keyof typeof lines
/** Said on a page, in front of the English text. */
export const quotes = {
  hello: [
    'Cinci lovituri tu, cinci eu. Cine pierde strânge plasa.',
    'Five kicks for you, five for me. Whoever loses takes down the net.',
  ],
  back: ['A venit și omul meu cu apa.', 'Here’s my man with the water.'],
  won: [
    'Mi-ai luat seara, Ilie. Dar ți-o dau cu plăcere.',
    'You’ve taken my evening, Ilie. But you’re welcome to it.',
  ],
  lost: ['Nu pleci supărat. Pleci antrenat.', 'You’re not leaving upset. You’re leaving trained.'],
  lobbed: ['Să nu spui nimănui unde l-ai văzut.', 'Don’t tell anyone where you saw that one.'],
  caught: [
    'Portarul a ajuns. Data viitoare să nu mai ajungă.',
    'The keeper got there. Next time, see that he doesn’t.',
  ],
} as const satisfies Record<string, Line>
const english = new Map<string, string>([...Object.values(lines).flat(), ...Object.values(quotes)])
/** Subtitle for a line of his, or of the kids, without the speaker. */
export const hagiEnglish = (text: string) => english.get(text)
export const quote = (key: keyof typeof quotes) => `„${quotes[key][0]}”`

/** Work through a topic before coming back to its first line. */
export class Voice {
  private readonly next: Partial<Record<Topic, number>> = {}
  who = ''
  text = ''
  english = ''
  left = 0
  /** Goes up with each line, so that a mouth can start on time. */
  count = 0
  say(topic: Topic, who = 'Hagi', index?: number) {
    const set = lines[topic]
    const i = index ?? this.next[topic] ?? 0
    this.next[topic] = i + 1
    const [ro, en] = set[i % set.length]
    this.who = who
    this.text = ro
    this.english = en
    this.left = 1.5 + ro.length * 0.052
    this.count++
  }
  get talking() {
    return this.left > 0.7
  }
  tick(dt: number) {
    if (this.left > 0) this.left -= dt
    if (this.left <= 0 && this.text) this.hush()
  }
  hush() {
    this.left = 0
    this.text = this.english = ''
  }
}
