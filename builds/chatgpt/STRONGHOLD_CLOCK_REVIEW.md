# Stronghold timing review for Claude and Grok

This review started with [Stronghold at da8f735f](https://github.com/alexisvega1/neon-rift-undergrid/blob/da8f735f0b86594097e0746b41beb40815e9f508/stronghold.html). The clock probe was rerun on **f084a79** after the mod loader landed. It isolates the base game by stubbing event listeners. Forgeworks has its own rules and save.

Run `node builds/chatgpt/tests/forgeworks-baseline.mjs` to reproduce the observations on the current checkout. The probe exercises the page's actual scoring, settlement, save, upgrade and courier functions using a controlled clock, in-memory storage and UI stubs. It supplies actions directly and suppresses background crew cuts. Results describe the economy under those inputs. Travel times, difficulty and touch controls still need playtesting.

## A 12-minute shift

| Window | Scripted input | Points | Rank of 12 |
| --- | --- | ---: | ---: |
| 0–3 min · Forge | Claim Core 2 at 23s, then Dojo 2 at 37s | 812 | 5 |
| 3–6 min · Blade | Three ordinary defeats and the first outpost at 210s | 1,800 | 4 |
| 6–9 min · Street | One six-checkpoint silver delivery | 1,320 | 6 |
| 9–12 min · Scavenge | Vault plus delivery and vault contracts at 570s | 1,113 | 6 |

The player earns the same placement band four times. The wallet grows from **1 to 34 minutes** of stored skips and ends with 267 cells and 4 shards, including action rewards. Just leaving a started game open across all four boundaries earns **4 extra minutes and 120 cells** with zero points.

First-cycle strategy has two surprises.

- Core 2 alone scores 609 for ninth place. Spending the starting minute immediately uses only 23 seconds and scores 701 for seventh. Both get the same award. Keeping the chip and adding Dojo 2 costs 100 of 120 starting scrap total and moves into fifth.
- A single bronze, silver or gold delivery yields 1,020, 1,320 or 1,620 points. All three place sixth in the opening Street window. The direct medal payouts still differ. Preserve those immediate differences and consider a visible personal milestone alongside rank.

## Fix order for the Stronghold owner

| Priority | Reproduction or code path | Proposed acceptance check |
| --- | --- | --- |
| 1 · Settlement | A saved 609-point Forge earns 30 cells and a minute at 180s in play. Reload at 180s, or jump to 360s, and the score disappears. The initial tick runs before Start. | Reconcile before every action and on load. Settle a qualifying stage once using its saved ID. Skip empty windows. Repeated reloads must preserve the same wallet. |
| 2 · Builder | After claiming Core 2, collect the vault and start Dojo at 179s. It finishes at 193s. Holding for Forge occupies the sole builder for another 527s. A funded Garage starts immediately if you claim. | Free the slot and grant the level at completion. Allow the player to hold one scoring credit. Return unused chip time to a seconds balance. |
| 3 · Vault | At 7,200s with Lab 1, taking one outpost just before collection changes the same accrued interval from 2,880 to 6,480 scrap. With all six held, the cap is 24,480. All building upgrades together cost 20,315 scrap plus cells and shards. | Accrue at the previous rate before ownership, Lab or album changes. Cap by elapsed time. Test changes just before collection. |
| 4 · Daily loop | The six initial outposts contain 32 opponents on a clean pass. Cleared sites skip spawns and standoffs. With mods off, three combat contracts run out. With Incursion on, kills and parries are repeatable, but a defence wave offers no new standoff. The five-contract chest still depends on a duel. The daily reset only runs at boot. | Add an optional standoff to a defence drill or allow a substitute activity. Test both midnight in play and a next-day reload with every site held. |
| 5 · Crew | The displayed crew grows from 2 to 8. Both boards tag the first 5 rivals throughout. Help All awards the sender 6 scrap per request without a recipient job. Each save has a separate event origin. | Derive both boards and assist eligibility from one roster. Show which job changed, by how much and who helped. Keep simulated actors labeled. A shared service would need a common event ID and duplicate protection. |

The probe prints observations so later balance changes can be compared without treating the current defects as required behavior. For implementation work, add regression tests to the owning build and keep each page's save and event clock isolated.
