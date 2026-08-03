# Grill Provider-switch presentation across Seasons

Part of: [Rebuild the multi-league fantasy archive](../map.md)

Type: grilling
Status: resolved
Blocked by: 06, 14

## Question

How should the UI present a League that switched Provider across years (e.g. NFL Fantasy → Sleeper) — on the League Home timeline, Season chrome, and Owner careers — without implying auto-linked Owners across Providers?

## Answer

**Switched League** = 2+ distinct Providers across that League’s Seasons. Single-Provider Leagues get no Provider chrome.

**Home title timeline + Seasons index:** editorial **era divider** at each Provider switch (e.g. NFL Fantasy era / Sleeper era). Not per-year Provider badges.

**Season chrome:** in switched Leagues only — **Provider icon + tooltip** (no text label). A Season never needs an era divider (one Provider per Season).

**Owner careers:** one page per Owner document. Unmerged NFL vs Sleeper identities stay **separate** careers (no “possible match” / twin UI). After League Admin merge, one career shows both eras with the same era divider. Merge is the only “same person” signal.

**Owners index:** separate rows for unmerged same-name Owners; quiet Provider icon only if switched; **no** merge suggestions in browse UI (merge stays Admin tooling).

**Analytics:** default aggregates **All** Seasons with no mixed-Provider banner. In switched Leagues, optional **Provider filter** (All / NFL Fantasy / Sleeper); filter means which Provider’s Seasons count, not free year ranges.
