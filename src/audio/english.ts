import story from './story-lines.json' with { type: 'json' }
import voices from './voices.json' with { type: 'json' }
import bulletins from './bulletins.json' with { type: 'json' }
import airwaves from './airwaves.json' with { type: 'json' }
import recorder from './recorder-lines.json' with { type: 'json' }
import metro from './metro-lines.json' with { type: 'json' }
import peco from './peco-lines.json' with { type: 'json' }
import nina from './nina-lines.json' with { type: 'json' }
import { calls } from './mountain/lines.ts'
import { hagiEnglish } from '../legends/hagi/lines.ts'
import { nadiaEnglish } from '../legends/nadia/lines.ts'
import { paceLines } from '../carpati/notes.ts'
import { queueEnglish } from './queue-lines.ts'
import { summerEnglish } from './summer-lines.ts'
import { draculaEnglish } from '../legends/dracula/script.ts'
import { pileEnglish } from '../pile/lines.ts'
import { wreckEnglish } from '../litoral/epava/lines.ts'

/** English for everything said in Romanian. Recorded lines are listed by
 * clip, so the compiler reports a new recording without a subtitle. */
type Script<T> = Record<keyof T, string>

const campaign: Script<typeof story> = {
  storyBrief: 'Ilie, put Channel 0 on. We’re on TV! They say we’ve got hot water.',
  storyMeter:
    'Nine hundred and seventy-two cubic metres, Ilie. And I’m washing out of a coffee pot. Get the meter from under the stairs!',
  storyLoad: 'Look at that, it’s still turning! And it isn’t even connected to a pipe.',
  storyEscape: 'Put it in third. In second, Auntie Anica could catch us on foot.',
  storyAlex:
    'I’m at Victoriei. Bring me the serial number. I’ve got the list from the notice board, and the list that never makes the notice board.',
  storyNicu:
    'Congratulations, Ilie. Your block has a swimming pool. The pool is in Primăverii. Your block just gets the bill.',
  storyEvade: 'I’ve run you a cable to the TV station. Watch out, they’ve run a van up behind you.',
  storyPetition:
    'We need everyone’s consent to broadcast. Go home and see Anica. She runs the block’s group chat. On the pipes.',
  storyTower:
    'On one you’ve got the Party meeting. On two, the changing room. On three you can see who’s swimming in your water.',
  storyHold: 'Good evening. I’m Ilie from number 16. Would whoever is in my water please get out.',
  storyGate:
    'The whole block is out on the balconies! Get to the dispatch office, Ilie. The water’s still running their way.',
  storyLift: 'First floor, Allocations. If anyone asks, you had an appointment when you got past me.',
  storyDesk: 'See, it says “select all”. I thought that was for deleting, so I never dared.',
  storyFree: 'It’s here, love! I’m hanging up before it runs out.',
  storyBlock: 'We’ve got water! And there’s somebody at the door for you. From entrance A. With a towel.',
  storyRetry: 'We’ve had a whip-round for the fine. Come on, Ilie, one more time!',
  storyAir0: 'For technical reasons, the Central Committee is meeting in swimwear.',
  storyAir1: 'The one in the rubber ring is ours! He’s the one who read our meters!',
  storyAir2: 'Hang on, I’ll turn it up. You can hear people banging on the pipes as far as Titan.',
  storyHeat0: 'All clear, they’ve gone. Somebody turn the stairwell light off.',
  storyHeat1: 'One star. The lady on the second floor has put you on her list.',
  storyHeat2: 'Two stars. You’ve disturbed a director on his lunch break.',
  storyHeat3: 'Three stars! They’re sending vans. At your expense, obviously.',
  storyHeat4: 'Four stars! Every light bulb in the Ministry just came on.',
  storyHeat5: 'Five stars. Now you’re in the parents’ group chat as well.',
}

// The queue keeps its own script next to the rules for taking turns.
const street: Script<Omit<typeof voices, `line${number}`>> = {
  marchLink: 'This is Radio Plan. For the top workers at the Red Works, the Second Shift March!',
  popLink: 'Light music from Studio Four. The band Unda Scurtă, with The Last Tram.',
  folkLink: 'The folk band of the Trade Union House of Culture. The Obor Sârba.',
  anthemLink: 'From the choir of the 23 August Works: The Plan on the Loudspeaker!',
  tvJournal: 'Good evening, dear viewers! We begin with the news.',
  tvReport: 'At the 23 August Works, the plan was fulfilled ahead of schedule.',
  tvSavings: 'In the capital, every block of flats is making significant energy savings.',
  tvNight: 'Coming up, a report from the night shift.',
  tvWeather: 'Tonight in the south, cloudy skies and light snow.',
  tvClose: 'That is the end of today’s programme. We wish you good night!',
  lastInLine: 'What time are they bringing the milk?',
  bottles: 'I’m behind the gentleman with the bottles.',
  bag: 'There’s someone ahead of me. They left their bag.',
  ration: 'Comrade, will you hold my place too?',
  paperBag: 'You wouldn’t have a spare bag, would you?',
  arrival: 'What are they selling here? Has the lorry come?',
  change: 'Could you change a hundred for me?',
  biscuit: 'Sweets instead of change. As usual.',
  coffee: 'Two coffees, if you’ve any left.',
  tray: 'And some to take home, please.',
  punchClock: 'Don’t forget to clock out!',
  lathe: 'Somebody’s asking for you at the gate, Sandu!',
  bus: 'Come on, we’ll miss the shift bus!',
  clay: 'Two more plates, please!',
  polenta: 'Come and eat while the mămăligă’s hot!',
  ticket: 'What number are you, comrade?',
  fileCopy: 'I needed a copy as well? Nobody told me.',
  shopCrate: 'That was the last crate. Have you got any change?',
  shopCoupons: 'Your ration card, please. Next delivery is after the second shift.',
  shopNeighbour:
    'I’m queueing for the lady on the fourth floor too. Would you bring me a loaf, a bottle of milk and an orange?',
  shopPeas: 'Three shelves of Bârlad mustard. There are peas in the back. Those I can sell you without a card.',
  shopForeman:
    'Inspection or the press? Six good parts earns you a bonus. I’ve no idea what they’ve sent us today.',
  shopCakes: 'I made the amandine cakes today. If you want coffee, I’ve only got the substitute.',
  shopTools: 'Keep the kit in the boot. When you’re short of time, it’ll get you out of trouble.',
  shopWelcome:
    'I’ve invited everyone for Ignat. Petre’s gone for firewood. Have you decided what we do about the pig?',
  shopGuests: 'Don’t keep people waiting. There are more plates on the table.',
  shopPlates: 'Go on, take our guests their plates. Look, two of them are for you.',
  shopLoaves: 'For a bottle of oil I’ll give you two loaves, from our own oven.',
  visit0: 'Mind you don’t spill any. It’ll be ice by tonight.',
  visit1: 'When you’ve got everything, bring me the bag!',
  visit2: 'Thank you, dear! Wait, let me give you your fare.',
  visit3: 'Have another piece, so you can’t say we forgot you.',
  visit4: 'Come and eat! I’ve set a plate for you too.',
  guest0: 'Good health to you, children!',
  guest1: 'I’ve kept a plate for Grandma as well.',
  guest2: 'Now you sit down too. The mămăligă’s getting cold!',
  aptDark:
    'I’ve put on another jumper. The radiator’s still cold. If you’ve a portion left over, knock on my door.',
  aptStairs: 'Is that you, Ilie? Mind your step. Nobody ever came to change the bulb on the stairs.',
  aptThanks: 'Bless you, Ilie. I’ve put two oranges on your plate. Off you go, the programme’s starting!',
  phoneEmptySold: 'The milk’s gone, and so are the oranges. We’ve plenty of peas.',
  phoneEmptyFruit: 'The milk’s gone. There are still oranges at the stall. We’ve plenty of peas.',
  phoneMilkSold: 'I’ve got milk and bread if you come now. The oranges are gone. We’ve plenty of peas.',
  phoneMilkFruit: 'I’ve got milk and bread if you come now. There are still oranges at the stall. Plenty of peas.',
}

const notices: Script<typeof bulletins> = {
  queue: 'The queue at desk two has been abolished. It is now at desk one.',
  water: 'Hot water was supplied in Sector Six. Unfortunately, you were at work.',
  train: 'The train from Constanța is arriving on track three. Yesterday’s.',
  market: 'Trade is free at Obor market. All you need is a permit.',
  protest: 'To protest in Victoriei Square, you need the signature of those concerned.',
  parking: 'A parking space has come free in Bucharest. We withdraw this announcement.',
  collision: 'You have hit public property. It is now yours. The bill will follow.',
  speeding: 'You have exceeded the speed limit in Bucharest. Please tell us where you managed it.',
  petition: 'Your horn has been registered as a petition. We will reply within thirty days.',
  runner: 'Would the citizen who is running please state what is on sale, and where.',
  municipal: 'City hall vehicles may also be used for official business.',
  lost: 'Would the owner of the Lăstun please collect the car from lost property.',
  sport: 'To everyone on the waiting list for a Dacia Sport, we wish you good health. You will need it.',
  russian: 'A Lada took the bend sideways. The Ministry has declared it a straight road.',
  french: 'The comrade with the French car has left the engine in the boot.',
  delegation: 'Attention, the delegation is passing. Please simulate prosperity.',
  indicator: 'Indicators are included in the price of the car. For those in the know.',
  tractor: 'The imported sports car has been registered as a tractor. Otherwise we miss the plan.',
}

const pirate: Script<typeof airwaves> = {
  pa0: 'Comrades, stop banging on the pipes! You are disturbing the broadcast of the Party meeting.',
  pa1: 'Citizens, turn off your lights. Sector Six is entering quarantine.',
  pa2: 'Attention, comrades! Any initiative must be declared at counter two.',
  pa3: 'Traffic is suspended in Cotroceni. Old permits are no longer valid.',
  pa4: 'Yellow Dacia! Pull over! Switch off your engine!',
  pa5: 'The broadcast has been interrupted. Stay in your homes!',
  left: 'Attention, roadblock! It’s clear on the left.',
  right: 'Attention, roadblock! It’s clear on the right.',
  chase: 'Attention, all units! The suspect has overtaken the official motorcade!',
  press: 'A piece of lead type has gone missing. Whoever finds it is asked not to form words.',
  power: 'Attention, the power is back on. As soon as we find out who did it, we’ll cut it.',
  video: 'The film was dubbed by one person. The investigation is led by six.',
  taxi: 'Attention, all cars! A taxi driver gave change. I repeat, gave change.',
  rally: 'You finished the race ahead of schedule. Next year you run it twice.',
  balcony: 'This is Radio Eighty-nine point nine, live from the balcony. For as long as the extension lead holds.',
  digits: 'Message for Ilie. One, nine, eight, nine. They never changed the door code.',
  orbit: 'The orbital station reports a queue at the grocer’s. Shall we hold you a place?',
  future: 'Zero. Two. One. They’re handing out the future at entrance three. Bring jars.',
  jammer: 'To the comrade at the jamming station: your microphone is on. You have a lovely voice.',
  moon: 'The flight to the Moon is cancelled. The building manager has gone off with the stamp.',
  lift: 'We’ve picked up a signal from the year three thousand. The lift still doesn’t work.',
  wedding: 'Ilie, don’t wipe the tape! The building manager’s wedding is on it, after the credits.',
}

const archive: Script<typeof recorder> = {
  cneIdent: 'Hi, I’m Mihai Radu. I have no heroes, I don’t want saving, and you’re watching Ce Ne Enervează.',
  cneOrder: 'What is this shambles?',
  cneWires: 'All of Romania today is held together with wire. It knocks, it rattles.',
  cneNorth: 'We can’t be Nordic.',
  cneYear: 'Next year won’t be simple for Romania either.',
  cneDacia: 'By the way, Denmark used to be called Dacia. Aha! Logical.',
  cneMoney: 'The money. You want the money?',
  cneOfficials: 'And who are these clowns? They’re Masonic puppets, that’s what they are.',
  cneExact: 'Exactly!',
  cneQueue: 'Can I help you? No, just looking.',
  cneBananas: 'You there, do you like bananas? Do you like jeans?',
  cneWhistle: 'We must be careful! Danger!',
  cneCrawl: 'We’re not launching anywhere. Looks like we’ll crawl, and that’s it.',
  cneStability: 'Romania needs stability and results when it’s hard, not a circus.',
  cneRefusal: 'I don’t want to!',
  cneMorning: 'Greetings, patriots of the Romanian people! Are you awake?',
  cneCourt: 'Oh, you’re appealing! There’s paper in the toilet. Write it on that. Legibly, yes?',
  cneRoad: 'Move along, please!',
  cneDark: 'You can’t live here any more, that’s clear.',
  cneBrave: 'Seriously? They don’t know who they’re messing with.',
  cneSuccess: 'That’s what I’m talking about!',
  cneSociety: 'Society has changed.',
  cneHorses: 'Did you come with the horses?',
  cneNoLaunch: 'We’re still on the ox cart, dragging a boat over dry land.',
  cneGovernment: 'Oh, and here comes another crap government.',
  cneDazed: 'Man, I’m speechless.',
  cneBeach: 'The holidays are here!',
  cneFuel: 'But my heart broke for the petrol station owners.',
  cneInspect: 'Do you like how it looks?',
  cneReprise: 'Are you mad? That’s exactly what I was doing!',
  cneArmy: '…the army, Mr Georgescu?',
  cneDisaster: 'Let’s not forget who we are. We’re disasters, man!',
  cneApology: 'I apologise to the gentlemen of the police.',
  cneCredit: 'Can’t keep up with your payments? We have the solution! Call us with confidence! Eternity Ltd.',
  cneQuestion: 'Now for the red question. Who are we?',
  cneYes: 'You’ve got the idea. Yes!',
  cneExplosions: 'Several explosions this morning… could, could be seen.',
  cneTruth: 'You know what the truth is? The best lie is the truth, gentlemen!',
  cneBlessing: 'It’s bearing fruit! God bless, God bless!',
  cneAddress: 'Dear comrades, friends, citizens!',
  cneKeepGoing: 'What matters is to get past these things and carry on, with the greater good in mind.',
  cneReview: 'I can’t give you any more details.',
  cneLost: 'Well, where are we, man? Where are we?',
  cneTrouble: 'They’ve opened a criminal case, from what I gather.',
  cneHeart: 'Stop! Break time, my heart’s going like a bass drum!',
  cneCow: 'We have a cow. God help us!',
  cneRage: 'You wretches! You mongrels!',
  cneMinister: 'Boy, was I stupid when I was a minister!',
  cneFormula: 'The formula is a simple one.',
  cneRise: 'Not awake yet? Then wake up already! What are you doing?',
  cneGeorgescu: '', // already in English
  cnePride: 'That’s what Romania can do.',
  cneHoliday: 'Because over the holidays, Romanians eat between seven and nine million cozonac loaves.',
  cneGuilty: 'Well, are you stupid? I think so.',
  cneDenim: 'We like jeans and bananas!',
  cneGrill: 'Once the barbecue smoke clears, where do we want to end up?',
  cneEuro: 'Look, they’re trying to pull euros out of my pocket!',
  cneCourage: 'Man, I’m making a fool of myself, people can see me!',
}

const underground: Script<typeof metro> = {
  m2Close: 'Attention, the doors are closing!',
  m2CloseB: 'Attention, the doors are closing!',
  m2Pipera: 'This train is for Pipera.',
  m2Imgb: 'This train is for Depoul I.M.G.B.',
  m2Line: 'Comrade passengers, please stay behind the solid line.',
  m2Next0: 'The next stop is Piața Unirii II.',
  m2Next1: 'The next stop is Universitate.',
  m2Next2: 'The next stop is Piața Romană.',
  m2Next3: 'The next stop is Piața Victoriei.',
  m2At0: 'This is Piața Unirii II.',
  m2At1: 'This is Universitate.',
  m2At2: 'This is Piața Romană.',
  m2At3: 'This is Piața Victoriei.',
  m2Owner0A: 'I left without my lunch tin again.',
  m2Owner0B: 'Lucky you came before the lunch break!',
  m2Owner1A: 'It works! Hold it with the aerial towards the window.',
  m2Owner1B: 'You’ll hear the stadium filling up.',
  m2Owner2A: 'I thought I’d lost the milk and the bottles.',
  m2Owner2B: 'I’d have made you queue with me!',
  m2Owner3A: 'On our platform, every suitcase looks the same.',
  m2Owner3B: 'I tied this one with wool from home.',
}

const pumps: Script<typeof peco> = {
  pecoLast: 'Who’s last in line?',
  pecoAfter: 'You’re behind me, madam!',
  pecoSunday: 'Is it odd or even number plates this Sunday?',
  pecoForward: 'Pull forward a little!',
  pecoCoupon: 'Petrol coupon, please!',
  pecoRoad: 'Safe journey!',
}

const cable: Script<typeof calls> = {
  passThree: 'Three!',
  passTwo: 'Two!',
  passOne: 'One!',
  passUp: 'The cable car for Bâlea Lac is leaving. Hold the rail, please.',
  passDown: 'We’re going down to Bâlea Cascadă. Stand clear of the doors, please.',
  passTop: 'Bâlea Lac. Don’t leave your luggage in the cabin.',
  passBottom: 'Bâlea Cascadă. Get off on the platform side.',
}
const pace: Script<typeof paceLines> = {
  passLeftShort: 'Short left.',
  passRightShort: 'Short right.',
  passLeftLong: 'Long left.',
  passRising: 'Climbing, long left.',
  passRightCloses: 'Right, tightens.',
  passDam: 'Over the dam, wide left.',
  passRightOpen: 'Wide right.',
  passLeftTight: 'Tight left.',
  passRightLong: 'Long right.',
  passRightTight: 'Tight right.',
  passLeftCloses: 'Left, tightens.',
  passLongOpen: 'Long right, opens.',
  passLeftOpen: 'Wide left.',
  passTunnel: 'Tunnel ahead.',
  passPortal: 'Right at the exit.',
  passSummit: 'Bâlea Lac. Straight on.',
  passDownhill: 'Downhill, easy right.',
  passBrakeLeft: 'Brake, hairpin left.',
  passBrakeRight: 'Brake, hairpin right.',
  passKeepLeft: 'Hairpin left.',
  passKeepRight: 'Hairpin right.',
  passLeftEasy: 'Easy left.',
  passRightEasy: 'Easy right.',
  passLower: 'Bâlea Cascadă.',
  passVillage: 'Through the village, straight on.',
  passFinish: 'Finish line!',
}

/** Subtitled lines and printed papers without a clip name of their own. */
const written: Record<string, string> = {
  // The campaign's papers and panels
  'Am făcut contestație în aplicație. Mi-au trimis o poză cu robinetul deschis. Al lor.':
    'I appealed in the app. They sent me a photo of a running tap. Theirs.',
  'Vezi unde apare seria de pe apometru. Prima coloană e cine consumă. Cine plătește scrie pe verso.':
    'Find the serial number from your meter. The first column is who uses the water. Who pays is on the back.',
  'Aici au spălat vasele. Mai uită-te la ultimele două cifre.':
    'That’s where they did the dishes. Look at the last two digits again.',
  'Aici se spală uniformele. Verifică seria, nu culoarea.':
    'That’s where the uniforms get washed. Check the number, not the colour.',
  'Ăștia vor semnătură electronică. La noi, cine e de acord bate în țeavă. Hai, dă semnalul!':
    'They want an electronic signature. Here, if you agree, you bang on the pipe. Go on, give the signal!',
  'A semnat și nea Gică. El a scos caloriferul în martie. Tot i-a venit de plată în aprilie.':
    'Old Gică has signed too. He took his radiator out in March. He still got a heating bill in April.',
  'Mai e unu’ deasupra. A zis că nu se bagă în politică. Zi-i că-i pentru baie.':
    'There’s one more upstairs. He says he stays out of politics. Tell him it’s about his bath.',
  'Ai chemat liftul. Mai încearcă o dată.': 'You’ve called the lift. Try again.',
  'Apa din bazin ajunge pentru un bloc întreg. Sau, dacă nu țineți morțiș să vă opăriți, pentru tot Bucureștiul.':
    'There’s enough water in the pool for one whole block. Or, if you don’t insist on scalding yourselves, for all of Bucharest.',
  'Canal 0 cere acordul tuturor celor filmați. Blocul semnează. Bazinul n-a fost întrebat.':
    'Channel 0 needs the consent of everyone on camera. The block signs. Nobody asked the pool.',
  'Consumă: Primăverii. Plătește: Scara B, ap. 16. Motivare: are apometru.':
    'Used by: Primăverii. Paid by: Scara B, No. 16. Grounds: has a meter.',
  'Fapta: apă caldă. Martori: tot blocul. N-a văzut nimeni nimic.':
    'Offence: hot water. Witnesses: the whole block. Nobody saw anything.',
  'Fapta: aceeași. Formularul s-a scumpit.': 'Offence: the same. The form has gone up in price.',
  'Fapta se cunoaște. Veniți cu pixul dumneavoastră.': 'Offence: as known. Please bring your own pen.',
  'S-a dat apă la toată lumea. Semnătura a fost refăcută.':
    'The water is on for everyone. The signature has been redone, legibly.',
  'S-a dat apă la toată lumea. Rugăm locatarii să nu facă baie toți deodată.':
    'The water is on for everyone. Residents are kindly asked not to bathe all at once.',
  'Apă caldă numai la scara B. Musafirii cu prosop așteaptă la scara A.':
    'Hot water at Scara B only. Visitors with towels wait at Scara A.',
  // Street jobs
  'Să nu derulezi, Ilie. Pe primele minute sunt desene. După ele e lista de scutiri.':
    'Don’t fast-forward, Ilie. The first few minutes are cartoons. After that comes the list of exemptions.',
  'Prima clientă are o plasă de rafie. Claxonează când ai oprit, altfel urcă în tramvai.':
    'Your first passenger has a raffia bag. Honk when you’ve stopped, or she’ll take the tram.',
  'Avem un timp oficial. A fost publicat ieri. Cursa începe azi.':
    'We have an official time. It was published yesterday. The race starts today.',
  'S-au băgat portocale! Vă rugăm să păstrați ordinea din 1986.':
    'Oranges are in! Please queue in the same order as in 1986.',
  'Să trăiți, domnule ministru! V-am adus covorul. Trotoarul e la licitație.':
    'At your service, Minister! We’ve brought your carpet. The pavement is out to tender.',
  'Ai prins tot. Și când a zis „opriți camera”. Mai ales atunci.':
    'You got everything. Even when he said “turn off the camera”. Especially then.',
  'Am dat caseta din mână în mână. Acum du-i pe băieți la plimbare!':
    'We passed the tape from hand to hand. Now take the boys for a drive!',
  'Au ajuns toți. Banii de benzină sunt sub preș. Și-un borcan de zacuscă.':
    'Everyone got home. The petrol money’s under the doormat. So is a jar of zacuscă.',
  'La ultima stație de tramvai, te rog. Am o foaie pentru Ilie. Pe tine cum te cheamă?':
    'The last tram stop, please. I’ve got a page for Ilie. What’s your name?',
  'Sunt de la gaze. Mergem la Obor. Vă rog să nu fumați, nici mașina.':
    'I’m from the gas company. We’re going to Obor. No smoking, please, and that includes the car.',
  'La Universitate, maică. Am prins loc la ouă. Să nu te iei după semafor, e de anul trecut.':
    'Universitate, dear. I’ve got a place in the queue for eggs. Never mind the traffic light, it’s last year’s.',
  'Fiul ministrului are aurul. Eu am cheile de la garaj. Facem schimb?':
    'The minister’s son has the gold. I have the keys to the garage. Shall we swap?',
  'Prima copie e la mine. Ai grijă la curba de după pasaj!':
    'I’ve got the first copy. Careful on the bend after the underpass!',
  'Tasta cu Ă se bloca. Așa a recunoscut tata mașina lui în poza din dosar.':
    'The Ă key used to stick. That’s how Dad recognised his typewriter in the photo in his file.',
  'S-a aprins scara! La șapte aștepta o femeie cu două sacoșe. I-am trimis liftul.':
    'The stairwell’s lit! On seven there was a woman waiting with two shopping bags. I sent her the lift.',
  'S-a blocat banda la discurs. Peste el tragem filmul.':
    'The tape jammed at the speech. We’re recording the film over it.',
  // After the ending
  'Lasă și ușa deschisă, mamă, să se încălzească și pe hol.':
    'Leave the door open too, love, so the landing warms up.',
  'Au dat drumul și la fântâni. Mâine vin cu covorul.':
    'They’ve turned the fountains on too. Tomorrow I’m bringing the rug down to wash.',
  'E caldă până-n Militari! Să vezi acum ce ne vine la întreținere.':
    'It’s hot all the way to Militari! Just wait till you see the bill.',
  'E de la cofetăria de peste drum. Mănânc-o tu, că eu n-am voie!':
    'It’s from the cake shop over the road. You have it, I’m not allowed!',
  // The mountains, the coast and Dad’s Dacia
  'O iei pe potecă de la cabană. Să-mi dai de veste când îi găsești!':
    'Take the path from the chalet. Let me know when you find them!',
  'Bine că ne-ai găsit! Anunță-l pe Aurel la cabană, noi venim încet.':
    'Thank goodness you found us! Tell Aurel at the chalet. We’ll come down slowly.',
  'Să-i spui lui Aurel să-mi trimită și burdufurile goale.': 'Tell Aurel to send me back the empty cheese skins.',
  // The road over the Bârgău
  'Lemnul bun pleacă la export. Nouă ne rămâne rumegușul, și ăla pe cartelă.':
    'The good timber goes for export. We get the sawdust, and even that is rationed.',
  'De la hotel mi-au cerut scânduri de doi metri, cu capac. N-am întrebat.':
    'The hotel ordered two-metre planks, with a lid. I didn’t ask.',
  'Drujba e la reparat din ’84. Toporul nu cere piese.':
    'The chainsaw has been in for repair since ’84. An axe needs no spare parts.',
  'Am declarat treizeci de oi. Una-i lup, da’ la recensământ a zis și el „bee”.':
    'I declared thirty sheep. One is a wolf, but he said “baa” for the census like the rest.',
  'De câine să nu te temi. Te vrea doar la numărătoare.':
    'Don’t be afraid of the dog. He only wants you for the head count.',
  'Când coboară ceața, oile se strâng singure. Domnul de sus zice că numai se uită.':
    'When the mist comes down the sheep huddle up by themselves. The gentleman up there says he only looks.',
  'Hribii îi predau la cooperativă. Pe ăia roșii îi țin pentru control.':
    'The ceps go to the co-operative. The red ones I keep for the inspectors.',
  'Usturoi am, da’ nu-i de vânzare. Pe aici ține loc de valută.':
    'I do have garlic, but it’s not for sale. Round here it passes for hard currency.',
  'Dacă vezi un domn cu pelerină, să nu-i spui că m-ai văzut cu usturoi.':
    'If you see a gentleman in a cape, don’t tell him you saw me with garlic.',
  'Nu claxona, că el n-a dat examen la semne.': 'Don’t honk. He never sat the road sign exam.',
  'Un cal-putere, și nici ăla pe benzină. La mine nu se aplică duminica fără soț.':
    'One horsepower, and not even on petrol. The odd-numbered Sunday ban doesn’t apply to me.',
  'Lada aia lungă? Pentru hotel. Mi-au zis să nu mă uit înapoi.':
    'That long crate? For the hotel. They told me not to look back.',
  'Tovarășe, plaja e a tuturor. Prosopul e al meu!': 'Comrade, the beach belongs to everyone. The towel is mine!',
  'Să trăiești! Ține sticla, măcar atâta să se întoarcă la popor.':
    'Cheers! Keep the bottle. At least that much should go back to the people.',
  'S-o stăpâniți sănătoși! Să-i spui lui taică-tău că e roșie, cum și-a dorit.':
    'Drive it in good health! Tell your dad it’s red, just as he wanted.',
  'E roșie, măi Ilie. Cum am trecut pe cerere.': 'It’s red, Ilie, my boy. Just like I put on the form.',
  'Am păstrat și ziarul, să știi.': 'I kept the newspaper too, you know.',
  'Stai puțin. Hai și tu în poză!': 'Wait a second. Come and get in the picture!',
  // Radio Plan
  'Hai, tovarăși, la uzină! Zi de zi muncim cu spor.':
    'Come on, comrades, to the works! Day by day we toil with zeal.',
  'Când se stinge iar lumina, planul crește-n difuzor!':
    'When the lights go out again, the plan grows on the loudspeaker!',
  // Ghișeul Unic and APROZAR
  'Pentru a dovedi că existați, vă rugăm să vă prezentați personal.':
    'To prove that you exist, please attend in person.',
  'Se dă câte unul de persoană. Șina se aduce de acasă.': 'One per person. Bring your own binding strip.',
  'Se adeverește că titularul a fost văzut personal. De două ori.':
    'We certify that the holder has been seen in person. Twice.',
  'Bananele sunt pe drum. Persoanele care le așteaptă din 1986 au prioritate.':
    'The bananas are on their way. Priority goes to those waiting since 1986.',
  'În caz de pierdere, prezentați în original documentul pierdut.':
    'In case of loss, please present the original of the lost document.',
  // The five missing pages
  'ANEXA 1   /   Din 1983, bunicul își declara mașina de scris la Miliție. Azi declarăm tastatura. Formularul acceptă numai litere de mână.':
    'From 1983, Grandpa had to register his typewriter with the Miliția. Today we register our keyboards. The form only accepts handwriting.',
  'ANEXA 2   /   La opt se stingea lumina. Mama urca șapte etaje cu sacoșele. În tabelul de la partid, blocul nostru economisise un lift întreg.':
    'At eight the lights went out. Mum climbed seven floors with the shopping. In the Party’s figures, our block had saved an entire lift.',
  'ANEXA 3   /   După film n-a oprit nimeni videoul. Sub generic, un funcționar dicta lista celor scutiți de la plata apei calde. La litera P a zis „tot Partidul”.':
    'Nobody stopped the video after the film. Under the credits, a clerk was dictating the names of everyone exempt from paying for hot water. At the letter P he said “the entire Party”.',
  'ANEXA 4   /   Șoferul ultimei curse a păstrat foaia de parcurs. Când autobuzele n-au mai venit, motorina lor pleca la coloana oficială.':
    'The driver of the last night bus kept his log. When the buses stopped coming, their diesel was going to the official motorcade.',
  'ANEXA 5   /   Raliul avea un singur concurent înscris. Fiul ministrului. Pe spatele diplomei am găsit tabelul cu mașinile de protocol.':
    'The rally had one registered driver. The minister’s son. On the back of his diploma I found the list of official cars.',
  // The nine tapes
  'În fiecare joi puneam aceleași șase numere. Etajul, scara, apartamentul și cele trei zile în care venea apa caldă. Anul ăsta joc doar trei.':
    'Every Thursday I played the same six numbers. The floor, the entrance, the flat and the three days we had hot water. This year I’m only playing three.',
  'Cafeaua avea înlocuitor. Zahărul avea înlocuitor. Directorul n-avea. Ia dă trei claxoane scurte la APROZAR, să vezi ce-a sosit.':
    'Coffee had a substitute. Sugar had a substitute. The director had none. Give three short honks at the APROZAR and see what’s come in.',
  'Pe televizor, un pește de sticlă. Sub el, mileul. Sub mileu, antena pe care-am întors-o spre bulgari. La televizorul plat nu mai stă nici adevărul drept.':
    'On top of the TV, a glass fish. Under it, the doily. Under the doily, the aerial I’d turned towards the Bulgarians. On a flat screen, not even the truth stands up.',
  'Mi-au furat mașina de scris. La Miliție mi-au zis să anunț în scris. Am întrebat cu ce.':
    'They stole my typewriter. The Miliția told me to report it in writing. I asked them with what.',
  'Când au venit cu tabelele, am trecut toți vecinii la întreținere. Și pe cei plecați. Să nu le ia casa cât lipseau.':
    'When they came round with their lists, I put every neighbour down for the bills. Even those who’d left. So nobody could take their homes while they were away.',
  'În vitrină aveam o singură sticlă. Veneau copiii să-i citească eticheta. Acum am și eu vitrină pe net. Livrăm în trei cincinale.':
    'We had one bottle in the window. Children came just to read the label. Now I’ve got a shop window online. We deliver in three five-year plans.',
  'Țineam loc la coadă cu butelia. Într-o dimineață am găsit-o cu un bilet legat de mâner. „Plec la schimbul doi. Ține-mi și mie.”':
    'I used to hold my place in the queue with a gas cylinder. One morning I found a note tied to its handle. “Off to the second shift. Hold mine too.”',
  'Am derulat până la capăt. În geamul autobuzului se vede operatorul. Era mama. A ținut camera pornită când toți credeau că s-a terminat.':
    'I ran it to the very end. You can see who’s filming in the bus window. It was my mother. She kept the camera running when everyone thought it was over.',
  'Mara, dacă vezi asta, înseamnă că n-au șters tot. M-au pus să filmez un bloc gol. Atunci am bătut din palme. Și uite câte ferestre s-au aprins.':
    'Mara, if you’re seeing this, they didn’t erase everything. They had me film an empty block. So I clapped my hands. And look how many windows lit up.',
  // Dad’s savings book, the block and the Sunday parcels
  'A venit apa caldă! Cine a lăsat ligheanul albastru la etajul trei să vină să și-l ia.':
    'The hot water’s back! Whoever left the blue basin on the third floor, come and get it.',
  'Dacă pui de mâncare, vezi și de Anica de la 17. A venit de la schimbul trei. Iar ne-au oprit căldura.':
    'If you’re cooking, think of Anica at No. 17. She’s just off the night shift. They’ve cut the heating again.',
  'Am scos dopul de la cadă să văd dacă se duce. Se duce. Mai vine, nu?':
    'I pulled the plug in the bath to see if it drains. It does. There’s more coming, right?',
  'Îl știu pe tatăl tău. În ziua de leafă era primul la ghișeu.':
    'I know your dad. On payday he was always first at the counter.',
  'Verificat. Îi scriu eu numărul pe hârtie, să nu uite unde a lăsat-o.':
    'Checked. I’ll write the number down for him, so he doesn’t forget where he left it.',
  'Ilie, cînd aduce Vasile ziarele, vezi și de noi. Eu nu mai văd cifrele alea mărunte.':
    'Ilie, when Vasile brings the papers, check ours too. I can’t read those tiny numbers any more.',
  'Să nu uitați plasa în portbagaj! V-am pus și niște mere în ea.':
    'Don’t forget the bag in the boot! I’ve put some apples in it for you.',
  'Tocmai la timp, tovarășe. În zece minute intrăm la tipar.':
    'Just in time, comrade. We go to press in ten minutes.',
  'Un drum duminică?': 'A drive on Sunday?',
  // Newspaper cuttings and the notes in the family album
  'Mitingul se întrerupe': 'The rally breaks off',
  'Nicolae Ceaușescu vorbește de la balconul Comitetului Central. Din mulțimea adusă în Piața Palatului se ridică un vuiet. Transmisia în direct se întrerupe.':
    'Nicolae Ceaușescu speaks from the balcony of the Central Committee. A roar rises from the crowd brought to Palace Square. The live broadcast cuts out.',
  'Tata a lăsat volumul la maximum. Așa ne-am dat seama că era liniște și la vecini.':
    'Dad left the volume all the way up. That’s how we noticed the neighbours had gone quiet too.',
  'Primele alegeri după Revoluție': 'First elections since the Revolution',
  'România își alege președintele. Ion Iliescu, candidatul Frontului Salvării Naționale, cîștigă din primul tur. Au mai candidat Radu Câmpeanu și Ion Rațiu.':
    'Romania elects its president. Ion Iliescu, the National Salvation Front candidate, wins in the first round. Radu Câmpeanu and Ion Rațiu also stood.',
  'Bunica s-a dus cu noaptea-n cap. Nici nu se deschisese școala. Își ținea buletinul cu amîndouă mîinile.':
    'Grandma went at the crack of dawn. The school hadn’t even opened. She was holding her identity card with both hands.',
  'Iliescu și Vadim, în turul doi': 'Iliescu and Vadim in the runoff',
  'Ion Iliescu revine la Cotroceni. Corneliu Vadim Tudor, candidatul Partidului România Mare, a obținut o treime din voturile exprimate în turul al doilea.':
    'Ion Iliescu returns to Cotroceni. Corneliu Vadim Tudor, the Greater Romania Party candidate, took a third of the votes cast in the second round.',
  'Am scris rezultatul pe spatele unei cartele de telefon. Era ultima pe care o mai păstram.':
    'I wrote the result on the back of a phonecard. It was the last one I still had.',
  'Un nume nou pe buletin': 'A new name on the ballot',
  'George „Gigi” Becali candidează pentru președinție din partea Partidului Noua Generație. Adrian Năstase și Traian Băsescu trec în turul al doilea.':
    'George “Gigi” Becali stands for president for the New Generation Party. Adrian Năstase and Traian Băsescu go through to the second round.',
  'S-a schimbat chioșcul. Acum vând și cartele de mobil. Vasile tot nu are să-mi dea rest.':
    'The kiosk has changed. They sell mobile top-up cards now. Vasile still hasn’t got change for me.',
  'Cerneala se lua pe degete. Pe prima pagină nu era niciodată ceva de citit.':
    'The ink came off on your fingers. There was never anything worth reading on the front page.',
  'Ne-am fotografiat aici pe la șapte. Cînd am primit poza, aveam deja altă freză.':
    'We had our picture taken here at about seven. By the time the photo came, I already had a different haircut.',
  'În poza asta se vede și fereastra la care stătea unchiul Mircea.':
    'You can also see the window where Uncle Mircea stood in this one.',
  'Pentru concert mi-a dat mama rochia ei. Pentru congres ne-au dat liber o oră.':
    'For the concert, Mum lent me her dress. For the congress, they gave us an hour off.',
  'Ne vedem la Inter, zicea el. Aveam bani doar de două bilete de tramvai.':
    'Meet me at the Inter, he’d say. We only had money for two tram tickets.',
  'Am așteptat pînă au stins luminile. Actrița din piesă a ieșit pe altă ușă.':
    'We waited until they switched the lights off. The actress from the play left by another door.',
  'M-am dat de trei ori cu scara rulantă. Nu ne-am întors cu nimic acasă.':
    'I rode the escalator three times. We came home with nothing.',
  'Bunica m-a pus să număr farfuriile. Întotdeauna scotea una în plus.':
    'Grandma had me count the plates. She always put out one extra.',
  // The mountain
  'Numărul, vă rog!': 'Your number, please!',
  'Ia să vedem dacă ții minte!': 'Let’s see how good your memory is!',
  'I-ai găsit?': 'Did you find them?',
  'De la Leana? Tocmai la țanc!': 'From Leana? Right on time!',
  'Închide ușa, că trage!': 'Shut the door, there’s a draught!',
  'S-a lăsat ceața pe lac.': 'The fog has come down over the lake.',
  'Sunt amândoi la cabană. Mulțumim!': 'They’re both at the chalet. Thank you!',
  'Încet, dar sigur.': 'Slowly but surely.',
  'De la Toma veniți?': 'Did Toma send you?',
  'Mai vine cineva?': 'Is anyone else coming?',
  'V-am pus-o la cutie.': 'I’ve put it in the postbox for you.',
  'Aveți adresa?': 'Do you have the address?',
  'Pe seria asta s-a dat.': 'This number has already been served.',
  'Vă trec pe foaia de drum.': 'I’ll put it on your travel slip.',
  'Buletinul, vă rog.': 'Your identity card, please.',
  'Avem lapte, brânză și bujii.': 'We’ve got milk, cheese and spark plugs.',
  'Atenție, se închid ușile!': 'Careful, the doors are closing!',
  // Ilie’s postcards to Anica, and her answers
  'Peste noapte s-a lăsat frigul. Bine că mi-ai pus și puloverul acela mare în rucsac.':
    'It turned cold overnight. Good thing you packed me that big jumper.',
  'Ți-am zis eu că sus e iarnă și-n iulie! Am întors mînecile de două ori, să nu-ți fie lungi.':
    'Didn’t I tell you it’s winter up there even in July? I turned the sleeves up twice so they’d fit you.',
  'M-am dat cu Dacia la raliu. Să vezi cum se ține în curbe! N-am putut să-i spun tatei la telefon.':
    'I took the Dacia out on the rally. You should see it hold the bends! I couldn’t tell Dad over the phone.',
  'I-am dat eu vestea lui taică-tău. A întrebat întîi de mașină, apoi de tine. Așa-l știi!':
    'I gave your father the news. He asked about the car first, then about you. You know what he’s like!',
  'I-am găsit pe amîndoi la lac. Cînd am anunțat cabana prin stație, m-au trecut toate apele.':
    'I found them both by the lake. When I radioed the chalet, I was sweating buckets.',
  'Ți-am pus vederea în vitrină lîngă fotografia de la nuntă. Să știe toată scara pe cine avem noi la 16.':
    'Your postcard is in the cabinet next to the wedding photo. Let the whole stair know who we’ve got at No. 16.',
  'La Vidraru m-au pus să le arăt copiilor macheta. Noroc că știu cu becurile, de la tabloul de pe scară.':
    'At Vidraru they had me show the model to the children. Lucky I know about bulbs from the fuse box on our stairs.',
  'Ei, atunci vii direct la mine. Iar s-a dus siguranța și m-am săturat de stat pe întuneric!':
    'Well then, come straight to me. The fuse has gone again and I’m fed up with sitting in the dark!',
  // The seaside desks and the people on the sand
  'Cu biletul ăsta vă cazați la Forum.': 'This pass gets you a room at the Forum.',
  'De la uzină? Vă trec la sindicat.': 'From the factory? I’ll put you down under the union.',
  'Cu sindicatul sau pe cont propriu?': 'With the union, or on your own account?',
  'V-am păstrat camera cu vedere la mare.': 'I’ve kept the room with the sea view for you.',
  'Mai avem o cameră.': 'We have one room left.',
  'Ați auzit? Și-a găsit cheia!': 'Have you heard? He’s got his key back!',
  'Ai găsit-o? E la Obelisc, cu gașca.': 'You found it? He’s at the Obelisk with his friends.',
  'Cătălin din Brașov a pierdut cheia.': 'Cătălin from Brașov has lost his key.',
  'Să trăiești! Eu o căutam în mare.': 'Cheers, mate! I was looking for it in the sea.',
  'Asta e! Două sute opt!': 'There it is! Two hundred and eight!',
  'Am scotocit nisipul toată ziua.': 'I’ve been digging through the sand all day.',
  'Ai grijă la geamanduri!': 'Mind the buoys!',
  'În jurul bărcilor cu pânze.': 'Round the sailboats.',
  'Rece, rece! De la picioarele mele. Frigiderul e în revizie.':
    'Cold, ice cold! Chilled by my own feet. The fridge is in for a service.',
  'Se primesc dedicații. Rugăm ascultătorii să precizeze și pentru care Dana.':
    'Dedications welcome. Listeners are kindly asked to say which Dana.',
  'Cheile se lasă la recepție. Cătălin, asta e pentru tine.':
    'Keys are to be left at reception. Cătălin, this one’s for you.',
  'Dacă găsiți o cheie cu 208 pe ea, mă cheamă Cătălin. Dacă găsiți bani, tot pe mine mă cheamă.':
    'If you find a key with 208 on it, my name’s Cătălin. If you find money, my name’s still Cătălin.',
  'Soare în tot județul. Cetățenii care au prins nori vor recupera sâmbătă.':
    'Sun across the county. Citizens who got clouds will make up for it on Saturday.',
  'Mâine se încălzește apa mării. Între 6:00 și 6:15, pe partea cu numere pare.':
    'The sea will be heated tomorrow. From 6:00 to 6:15, on the even-numbered side.',
  'Vânt slab, din sectorul de stat. În sectorul privat nu s-a aprobat încă.':
    'Light winds from the state sector. None approved for the private sector yet.',
  'Suntem trei la volei. Pe hârtie suntem patru. Dumneata ești ăla de pe hârtie?':
    'There are three of us for volleyball. On paper there are four. Are you the one on paper?',
  'Până la geamandură e voie. După geamandură trebuie să declari că te întorci.':
    'You’re allowed as far as the buoy. Beyond the buoy you have to declare that you’re coming back.',
  'Am dat mat în două mutări. M-au pus să refac partida. Era planul pe cinci.':
    'I got checkmate in two moves. They made me play it again. The plan was for five.',
  'Cu sindicatul e mai ieftin. Dacă te întreabă, am venit cu toții în aceeași Dacie.':
    'It’s cheaper through the union. If they ask, we all came in the same Dacia.',
  'Au zis să dansăm pe rând, să nu consumăm toți curent deodată.':
    'They told us to take turns dancing, so we don’t all use electricity at once.',
  'Am cerut cameră cu vedere la mare. Mi-au dat o vedere cu marea.':
    'I asked for a room with a view of the sea. They gave me a postcard of it.',
  'Am cerut o dedicație pentru soacră-mea. Mi-au zis să vin cu ea în original.':
    'I asked for a dedication for my mother-in-law. They told me to bring the original.',
  'Barca e a statului. Dacă o întorci cu fundul în sus, paguba e a ta.':
    'The boat belongs to the state. If you turn it over, the damage belongs to you.',
  'Ți-am zis să nu dai mâncare la urși! Salvamontul te-a cules de pe jos. Hai, sus!':
    'I told you not to feed the bears! Mountain rescue scraped you off the ground. Come on, up!',
  // Under a folding top
  'Dau din mână. Poporul dă din cap.': 'I wave my hand. The people shake their heads.',
  'Se leagănă ca vaporașul de pe Herăstrău. Numai că ăla are colaci.':
    'It rocks like the little boat on Herăstrău lake. Except that one has lifebelts.',
  'Două locuri. Spațiul locativ ne mai repartizează o familie.':
    'Two seats. The housing office will move another family in with us.',
  'Zâmbește. Toată lumea crede că suntem de la ambasadă.': 'Smile. Everyone thinks we’re from the embassy.',
  'Arcurile sunt de tractor. Tractorul le-a refuzat.':
    'The springs are off a tractor. The tractor turned them down.',
  'Ușile se scot. Ale mele sunt în balcon.': 'The doors come off. Mine are on the balcony.',
  'Ia-o ușor la viraje. Plafonul era și el acolo cu un rost.':
    'Take the bends gently. The roof was there for a reason too.',
  'Bumbac, prelată și doi timpi. Ca la cort, dar cu volan.':
    'Cotton, canvas and a two-stroke. Like a tent, but with a steering wheel.',
  'Fără plafon, iarna. E ca în apartament, doar că se mișcă.':
    'No roof, in winter. It’s just like the flat, only it moves.',
  'Fără plafon. În sfârșit, ceva transparent.': 'No roof. Transparency, at last.',
  'Plouă înăuntru. Trage prelata, că ne trece la contor!':
    'It’s raining inside. Pull the canvas over before they put it on our meter!',
  'Prima apă cu presiune pe ziua de azi.': 'The first water pressure we’ve had all day.',
  'S-a oprit. Dă plafonul jos, să ne vadă vecinii.':
    'It’s stopped. Put the roof down so the neighbours can see us.',
  'S-a oprit ploaia. Probabil la nivel de cartier.': 'The rain’s been cut off. Probably the whole district.',
  // The village and the coast
  'Lasă-l să mai crească. Azi mâncăm fasole.': 'Let him grow a bit more. We’re having beans today.',
  'Tovarășul Ilie are biletul complet. Ne vedem la anul!': 'Comrade Ilie has filled his pass. See you next year!',
}

const words = (line: string) => line.slice(line.indexOf('|') + 1)
const lines = new Map<string, string>(Object.entries(written))
for (const [script, subtitles] of [
  [story, campaign],
  [voices, street],
  [bulletins, notices],
  [airwaves, pirate],
  [recorder, archive],
  [metro, underground],
  [peco, pumps],
  [nina, { shopReturns: 'Bottles here, please. No chips in them. Shall I pay you, or do you want a loaf?' }],
  [calls, cable],
  [paceLines, pace],
] as [Record<string, string>, Record<string, string>][])
  for (const id in subtitles) if (subtitles[id]) lines.set(words(script[id]), subtitles[id])
// The booth prints both halves of an owner's reply on one receipt.
for (const owner of ['m2Owner0', 'm2Owner1', 'm2Owner2', 'm2Owner3'] as const)
  lines.set(
    metro[`${owner}A`] + ' ' + metro[`${owner}B`],
    underground[`${owner}A`] + ' ' + underground[`${owner}B`]
  )

// Doina reads out what is left on the shelves.
for (const [milk, first] of [
  ['Am și lapte și pâine, dacă veniți acum.', 'I’ve got milk and bread, if you come now.'],
  ['La lapte s-a terminat.', 'The milk is all gone.'],
])
  for (const [fruit, second] of [
    ['Au mai rămas portocale la tarabă.', 'There are oranges left at the stall.'],
    ['S-au dat și portocalele.', 'The oranges have gone too.'],
  ])
    lines.set(`${milk} ${fruit} Mazăre avem destulă.`, `${first} ${second} We’ve plenty of peas.`)

/** Look up a line with or without its speaker. */
export const inEnglish = (line: string) =>
  lines.get(words(line)) ??
  queueEnglish(line) ??
  summerEnglish(line) ??
  hagiEnglish(words(line)) ??
  nadiaEnglish(words(line)) ??
  pileEnglish(words(line)) ??
  wreckEnglish(words(line)) ??
  draculaEnglish(line)
