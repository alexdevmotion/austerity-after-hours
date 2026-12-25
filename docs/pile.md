# Pile, cunoștințe, relații

[Play offline](../play/Grand-Theft-Austerity.zip) · [A few days in București ’89](life.md) · [Mountains and sea](holiday.md) · [Controller guide](gamepad.md)

Mama wants a dinner for New Year, not a rally. Every shop is out of everything, and every person you know has one thing left. That is the whole idea. The queue, the press, the castle, the beam and the beach stay exactly as they were. Now each one can put a dish on the table in apartment 16.

## How an evening goes

1. **Want something.** Press **I** for the bag and **1** for the notebook. The front page names three people nearby, what they have and what they would like for it. _Toate cunoștințele_ lists everybody.
2. **Do the favour.** It is always something the game already had: one paid shift, a round against Hagi, a jar of honey, a lost key.
3. **Get it home.** You can carry three things. This is where the trouble starts.
4. **Put it down.** The table stands in front of the sofa at No. 16. Mama has an opinion on every dish. Radio Șanț has a rumour for tomorrow.

Seven dishes make a good table and eleven make a feat. From seven you can invite everybody. The people who helped you are the people who come.

Nothing here has a clock on it. If you never open the notebook, nobody mentions it again.

## Who has what

| Dish            | One way                                                       | Another way                                    |
| --------------- | ------------------------------------------------------------- | ---------------------------------------------- |
| Pâine           | Doina, in the milk queue                                      | Nina, for six empty bottles                    |
| Ouă             | Tanti Veta, for a bottle of oil                               | Bunica Ana, for the Sunday parcel              |
| Sarmale         | Tanti Veta, for staying to dinner on Ignat. The pig may live. | Tanti Mioara, for her shopping                 |
| Salată de boeuf | Paula, after one paid shift                                   | Irina, under the counter, for a packet of Kent |
| Vin             | The Count, for one night shift                                | Cătălin, for his room key                      |
| Portocale       | Rodica, in the fruit queue                                    | Tanti Anica, for a hot supper                  |
| Cafea           | Nadia, for 7.00 on the beam                                   | Aurel at Bâlea, for Leana’s cheese             |
| Cozonac         | Geta, for a jar of honey                                      | Marin, for the Sunday proofs                   |
| Brad            | Toma, for two lost hikers                                     | Maistrul Sandu, for a match ticket             |
| Luminițe        | Costel at the stadium, for beating Hagi                       | Lidia, for the lamps at Vidraru                |
| Muzică          | Cornel from the trams, for 45% on țambal                      | The DJ at Ring, for 65% on the floor           |

Three small things are worth more than money: a packet of Kent, a match ticket and a jar of honey. The notebook says who will swap them and for what. An errand you finished before this existed still counts, so an old profile may open with people already waiting for you.

## The way home

- **The bus** takes three seconds, and everybody on it looks into your bag. That is one line in Nea Titi’s notebook. Bread and oranges are nobody’s business.
- **A car** hides everything in the boot. Eggs, bottles, bowls and bulbs feel every knock. Below 3 m/s nothing breaks, so a kerb is safe. A 9 m/s wall costs five eggs out of ten. The rest still make a dish, and Mama knows what an omelette is.
- **After 23:00**, or during the power cut, nobody can write.

Three lines in the notebook and Nea Titi is on the landing. Turn up the music, share a cake, or let him read the page aloud. Better, invite him to dinner. Park by the block with two lines against you and a militia man may ask what is in the boot. Nobody ever takes your food. All of these cost a sentence, not a dish.

If everything breaks, the same people will give you the same thing again.

## Tomorrow

Sleep at home, or be out at 05:00, and the last rumour comes true: milk and bread, oranges, or empties at every gate. The notebook gets a clean page.

## What this opens

Every page that ends a piece of play now ends with two places to go, with the person and the reason. **G** marks the first on the map (**X** on a controller). On the full map the gold pots show the same three suggestions as the notebook. _Continue outing_ in the menu says how full the table is and what comes next. Each address in the menu lists the dishes you can still find there.

## The evening

Choose _Cheamă-i pe toți_ at the table. It lasts a minute and a half: guests at the door, a line from each of them, the fuse, candles, midnight, the balcony, a photograph and the washing up. **Space** skips it and keeps everything. You can live it again whenever you like, with whoever has joined since. The city stays open afterwards.

Four medals wait in the _Revelion_ row of the cabinet: the first favour, ten eggs out of ten, the evening, and all eleven dishes.

<details>
<summary>For whoever works on this next</summary>

- `src/pile/` has no page and no renderer in it. It reads the household ledger and writes one entry, `pile`. A save without it opens with an empty table.
- `leads.ts` is the list of people. A lead never stores that a favour was done. `earned` reads what the ledger already knew.
- `advice.ts` decides what comes next. The notebook, the map, the menu and the result pages all ask it, so they can never disagree.
- `cargo.ts` turns a change of speed into broken eggs. Anything that knows about a crash can call `life.pile.jolt(metresPerSecond)`.
- `scenes.ts` keeps the clock and the captions of a scene at the table. The renderer reads it and owns the picture.
- `src/render/pile/` draws No. 16. `plan.ts` holds every measurement: chairs, plates, candles, the bulb, the rockets. `shots.ts` is the camera script, `evening.ts` says who does what, and `src/audio/pile.ts` follows the same clock.
- The rooms are lit in advance. `apartament.bin` and `lumina.webp` store how much of six sources (bulb, window, television, candles, gas, fir) reaches each surface, and `levels.ts` mixes them. A new source needs a new bake. A new mood does not.
- A scene borrows the flat and the table for a stage of its own and carries them back. The first render of that stage has to fill the lamp's shadow map (`Stage.mirror`), or WebGL drops every surface that could receive a shadow.
- The photograph in the album is the frame on the canvas at 85 s, printed in black and white by `darkroom.ts`.
- `counter()` in `src/life/counters.ts` passes every page through `Pile.extend`. Naming a page in a lead is all it takes to have somebody hand something over there.
- `tests/pile-journey.test.mjs` walks from an empty profile to all eleven dishes by doing only what the notebook says. It is the quickest way to find a hint that leads nowhere.

</details>
