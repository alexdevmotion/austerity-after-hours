# The patrol

The squad has four recurring faces. A broad-jawed man with a dark moustache wears the blue service cap. The younger officer wears the light helmet, the traffic officer has a white crown, and the veteran with grey whiskers wears the dark helmet. The campaign keeps the fictional MND vest and its diamond device. The two helmets are a visual reference to the navy uniform and light helmet on the original *scutier* mannequin in [Memorialul Revoluției, photograph 5, p. 132](https://cercetare-memorialulrevolutiei1989.ro/wp-content/uploads/2020/10/buletin-18.pdf#page=132). The exhibition identifies the shield troops separately from Miliția.

The 1989 outings change the uniforms on those same people. The men wear grey-blue service dress, silver fittings, red tabs with blue edges and a small enamel device. In winter they have longer double-breasted coats with a shoulder yoke, and two exchange their peaked caps for folded winter hats. In summer the jackets are shorter and lighter, with breast pockets. The traffic officer wears a white cross-belt and white equipment case.

## On patrol

At two stars an inspector on foot can draw a pistol. At three or more stars, an exposed driver can also take a hit. Watch the weapon and the warning bar. Once the officer commits to a shot, a sidestep or a timed dodge can take you out of its path. Punches can be parried. Gunfire requires cover or evasive movement.

One inspector aims at a time. Others close the distance. A passer-by across the line of fire, a solid obstacle, a stun or a vehicle transfer interrupts an aim. A late obstruction can catch the round, and the pistol has a visible recoil and recovery before the next shot.

An officer or pedestrian who reaches zero health stays down. A living person can recover from a stumble or a stun. Patrol reinforcements approach from outside the camera view. A fallen officer cannot fire, report a sighting or detain Ilie. Even if you drive away and circle back, the officer stays down for the rest of the pursuit.

Detention costs nothing. The neighbours pay the fine, and in the campaign Ilie is handed the slip.

## Reference and interpretation

- The [Romanian Police Museum guide, pp. 10–11](https://politiaromana.ro/files/revista_politia/revista-politia-romana-trimestrul-i-an-2022.pdf#page=10) illustrates the peaked cap and frontal device, shoulder boards, buttons, shirt and tie. The traffic mannequin on the facing page gives the diagonal direction of the white strap.
- [Nicolae Adrian Alexe, *Jandarmii și milițienii de la sate*, pp. 145–147](https://muzeulastra.ro/wp-content/uploads/2023/02/Carte-Jandarmii-si-militienii-de-la-sate.pdf#page=145) dates the shift toward a lighter grey-blue in the later republic and discusses branch colours, belt leather, silver fittings and the changing insignia. The early photographs also show winter headwear.
- [Alexe, *Cibinium*, p. 225](https://www.biblioteca-digitala.ro/reviste/CIBINIUM/dl.asp?filename=13-CIBINIUM-muzeul-astra-2013_222.pdf#page=6) distinguishes the traffic service's white belt from the grey belt used more generally.

These sources span several decades. The precise cuts, winter hat profiles, helmet hardware, simplified cockades and shoulder stripes are original interpretations for this fictional squad. The stripes do not assign historical ranks. All faces are fictional. No source artwork, photographs or insignia files are embedded.

## Rendering and verification

The uniforms reuse the shipped inspector skeleton, animations, atlas and cloth texture. One additional skinned mesh per visible officer holds headwear and tailoring. It inherits the body's existing distance switch and shadow visibility. The four builds repeat for patrol drivers, keeping the cap or helmet on through both sides of a car takeover. The jaw shape is separate from movement, and the mouth and eyelids animate under the facial hair.

| Four inspectors | Near triangles | Distant triangles |
| --- | ---: | ---: |
| Original | 90,000 | 11,996 |
| Campaign | 85,392 | 12,384 |
| Summer 1989 | 76,500 | 10,500 |
| Winter 1989 | 75,892 | 10,548 |

The counts include the body and uniform before shadow passes. Geometry buffers for all variants together add about 3.46 MiB on the CPU, shared across repeated instances. The shader also uses the renderer's morph texture for facial movement.

Run `node --experimental-transform-types --test tests/militia.test.mjs` to decode the shipped GLB and check the head and eye landmarks, facial controls, geometry reuse, bone weights, triangle area, both detail levels and mesh budgets. The development browser check in `scripts/people/motion.mjs` exercises the fighting poses on the actual character rigs.
