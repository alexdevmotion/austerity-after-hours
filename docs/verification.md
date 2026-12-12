# Build and play checks

The game was exercised on Linux with Node 24 and Chromium WebGL 2 using software rendering. No Mac hardware was available. A simulated second is game time. Browser automation can advance it independently of the physical display.

- The development build was driven through all four acts in Chromium. A script supplied movement and steering inputs, oriented the walking camera, stepped the simulation and street actors, and used the interaction keys. It reached the first-floor celebration and took the lift back to street level. A run took about six simulated minutes. This was an automated route, with no human playtime measurement.
- The standalone HTML was opened over the local file protocol. New game, the opening street, pause, reload, Continue, map, photo mode, and resume were exercised across the packaging checks. The final standalone build loaded with no external resource requests.
- The automated suite exercises campaign ordering, save restoration, pursuits, the barricade, the signal timer, relays, race checkpoints, road routing, vehicle collision geometry and car recovery. Individual tests place the player at selected locations to isolate those rules.
- The sound mix was checked using an offline Chromium audio context. The game synthesizes music and effects. There is no recorded dialogue.
- The city and traffic use an arcade simulation. Some street furniture and crowds are decorative, and traffic can occasionally clip at crowded junctions. The interior covers the lobby and first-floor workspace. The street layout and scale are fictionalized.

## Progress captures

The [capture folder](progress) includes work in progress, model tests, development camera setups, scripted play and standalone screenshots. Earlier shots intentionally show superseded details.

| Pass | Captures |
| --- | --- |
| Art and models | [Title](progress/01-title.png), [cast](progress/02-cast.png), [Dacia](progress/03-dacia.png) |
| Initial layout | [First street](progress/04-first-street.png), [superseded storefront](progress/05-lockdown.png) |
| Move to Cotroceni | [Flyover](progress/07-intro.png), [AFI campus](progress/07b-office.png), [opening](progress/08-afi-park.png) |
| Story play | [Escape](progress/09-drive.png), [Recorder](progress/11-recorder.png), [broadcast](progress/13-broadcast.png) |
| Interior | [Lobby](progress/18-lift.png), [blackout](progress/21-workspace.png), [liberation](progress/28-finale.png) |
| River and collision QA | [River](progress/23-river.png), [staged pursuit](progress/25-chase.png), [overlap before fix](progress/26-bridge-chase.png), [same collision after fix](progress/27-rebound.png) |
| Portable build | [Map](progress/29-offline-map.png), [street](progress/30-offline.png) |
