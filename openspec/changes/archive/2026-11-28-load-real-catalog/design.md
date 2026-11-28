## Context

- MACA sent:
  - their quoting workbook, with two price tables;
  - a list of flowers and supplies;
  - 22 technical sheets of bouquets with recipe, technique, wrapping and photo.
- The engine is validated to the cent against the main tab of the workbook (D-030).
- The app imports flowers and supplies from CSV (CA-CAT-07) and keeps bouquet photos in an encrypted queue (#110).

## Decisions

1. **A package file, not new sync paths.**
   - The package is plain JSON that the app turns into ordinary `material` and `model` writes.
   - The server, the protocol and the data model do not change, and every write passes the dictionary and syncs like a hand edit.
2. **Plan, then load.**
   - `planCatalogPackage` is pure and shared. It decides everything before the first write: what to create, what already exists by normalized name, and what is rejected and why.
   - The screen shows that plan; the load only executes it.
   - A bouquet that names an unknown flower is rejected whole.
3. **Idempotent by name.** Loading the same file again creates nothing. Editing in the app is the way to change a loaded item.
4. **Photos as the app keeps them.**
   - Each bouquet photo is at most 400 KB, typed by its first bytes.
   - It is stored with `keepImage` under a new random key and uploaded after the next successful sync, exactly like a photo taken in «Ramo».
5. **Real data stays private (D-048).**
   - The builder script, the package, the review list and the photos are in `docs/residencia/private/catalogo-real/` (ignored).
   - Versioned tests use fictitious packages only.
   - The load into an account is an operation with sanitized evidence: counts, never prices or names.
6. **Normalization rules for MACA's files** (in the private builder):
   - prices from the validated main tab;
   - the other tab only for what the main tab lacks, flagged;
   - filler varieties to «Surtido» and eucalyptus to «Follajes», as MACA confirmed;
   - every assumption listed for «Revisar lo precargado» in the session (D-027).
7. **Web only, for now.** Loading a file is a one-time task done from the browser. The phone receives the catalog through sync. A document picker on the phone would need a new native dependency without a need.

## Risks / Trade-offs

- **[A wrong assumption in the normalization]** Each one is listed for MACA's review, and everything stays editable in the app.
- **[A partial load if the browser closes midway]** Items written before the stop stay. Loading again creates only what is missing, because existing names are skipped.
- **[KV writes]** 22 photos are 22 writes, far below the free tier's 1,000 a day.
- **[Real data in a branch]** The privacy sweep checks the diff before every commit and push.
