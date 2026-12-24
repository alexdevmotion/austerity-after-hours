# Playing with a controller

Connect a controller, bring the game into focus and press a button. The prompts switch when you use a controller, keyboard or mouse. If you change devices, release held buttons and centre the sticks before taking over again.

The game accepts controllers the browser reports with the [standard Gamepad mapping](https://www.w3.org/TR/gamepad/#remapping). Prompts use Xbox positions. **A** is the bottom face button, **B** right, **X** left and **Y** top. **LS** and **RS** are the left and right sticks. “Press” means click the stick in. **View** and **Menu** are the left and right centre buttons.

## Find your way

- In menus, use the D-pad or left stick to choose, **A** to confirm and **B** to go back. In **Settings**, left and right change a value. **Menu** pauses play.
- Tap **View** for the map. **LB / RB** switch tabs. Use the D-pad to select a listing and **A** to confirm. **Y** brings up transit, then switches between buses and the metro. **X** clears a route or cancels an active job. **B** closes the map.
- Move the map pointer with **RS** and click **RS** to set GPS. **LT / RT** zoom around the pointer. At high zoom, hold the pointer at an edge to pan. Click **LS** to fit the city.
- Hold **View** on foot to see shortcuts. While holding it, press **A** for buses, **X** for the camera, **B** to cancel a run or clear GPS, **LB** for achievements and **RB** to recharge. With a portable radio from Unirea, **View + Y** switches it on or off and **View + →** changes songs. Pirate radio and VHS shortcuts appear as you unlock them.

## Scara B

Press **A** to read the bill, compare the serial numbers and open the dispatch console. In the stairwell use D-pad left and right to play the pattern printed for each floor. **B** closes the sheet. For the tower, press **A** as the needle reaches each green band. If an officer takes aim, move across the sightline or press **B** to dodge the shot.

## In the street

| Action | Controller |
| --- | --- |
| Walk or run | Tilt LS. Hold the stick clicked in to sprint. |
| Look or change perspective | Move RS or click it. |
| Interact or take a vehicle | A to interact. Y to enter or exit. |
| Jump, dodge, guard | X jumps, B dodges and LB guards. Time the guard just before impact to parry. |
| Fight | RT chains strikes, RB delivers a heavy strike. Follow the counter prompt after a parry. |
| Change weapon or fire | D-pad left or right to cycle, LT to aim, RT to fire. For the signal pistol release RT between shots. The barrel reloads automatically. |
| Bag, call or repair | D-pad up opens the bag. Tap down to call a car, or to get out of the river. Hold down to repair. |
| Drive | LS steers, RT accelerates, LT brakes or reverses. X is the handbrake. Hold B to look back. |
| Horn and car radio | RB sounds the horn. LB tunes the radio. Click LS for the next song. |
| Miliția cruiser or Ministry van | View + RB switches the siren on or off. |

After a failed street job or a finished event from a quick start, press **A** to try again. **Look speed** and **Invert look** in Settings also apply to the right stick.

## Around Bucharest

| Place | Controller |
| --- | --- |
| Alimentara | A joins the queue or leaves a bag to hold your place. B gives up your place. At the counter, choose with the D-pad and confirm with A. |
| PECO | X skips to the next place. A starts the pump and stops it at your chosen amount. |
| Metro | A boards through an open door, X waits, Y sits or stands, B returns to the platform or street. Tap View for the line diagram. |
| Factory | During inspection, left passes a part and right returns it. At the press, use A when the needle reaches the brass band. |
| Sala Palatului | Play the four notes from left to right with LT, LB, RB and RT. |
| Garage | Left and right rotate the car. LB and RB change conditions, X opens a door, Y shows damage and A starts the drive. |
| Scara B | Tune the television with left and right. A skips ahead, Y turns off the set. |
| Fotoclub | RS looks, LS adjusts height, LT and RT zoom. X frames a landmark, Y changes film, LB changes focus and left or right adjusts exposure. A takes a picture, up opens the album and RB saves a PNG. In the album, Y changes rolls and X marks a viewpoint on the map. |
| Family portrait | A skips ahead or takes a picture. X changes film, Y replays the moment, RB saves a PNG and B leaves. |

## Vibration and troubleshooting

A browser may wait for a click or keyboard input before playing audio. If **Click or press a key for sound** appears above the street, click the speaker prompt once. Use the pad again to restore the controller prompts. The volumes in **Settings** still apply.

**Settings → Vibration** switches short pulses on or off for impacts, parries, weapon fire, landings, getting in or out of a car and moving parts through a factory shift. The preference is saved locally. Vibration depends on the browser and controller supporting [dual-rumble through playEffect](https://developer.mozilla.org/en-US/docs/Web/API/GamepadHapticActuator/playEffect). All actions work without it.

If the controller is silent, check that the tab has focus, release all controls and try a fresh button press. A browser or embedding page can restrict access to the [Gamepad API](https://www.w3.org/TR/gamepad/). Keyboard and mouse controls remain available.

## Prompt checks

1. Begin at Alimentara and switch between the controller and keyboard beside the till. The same interaction should show **A** or **E**, and the highlighted goods should stay aligned as the selection changes.
2. Hold **View** and choose **A**. Check the fare and destination on the bus map and switch to M2 with **Y**. Releasing View after the shortcut should leave the map open.
3. Check both kinds of parry. Watch for **RT** when fighting with fists and **RB** when the primary trigger would fire a weapon.
4. Open the factory inspection and concert. The inspection buttons should read **←** and **→**. Concert notes and the four landing keys should agree. Switch back to the keyboard and check that all original labels return.
5. In photo mode, open an empty album slot. Check that the **X** and **A** instructions fit on the print at 854 × 480. Repeat after changing to a keyboard.
