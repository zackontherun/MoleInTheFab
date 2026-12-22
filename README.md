# HR Has Entered the Chat

A hidden-role party game for 5 to 10 players. Quarkwell sells AI chips. Can the Loyal Employees deliver five orders before the Spies smuggle five shipments to China?

[Play Standard](https://zackontherun.github.io/MoleInTheFab/?mode=starter) · [Play After Hours (18+)](https://zackontherun.github.io/MoleInTheFab/?mode=after-hours)

## How to play

1. A customer places an order. The team leader picks a teammate. Everyone votes on the pair. If they don't get a majority, the next leader proposes a pair for the same order. After two rejections, everyone chooses between the last rejected pair and one new pair. A tie picks the new pair.
2. The two teammates decide in private. Loyal Employees always deliver. Spies know each other and can choose **Deliver to customer** or **Smuggle to China**.
3. Both must deliver for the customer to receive the order. One Spy can steal the entire shipment. Every order scores one point, regardless of the price or number of chips.
4. After a theft, question the pair. Vote to suspend one suspect for two rounds or choose **Nobody**. The option with the most votes wins. A tie suspends nobody. Suspended players can still vote.

Tap any portrait for completed public votes. Order history shows which pairs handled the shipments. At the end of the game, it reveals who stole each one.

**Standard** and **After Hours** share the same rules. In After Hours, Hensen Juang’s latest affair unfolds in the staff chat after the first three completed orders, with a final exchange at game over. Tap **Read Hensen’s group chat** to catch up. These stories use the fictional cast even when players supply their own names and photos. Office chat never reveals a secret decision or changes the score. The characters and orders are fictional.

**Classic** keeps the original file deck, Fixer, mailroom, HR statements, powers and side missions. Previous After Hours saves still use the old file rules. Start a new match to play with chip orders.

## Getting a group together

- Try the guided round, including one turn as a Spy, to learn what each player can deduce after a theft. To practise against bots, choose a role and lead the first round, or choose Random for a normal deal.
- Play on one phone by passing it around for private choices. Vote and argue out loud.
- To play on separate phones, host an online room and share the QR, invite link or four-letter room code. The host chooses the edition and advances shared results. In HR, hear both sides for 30 seconds or let the host open voting early.

### Recovering a room

Keep the host tab open. A guest can tap Rejoin from the same browser. If someone drops out, open Players and connections to let a bot cover their seat. Returning players take their seats back. If the host refreshes, use Restore room in that tab and ask guests to reconnect. The host snapshot expires after six hours and needs session storage. Ending the room clears it. The game cannot migrate to a different host.

Rooms use public MQTT relays and a direct PeerJS fallback. Use nicknames and the illustrated cast when you want to keep personal information private. QR images are generated in the browser. Everyone should load the same release.

## Development

Edit the files in `src/`. Rebuild the single page and run the checks with Node.js.

```sh
node build.js
node test/starter.js
node test/afterhours.js
node test/party.js
node test/sim.js 1000 --starter
node test/sim.js 1000 --night
node test/sim.js 1000 --classic
```

Serve the repository root to test `index.html` with the shared cast and online rooms. The optional room QR uses the QRCode module from qrcode-terminal 0.12.0 (see `room-qr.LICENSE.txt`). Direct connections use PeerJS (MIT, vendored as `peerjs.min.js`, licence in `peerjs.LICENSE.txt`).
