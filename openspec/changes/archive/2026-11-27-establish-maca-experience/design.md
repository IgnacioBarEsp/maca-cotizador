## Context

The logic of the catalog (repository, dictionary, pricing engine, sync, encryption and lock) was validated in C4 and stays. What changes is everything the florist sees. The ground truth is:
- the deck given to MACA;
- the alpha prototype with its «Artesanía Floral» system;
- direction B, chosen by Ignacio on 26 November.

## Goals / Non-Goals

**Goals:**
- An interface that looks like MACA and speaks like a florist, built on reusable components so the quoter and orders can be built quickly in the next blocks.
- Bouquet photos that both devices see, within the free tiers.
- A check that keeps system words out of the interface for good.

**Non-Goals:**
- The quoter, quotes and orders.
- New data fields or migrations.

## Decisions

1. **One theme module and one component kit.** Colors, type, spacing, radius, shadow and motion live in `theme.ts`. Every screen composes `kit.tsx`, so a later screen cannot drift from the system.
2. **Fonts bundled with the app** through `@expo-google-fonts` and `expo-font`, so they work offline. The web service worker precaches them.
3. **Icons and flowers in `react-native-svg`.** The line icons always carry a text label. A bouquet with no photo shows the deck's flat flowers, chosen by its id, so it keeps its look until it has a photo.
4. **Motion with the built-in `Animated`** instead of adding Reanimated. The press feedback, durations and curves follow the tokens of the skill *charles-ux-animation*. Frequent actions (− and +) answer without animation, and «reducir movimiento» turns every animation off. Reanimated is reconsidered only if a gesture needs it.
5. **Photos apart from the records.**
   - The record stores only `photoKey`, a 32-hex random key. The photo bytes go to Workers KV through an authenticated endpoint, write-once per key: an identical retry is accepted and a different image is refused.
   - On the device the photo is kept encrypted in the store's meta table, with an upload queue that is drained after each successful sync.
   - The other device downloads a photo the first time it shows it, and keeps it.
   - WebP keeps the transparent background of MACA's cut-out photos. iOS saves JPEG.
6. **Vocabulary test over the sources.** It reads the visible strings and JSX text of the interface files and fails on the glossary's banned words. Code tokens and interpolations are ignored.
7. **Navigation:** Cotizar, Catálogo and Más for now. Cotizaciones and Pedidos are added when they exist, instead of showing empty tabs.

## Risks / Trade-offs

- **[Photo storage on the device]** Base64 in the meta table costs about 33 % more space. It is accepted for up to tens of bouquets; a size check keeps each photo at 400 KB or less.
- **[An orphan photo key after a revert]** It is harmless: KV keeps the bytes unused, and the rollback says so.
- **[The vocabulary test can miss a word built at run time]** It is complemented by the florist-eyed adversarial review.
- **[Workers KV free tier: 1 GB and 1,000 writes a day, shared with the deletion log]** A replaced or abandoned photo is never deleted yet. At 400 KB per photo, 1 GB holds about 2,500 photos, far above a catalog of tens of bouquets. A cleanup of orphan keys is planned before the catalog grows.
- **[Any linked device can read any photo]** This is intended: the two accounts belong to the same business and every photo belongs to its catalog.
- **[Safari on iPhone does not encode WebP]** There the photo becomes a JPEG over the frame color. The type label always comes from the real bytes.
- **[Core `Animated` instead of Reanimated]** The skill `animate-expo` (D-047, decided with the quoter) asks for Reanimated on the UI thread. The press feedback moves to Reanimated in the quoter change. The − and + already answer without animation.
