# A walk through Magistrala II

Find the blue **M** at street level. A one-leu fare gives access to all four stops until you leave the underground. The platform clocks follow the same time as the city. At the exchange window, look for **Obiecte pierdute**. Check the bench just beyond the booth for something a commuter left behind.

The stations are in travel order towards Pipera. [The Arad trains](metro-train.md) describe the two directions of travel, moving doors, seating and controls.

| Stop | Entrance in the game | Features to look for |
| --- | --- | --- |
| Piața Unirii II | By Magazinul Unirea, −45 / 997.7 | Travertine piers, lozenge mosaic and three parallel escalators under a luminous ceiling grid |
| Universitate | Near Intercontinental, 997.7 / −125 | An elliptical gallery, blue-grey tile and an open-book motif |
| Piața Romană | By the Athenaeum, −997.7 / 229 | A succession of deep, low arches with gold lettering and narrow white tile bays |
| Piața Victoriei | In the old city, −250 / −13.5 | Curved crossing galleries, round pillars with ochre bands and rings of light |

## What comes from the period

- [AGERPRES’s illustrated account of Magistrala II](https://agerpres.ro/documentare/2021/01/22/documentar-in-imagini-35-de-ani-de-la-inaugurarea-primei-linii-a-magistralei-a-ii-a-imgb---piata-uni--648197) places the opening of the southern section in January 1986 and the extension towards Pipera in October 1987. Piața Romană and Constantin Brâncoveanu followed in 1988. The wall map shows the full period line, including Pieptănari, I.M.G.B. and Depoul I.M.G.B.
- A [designer’s account in Historia](https://historia.ro/sectiune/general/tainele-naucitoare-ale-metroului-de-ce-n-a-vrut-582148.html) describes the openings made through the existing tunnel wall at Romană. The game echoes this unusual structure in the arcade. [The Romanian engineers’ association](https://www.agir.ro/univers-ingineresc/numar-19-2009/30-de-ani-de-exploatare-a-metroului-bucurestean_2632.html) records the first decades of operations.
- [Scînteia, November 1979, p. 1](https://www.bibliotecadeva.ro/periodice/scanteia/1979/11/scanteia_1979_11_11581.pdf#page=1) describes the green arrows on the fare gates. [Scînteia tineretului, June 1989, p. 2](https://www.bibliotecadeva.ro/periodice/scinteiatin/1989/06/scinteia_tineretului_1989_06_12461.pdf#page=2) describes the one-leu coin, platform line, announcements and smoking restriction. These details informed the entrance cabinets, coin exchange, signs and PA speakers.
- [Scînteia, 18 August 1989, p. 3](https://www.bibliotecadeva.ro/periodice/scanteia/1989/08/scanteia_1989_08_14618.pdf#page=3) records the new link through Piața Victoriei. [Economica’s chronology](https://www.economica.net/metroul-bucurestean-35-de-ani-de-la-inaugurare-cum-ar-fi-aratat-daca-n-ar-fi-fost-ceausescu_91445.html) gives the contemporary designation Magistrala III. That numeral appears beside the interchange on the printed route diagram.

Later photographs of [Unirii II](https://commons.wikimedia.org/wiki/File:Sta%C8%9Bia_Pia%C8%9Ba_Unirii_2.jpg), [Universitate](https://commons.wikimedia.org/wiki/File:Universitate_Station,_Bucharest_Metro_3.jpg), [Romană](https://commons.wikimedia.org/wiki/File:Interior_of_the_Pia%C8%9Ba_Roman%C4%83_Metro_Station_in_Bucharest_(03).jpg) and [Victoriei](https://commons.wikimedia.org/wiki/File:Trains_at_Piata_Victoriei.jpg) informed the architectural profiles. The game generates its own models, stone surfaces, maps, posters and lettering. No photograph, scan or third-party drawing is embedded.

The city condenses the geography. Each stop has one street entrance and the same playable central island, including the two stations where the actual platforms flank the tracks. The stair transition joins the street and platform scenes. Gallery shapes, paint, decoration, notices, timetable, lost-property service and characters are artistic interpretations. Only the four adjacent stops in the table are playable.

## Rendering and layout

[The stop definitions](../src/metro-stops.ts) supply the landings, pavement openings, station furniture positions and collision rectangles. The street staircases descend through cutouts in the ground. The [underground scene](../src/city/metro/index.ts) is created on the first descent. It builds each hall on its first visit and shares furniture, commuters, track, tunnels, printed artwork and materials across stops.

- The 114 m by 8 m island has a level floor at Y = 0. The stairs are at positive Z. Both aisles run the full length of the platform. The east side of the bench at Z = 20 is reserved for lost property.
- The track centres are at X = ±5.64 m. The train on the positive side faces negative Z towards Pipera. Gauge is 1.435 m and the running surface sits 1.165 m below the island. A stopped car leaves 9 cm between its nominal side and the platform edge.
- Aboard, the train stays near the camera origin. The station moves past it. At the midpoint the signed displacement wraps by 360 m. The six-metre lining, service lights, sleepers and rails repeat exactly across that boundary. The hall and furniture drop out behind the tunnel fog.
- A shared clock drives the escalator treads, booth details, waiting passengers and time displays. The two car positions and door openings feed the station material, so the polished floor reflects their motion without a second scene render.

Run the station, train and trip checks together from the project root.

```sh
node --experimental-transform-types --test tests/metro-stations.test.mjs tests/metro-train.test.mjs tests/metro.test.mjs
```
