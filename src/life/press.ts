import type { Sight } from './places.ts'

// Original summaries for the deliberately anachronistic newsstand. Dates
// belong to the events, and the handwritten notes to the fictional family.
export const editions = [
  {
    day: '21 decembrie',
    year: 1989,
    headline: 'Mitingul se întrerupe',
    column:
      'Nicolae Ceaușescu vorbește de la balconul Comitetului Central. Din mulțimea adusă în Piața Palatului se ridică un vuiet. Transmisia în direct se întrerupe.',
    note: 'Tata a lăsat volumul la maximum. Așa ne-am dat seama că era liniște și la vecini.',
    clue: 'The last televised rally. One day before the regime falls.',
    years: [1968, 1989, 1991],
  },
  {
    day: '20 mai',
    year: 1990,
    headline: 'Primele alegeri după Revoluție',
    column:
      'România își alege președintele. Ion Iliescu, candidatul Frontului Salvării Naționale, cîștigă din primul tur. Au mai candidat Radu Câmpeanu și Ion Rațiu.',
    note: 'Bunica s-a dus cu noaptea-n cap. Nici nu se deschisese școala. Își ținea buletinul cu amîndouă mîinile.',
    clue: 'The first May after December 1989.',
    years: [1990, 1992, 1996],
  },
  {
    day: '10 decembrie',
    year: 2000,
    headline: 'Iliescu și Vadim, în turul doi',
    column:
      'Ion Iliescu revine la Cotroceni. Corneliu Vadim Tudor, candidatul Partidului România Mare, a obținut o treime din voturile exprimate în turul al doilea.',
    note: 'Am scris rezultatul pe spatele unei cartele de telefon. Era ultima pe care o mai păstram.',
    clue: 'A new millennium on the calendar. Still paying in old lei.',
    years: [1996, 2004, 2000],
  },
  {
    day: '28 noiembrie',
    year: 2004,
    headline: 'Un nume nou pe buletin',
    column:
      'George „Gigi” Becali candidează pentru președinție din partea Partidului Noua Generație. Adrian Năstase și Traian Băsescu trec în turul al doilea.',
    note: 'S-a schimbat chioșcul. Acum vând și cartele de mobil. Vasile tot nu are să-mi dea rest.',
    clue: 'Four years after the Iliescu–Vadim runoff.',
    years: [2000, 2004, 2009],
  },
] as const

export const postcards: Record<Sight, { mark: string; caption: string; note: string }> = {
  press: {
    mark: 'Șos. Kiseleff',
    caption:
      'Casa Scînteii brought the printing plant, publishers and newspaper offices together under the same tower.',
    note: 'Cerneala se lua pe degete. Pe prima pagină nu era niciodată ceva de citit.',
  },
  arch: {
    mark: '1936',
    caption:
      'Petre Antonescu designed the permanent arch before the communist period. It outlived the banners hung along the avenue.',
    note: 'Ne-am fotografiat aici pe la șapte. Cînd am primit poza, aveam deja altă freză.',
  },
  committee: {
    mark: '21 XII 1989',
    caption:
      'From the Central Committee balcony, Nicolae Ceaușescu tried to continue the rally as the noise rose in the square below.',
    note: 'În poza asta se vede și fereastra la care stătea unchiul Mircea.',
  },
  concert: {
    mark: '1960',
    caption:
      'Behind the curved roof of Sala Palatului, the same auditorium hosted films, concerts and Party congresses.',
    note: 'Pentru concert mi-a dat mama rochia ei. Pentru congres ne-au dat liber o oră.',
  },
  hotel: {
    mark: 'V 1971',
    caption:
      'The Intercontinental opened in May 1971. Its repeated balcony curves turned the hotel into a meeting point you could spot blocks away.',
    note: 'Ne vedem la Inter, zicea el. Aveam bani doar de două bilete de tramvai.',
  },
  theatre: {
    mark: '20 XII 1973',
    caption:
      'The new National Theatre opened with three halls. Its first night shared a calendar date with Ignat.',
    note: 'Am așteptat pînă au stins luminile. Actrița din piesă a ieșit pe altă ușă.',
  },
  unirea: {
    mark: '1976',
    caption:
      'Unirea offered several floors of departments and services under one roof. The shop windows promised more than households could reliably buy.',
    note: 'M-am dat de trei ori cu scara rulantă. Nu ne-am întors cu nimic acasă.',
  },
  village: {
    mark: '20 XII',
    caption:
      'For Ignat, families gathered in the courtyard. People who helped were offered pomana porcului, a hot meal often served with mămăligă.',
    note: 'Bunica m-a pus să număr farfuriile. Întotdeauna scotea una în plus.',
  },
}
