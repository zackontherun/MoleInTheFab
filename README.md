# HR Has Entered the Chat

A hidden-role party game for 5 to 10 players. Quarkwell sells AI chips. Can the Loyal Employees deliver five orders before the Spies smuggle five shipments to China?

[Play Starter](https://zackontherun.github.io/MoleInTheFab/?mode=starter) · [Play After Hours (18+)](https://zackontherun.github.io/MoleInTheFab/?mode=after-hours)

## How to play

1. A customer places an order. The team leader picks a teammate. Everyone votes on the pair. If they don't get a majority, the next leader proposes a pair for the same order.
2. The two teammates decide in private. Loyal Employees always deliver. Spies know each other and can choose **Deliver to customer** or **Smuggle to China**.
3. Both must deliver for the customer to receive the order. One Spy can steal the entire shipment. Every order scores one point, regardless of the price or number of chips.
4. After a theft, question the pair. Vote to suspend one suspect for two rounds or choose **Nobody**. The option with the most votes wins. A tie suspends nobody. Suspended players can still vote.

Order history shows which pairs handled the shipments. At the end of the game, it reveals who stole each one.

**Starter** and **After Hours** share the same rules. In After Hours, Hensen Juang’s latest affair unfolds in the staff chat after the first three completed orders, with a final exchange at game over. Tap **Read Hensen’s group chat** to catch up. These stories use the fictional cast even when players supply their own names and photos. Office chat never reveals a secret decision or changes the score. The characters and orders are fictional.

**Classic** keeps the original file deck, Fixer, mailroom, HR statements, powers and side missions. Previous After Hours saves still use the old file rules. Start a new match to play with chip orders.

## Getting a group together

- Try the guided round to learn what each player can deduce after a theft. To practise against bots, choose a role and lead the first round, or choose Random for a normal deal.
- Play on one phone by passing it around for private choices. Vote and argue out loud.
- To play on separate phones, host an online room and share the invite link or four-letter room code. The host chooses the edition.

## Development

Edit the files in `src/`. Rebuild the single page and run the checks with Node.js.

```sh
node build.js
node test/starter.js
node test/afterhours.js
node test/sim.js 1000 --starter
node test/sim.js 1000 --night
node test/sim.js 1000 --classic
```

Serve the repository root to test `index.html` with the shared cast and online rooms. Online play uses PeerJS (MIT, vendored as `peerjs.min.js`, licence in `peerjs.LICENSE.txt`).
