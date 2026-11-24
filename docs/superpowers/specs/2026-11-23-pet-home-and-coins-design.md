# Pet home and coins (v2.4.0)

## Why

Looking after the pets became a chore: needs drain in hours, every top-up is a tap that spends a storage item,
and neglect costs bond. The couple has little time. Pets should look after themselves through things you buy
for their home, restocked about once a week, so that visits are for fun and bonding, not upkeep.

## Decided with the owner

- You buy things for the pets' home (auto feeder, water fountain, toys, bed). They keep the pets fed, watered
  and content on their own. Feeder, fountain and toys run out and are **restocked about weekly**.
- **Cosmetic upgrades** (styles for the items) change only the look.
- **Coins** are a new in-app currency for everything pet related. Every activity earns coins.
- **Stardust measures your bond** and is only for the galaxy. It comes from shared activity and from the
  **number of days together**. One activity can give both.
- After updating, **all stardust spent on pets is refunded** to the galaxy wallet.

## Calls made (not discussed, owner said "everything else is fine")

- One coin wallet for the couple (`coins`), not one each. Storages (`stores`) are retired.
- Converting old storages: every food, drink and love item left becomes 3 coins, plus a welcome of 100
  coins, and a free starter feeder and fountain, each filled for 3 days.
- Refund: the adoption price of each current pet's slot (0, 200, 500). Released pets can't be counted
  reliably (the log is capped) and are not refunded.
- Items are shared by the home, not per pet. More pets empty them faster.
- **Feeder** holds food up to 80 hunger, **fountain** water up to 80 thirst, **toys** love up to 60 (content,
  not glowing: the rest comes from you). **Bed** is a one-time buy: love falls 25% slower and pets sleep in it.
- Stock is kept in need points. A refill fills to 7 days at the current number of pets.
  Refill price per pet per day: food 6, water 4, toys 3 coins. Buying: feeder 120, fountain 100, toys 80,
  bed 150. Styles: 60 to 140 coins.
- Hand care stays for visits and is what grows bond: feed and water cost 1 coin each, cuddle is free once an
  hour per person per pet, pats stay free on their 30 (or 20) minute wait. Adoption costs 300 and 800 coins.
- Coins per activity (same daily caps as before): mood 4, note 6, picture 3, game round 3, tracked date 25
  (to each of you, so 50). Soulmate gift: 15 coins.
- Stardust per activity stays (mood 3, note 5, picture 2, round 2, date 15, shared-mood bonus 5).
  **Days together**: on the first load after the update, 1 stardust per day together so far (at most 1000);
  then every new day together gives 2 stardust plus 1 per full year together (at most 7).
- Notifications: the "is hungry / thirsty / lonely" ones go. New: "the feeder (fountain, toys) runs out in
  about a day", once per time it runs low. A sulking pet still notifies.

## How it works

All in the couple's cosmos document on the server (`backend/src/cosmos.ts`), where needs are already
computed at every load, so both phones always agree.

- `Cosmos.coins`, `Cosmos.home = { feeder?, fountain?, toys?: { stock, style }, bed?: { style } }`,
  `Cosmos.styles: string[]` (owned), `Cosmos.econ = 1` once migrated, `Cosmos.daysPaid`.
- `tickPets`: after the usual decay, each stocked item tops its need back to its level and spends stock.
- `migrateEcon(c, now)` runs on load when `econ` is missing.
- `applyDays(c, days, now)` after milestones.
- Endpoints: `POST /cosmos/shop/buy {item}`, `/cosmos/shop/refill {item}`, `/cosmos/shop/style {item, style}`.
  `GET /cosmos` adds `coins`, `home` with `daysLeft` per item, and the `shop` catalog with prices.
  `/sync`'s summary adds `coins` and `home` (for notifications and Today).

## App

- Pets screen: a coins pill in the header; care buttons Feed (1), Water (1), Cuddle (free, hourly), Pat.
  The storage card becomes the **Home** card: each item with days left, a Refill button and its price,
  and a Shop sheet for buying items and styles.
- The pet stage shows the home: feeder bowl, fountain, a toy for the species, and the bed under the pet,
  each drawn in its style.
- Notifier: low-stock notifications replace the needs ones.

## Not doing

- Automatic refills (that would make coins pointless).
- Per-pet items.
- Refunding released pets.
