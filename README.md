# Root v2.0

Play an unofficial browser adaptation of Root on the autumn board. Start Solo Play against computer opponents or Pass & Play on one device. Choose two to four factions, an Eyrie leader, and a 15 or 30 point target. Games save automatically to the current browser and origin.

## Run and verify

Run `npm start` with Python 3 installed, then visit [the game](http://localhost:3000/). The static client uses native JavaScript modules. Run `npm test` with Node 22 or later to exercise the rules and simulate 120 matches.

## Cloudflare

- For Pages, use `public` as the output directory and leave the build command empty. For direct upload, put the contents of `public` at the top of a ZIP file.
- For Workers Static Assets, use `npx wrangler login` and `npm run deploy`. The configured Worker name is `root-v2-0`.
- Keep account credentials out of the repository. The game itself needs no API keys, analytics, server database or external asset hosting.

## Scope

The uploaded Unity Android build contained native libraries and assets. This project runs a separate JavaScript rules engine. It supports the Marquise, Eyrie, Alliance and Vagabond. Cats and Eyrie occupy the first two seats. The other seats join in order.

This version uses a 2D board with fixed setup, a subset of the standard deck, simplified crafting and battle timing, automatic card and casualty selection, and a simplified Vagabond action and quest system. The computer opponents use weighted legal actions. Online accounts, network multiplayer, campaigns, expansions, alternate maps, dominance victories, the native 3D scenes and Android modifications are outside this build. Save files are local to this version.

## Credits

Original game by Cole Wehrle, illustrated by Kyle Ferrin, published by Leder Games. The digital adaptation is by Dire Wolf. The title, menu, portraits, interface sprites, audio and body typeface are adapted from the supplied Root v2.1.5 APK. The autumn board, card faces, tabletop tokens, title typeface and data references come from the [earlier Root project](https://github.com/cristimarin9-blip/root/tree/0888016afb3e576f4adeca9d52206266007f20dc) by Cameron Eldridge. Original materials belong to their respective owners. No Android binaries are distributed with the browser build.
