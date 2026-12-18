# HR Has Entered the Chat

An original hidden-role party game for 5 to 10 players. Moles at the made-up chip giant Quarkwell Chips try to smuggle five chip secrets to China, which drags CEO Dex Marlow in front of Senator Hoot's Congress committee. Loyal Engineers win by shipping five clean launches or by firing the hidden Fixer.

Play on one phone (pass it around) or online, each friend on their own phone with a 4-letter room code.

- `index.html` is the built game (open it or serve the folder). `src/` holds the source; `node build.js` rebuilds `index.html`.
- `node test/sim.js 1000` plays random games to check the rules.
- Online play uses PeerJS (MIT, vendored as `peerjs.min.js`, licence in `peerjs.LICENSE.txt`).

All characters, companies and places in the game are made up.

## First game
- **Learn in 3 minutes:** a guided practice round on the home screen. You play the Lead, split the files, ship, see a leak, give an HR statement and vote in the inquiry. Wrong moves get a short explanation and a retry.
- **Starter rules** (the default edition until you pick another): the core game only, with no Mailroom, side missions or scandals.
- **Why it matters tips:** a short tip under each step of a real game. Turn them off in the Menu.

## Mailroom and fired players

Each shipment, one player who isn't on the team (two with 8 or more players) works the mailroom and secretly sees how many of the 4 files are leaky. Fired players still vote in HR inquiries.

## Headlines

There are 118 headlines (59 clean launches, 59 leaks). None repeats within a game.

## HR clock
After a leak, once both HR statements are shown, a 30-second clock runs on every phone while the Lead and Partner explain themselves. Anyone can tap Skip or Restart on their own phone. Voting is open the whole time.

## After Hours (18+)

New hosts start in After Hours. Choose Classic on the title screen for the original office comedy. The host sets the edition for the whole table. Saved matches retain their own rules.

Dex is sleeping with a fictional engineer called Night Shift. The first, third and fifth nominations reveal parts of one conversation. Tap Dex’s messages to revisit it and the office gossip. Each story ends with a message from Mrs Marlow. The eight threads and 54 incidents use fictional adults, independently of custom player names and photos.

Night Shift and the Ex are dealt independently of team allegiance. At the first HR inquiry, both statements are locked before the table votes on exposing a screenshot. Night Shift gets three votes and everyone else gets one. A tie buries the screenshot. Publishing reveals who plays Night Shift and the two files passed to the Partner. The Ex privately knows the handoff either way. Neither secret part changes the win conditions.

Run these checks after rebuilding with `node build.js`.

- `node test/afterhours.js`
- `node test/sim.js 2000` for Classic
- `node test/sim.js 2000 --night` for After Hours
