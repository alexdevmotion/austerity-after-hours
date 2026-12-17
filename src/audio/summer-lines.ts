/** Original beach announcements.
 * Use the same spelling for the studio script, the PA and the subtitles. */
export const summerScript = {
  summerID: ['Radio Vacanța, Costinești! Salutare, plajă!', 'Radio Vacanța, Costinești! Hello, beach!'],
  summerLost: [
    'Cătălin din Brașov, te așteaptă gașca la Obelisc. Cine a găsit cheia?',
    'Cătălin from Brașov, your friends are waiting at the Obelisk. Who found the key?',
  ],
  summerFound: [
    'S-a găsit cheia! Cătălin, data viitoare o legi de slip!',
    'They found the key! Cătălin, tie it to your swim trunks next time!',
  ],
  summerCourt: ['La fileu mai lipsește un om. Cine intră în joc?', 'One more player needed at the net. Who’s in?'],
  summerDana: [
    'Pentru Dana, de la băiatul cu chitara albastră. Ultimul tren spre mare!',
    'For Dana, from the boy with the blue guitar. Last Train to the Sea!',
  ],
} as const

export const refrain = [
  ['♪ Ultimul tren spre mare!', '♪ Last train to the sea!'],
  ['♪ Două bilete la geam!', '♪ Two window seats!'],
  ['♪ Și noi, și noi alergam!', '♪ And we, we ran after it!'],
] as const

const translations = new Map<string, string>([...Object.values(summerScript), ...refrain])
export const summerEnglish = (text: string) => translations.get(text)
