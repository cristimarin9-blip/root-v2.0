# Root v2.0

Play an unofficial browser adaptation of Root on four woodland maps. Start Solo Play against computer opponents or Pass & Play on one device. Choose two to six distinct factions in any order and a 15 or 30 point target. Games save automatically to the current browser and origin.

## Playing on the map

- Choose an action and any target or order first. Only eligible cards appear in the next step. Tap one card to use it, or select the required number and confirm. Cancel leaves the turn unchanged. Tapping a card in your hand opens a preview.
- Pinch, scroll or tap **+** and **−** to zoom up to 4×. Drag to pan and tap the percentage to fit the map. With the map focused, use **+**, **−**, the arrow keys and **0**.
- Crafting awards the VP printed on the item card for all factions, including the Eyrie, Hundreds and Clockwork. The Hundreds also keep the crafted item in their hoard. Bonus effects still score separately.
- Battles show up to three warriors per side in WebGL 2. The side with fewer losses receives a Victory banner, with equal losses shown as a draw. Each removed piece or newly damaged item counts once, minus warriors returned. This display has no effect on points or clearing control. Replay uses the same dice, hits and outcome. Continue skips the animation. Fast computer turns skip computer battle scenes. Reduced motion and browsers without WebGL 2 use a static result.
- Tap a warrior, score or active character portrait to see the faction’s tracks, items and powers. When choosing an action, tap the clearing to set its origin or destination.
- Choose **Settings → Map pieces** to switch between 3D miniatures and 2D tokens. The choice stays in this browser across matches. Both views use the same slots and save.
- When the Underground Duchy is playing, its Burrow shows the current number of warriors, including zero. Tap it to inspect connected tunnels. Choose Deploy and a tunnel to move one or more warriors. When digging a new tunnel, choose a card first, then move zero to four warriors. The slider and plus or minus buttons show how many will stay in the Burrow.
- Tap the item spaces at the top of the map for stock and current crafting options. Each copy occupies one space on the printed Autumn and Winter tracks. Lake and Mountain use the same two rows along the top edge. Green highlights show what you can craft. A gold star indicates that the Legendary Forge reserves one copy.
- Hover over a card to enlarge it. On a touchscreen, press and hold to preview, then release. Tap a Riverfolk offer to buy it for the displayed number of warriors.
- Faint locks mark closed Mountain passes. Spend a card with Clear to remove the lock and reveal the road.
- The scroll button opens the colour-coded game log. The battle result, replay and game log show each side’s rolls, hits and losses by piece type. Returned warriors and damage to Vagabond items are shown separately. Movement and building animations respect reduced motion settings.

## Choosing factions

Computer-controlled Eyrie pick a starting leader from their opening hand and nearby targets. If you play the Eyrie, choose your own leader at the start of your first turn.
Set the number of seats, select a seat at the top, then choose its faction from the gallery. Selecting a faction already in play swaps the two seats. In Solo Play you control the first seat. In Pass & Play you can switch seats to computer control as long as two people remain. Open How to Play for faction rules and tap a score to inspect a faction during a match.

The four original factions are the Marquise de Cat, Eyrie Dynasties, Woodland Alliance and Vagabond. All six additional factions support both human and computer turns.

| Faction | Key actions |
| --- | --- |
| Riverfolk Company | Set prices, sell services, establish trade posts and earn dividends. |
| Lizard Cult | Track discarded suits, spend acolytes on conspiracies and tend gardens. |
| Underground Duchy | Dig tunnels, deploy from the Burrow, build and sway ministers. |
| Corvid Conspiracy | Place, swap and flip hidden plots. Rivals can guess a plot to expose it. |
| Lord of the Hundreds | Choose moods, advance the warlord, raze with mobs and build a hoard. |
| Keepers in Iron | Manage the retinue, encamp at waystations, delve and recover relics. |

## Maps and extras

Open **Map & extras** below the faction portraits in either mode. During a match, select the map name to open the field guide for the current setup.

| Map | Rules |
| --- | --- |
| Autumn | Fixed clearing suits by default, with an option to shuffle. |
| Winter | Shuffled suits and paths around the frozen river. |
| Lake | Move the Ferry between four coastal clearings to draw a card. |
| Mountain | Spend a card to open one of six blocked paths. Rule the Tower at dusk to score. |

**Landmarks** lets you select up to two extras. The Ferry and Tower are included on their home maps. The Black Market trades face-down cards, the Elder Treetop adds a building slot, the Lost City matches every clearing suit and the Legendary Forge reserves four items.

**Hirelings** offers all 13 pairs. Choose up to three, or enable random selection. Pairs belonging to seated factions are excluded. Auto uses three promoted sides with two seats, two with three seats, one with four seats and none with five or six. At 4, 8 and 12 points, the first player to end a turn at that threshold claims a hireling. Control expires after a die roll determines the number of turns. Choose another controller when the last marker expires.

**Deck & heroes** adds an Exiles & Partisans deck with 18 powers, optional dominance cards and nine Vagabond characters. Classic keeps the simple quest action. Choosing a character enables the 15-card quest deck. Add a second Vagabond for a shared quest deck and two items per ruin. Dominance is available at 10 points. The Vagabond can form a coalition with a lowest-scoring rival.

**Clockwork** lets you configure any computer-controlled base faction as a bot with an order card, four difficulty settings and four optional traits. **Faction draft** uses a random pool, reverse seat order and a choice of three cards from five. Drafting replaces manual faction choices and uses standard computer opponents.

In Solo Play, **Challenges** opens 52 scenario presets. Each has Normal and Heroic settings. Six also have Legendary settings. A check mark records a win on this browser. Starting a challenge replaces the current match after confirmation.

## Run and verify

Run `npm start` with Python 3 installed, then visit [the game](http://localhost:3000/). The static client uses native JavaScript modules. Run `npm test` with Node 22 or later to exercise the rules and simulate 885 matches covering every two-faction pairing among the ten factions, six-player games, all challenge variants, alternate decks, Clockwork and both Vagabonds.

## Cloudflare

- For Pages, use `public` as the output directory and leave the build command empty. For direct upload, put the contents of `public` at the top of a ZIP file.
- For Workers Static Assets, use `npx wrangler login` and `npm run deploy`. The configured Worker name is `root-v2-0`, served at [root-v2.chrisapps.co.uk](https://root-v2.chrisapps.co.uk/) as a custom domain.
- Keep account credentials out of the repository. The game itself needs no API keys, analytics, server database or external asset hosting.

## Scope

The uploaded Unity Android build contained native libraries and assets. This project runs a separate JavaScript rules engine. Its browser battle scene uses the supplied meshes, baked animation samples, textures, dice and sounds with custom timing and effects.

The browser game uses a 2D board with animated pieces rendered from the supplied 3D models. Starting clearings are fixed, including after a draft. Faction boards show the state tracked by the browser rules. Vagabond damage is tracked as a total, so individual items are not marked damaged. It adapts the app’s playmat art, routes and rules for browser play. It simplifies card lists and costs, quest item requirements, crafting and battle timing, service payments, minister abilities, warlord advances and retinue timing. Relic caches sit at clearing edges. The game resolves some card choices, casualties, hireling movement and attacks automatically. Landmark locations are assigned during setup. The Ferry uses a separate once-per-turn action.

The Clockwork opponents use order cards to prioritize legal actions in this engine. Challenges adapt the supplied objectives, with simplified setups, opponent behavior and difficulty modifiers. Simulations check game completion and state integrity. They do not establish balance or verify every human victory path.

Games, challenge progress and preferences stay in the current browser. Online accounts, network matches, leaderboards, store services, the native tutorial sequence and Android modifications are outside this build.

## Credits

Original game by Cole Wehrle, illustrated by Kyle Ferrin, published by Leder Games. The digital adaptation is by Dire Wolf. The title, menu, Lake and Mountain playmats, warrior and building models, portraits, expansion icons, challenge art, interface sprites, audio and body typeface are adapted from the supplied Root v2.1.5 APK. The Autumn and Winter boards, standard card and quest faces, tabletop tokens, title typeface and data references come from the [earlier Root project](https://github.com/cristimarin9-blip/root/tree/0888016afb3e576f4adeca9d52206266007f20dc) by Cameron Eldridge. Original materials belong to their respective owners. No Android binaries are distributed with the browser build.
