# SIGNAL//BREAK 0.2.20 combat and PC beta

## Result and checkpoints

The combo scheduler now closes exhausted chains. The desktop edition adds direct right-click Churn, a separate Reserve control and a skippable boot wordmark. Enemy hand interference consists of three mechanics, and each boss uses its own phase patterns. The game retains 82 playable cards, 41 relics, 28 enemies and variants, six bosses, 17 EX recipes, ten build directions, ten starting relics and 27 achievements.

| Checkpoint | Reference |
| --- | --- |
| Verified 0.2.19 project baseline | `9c98c23aa5da45a442a4c5f2fa1264a1df5f98e9` |
| Previously verified Windows beta | `pc-candidate-0.2.19-r3` |
| Combat and interface implementation | `524583e4f58c2a37a99679fc755888ba5e8b503e` |
| Card-rank visibility correction | `f8d273e` |
| Bilingual fixed-encounter dialogue | `f0cdd9e` |
| Final source with concise Reserve reasons | `67c770724d7b00d56b34f1b17be23f79aa15aaa2` |
| Committed web, offline and Swift distribution | `77d44faf98bf4611feaf8bd05efcb44994b57fe8` |

The web build shows the final source stamp. Windows CI rebuilds the same game sources from the distribution commit, so its title and package provenance identify that distribution commit. Both are on `claude/adoring-newton-e9l4sf`.

## Combat behavior

| Area | Behavior in 0.2.20 |
| --- | --- |
| Invalid action | Hand and Reserve reflect current scheduler legality. Rank, ownership, Momentum and other restrictions receive compact explanations. Attempting to play an invalid card leaves cards, queue, Flow and Momentum alone. Stumble and its feedback are removed. |
| Exhausted chain | The engine waits for queued and executing attacks, their effects and the resulting draws. It checks legal offense in hand and Reserve, an affordable rank rewind that enables a follow-up, and Ready unused heroes with a legal basic Relay opener. Ordinary support can perform independently. A filled queue does not prove that the chain is exhausted. |
| Ending | A single basic closes with Recovery and no payout. Two or more executed attacks ending on a basic auto Cash Out. An Arte ending auto Perfects. The player can still end a qualifying chain early. |
| Flow | Expiration with an available follow-up forfeits ordinary basic payout. Momentum is retained. An Arte ending still counts as a Perfect. Long Fuse pays half of a qualifying basic-ended chain's damage on expiration. |
| Churn | Lock prevents play and permits Churn. Charges, regeneration, prepared draws and free Glitch removal remain. Churn neither removes Flow nor advances enemy ATB directly. Oiled Bearings refunds the first charge actually spent each battle. |
| Cash Out | Payout uses the executed sequence and qualifying modifiers. The 25% spare-time bonus and unconditional Guard are removed. Quick Exit gives +30% payout and +2 Momentum on a qualifying ending of at least three attacks. Quick Settlement uses at least three executed attacks and a Cross. A lethal payout records its ending and recipe once. |
| Hand interference | Lock blocks uncommitted cards temporarily, Scramble changes suits, and Glitches are inserted into the draw pile. Hand-slot Jam, Churn Snare, Reserve Latch, Flow theft, Citation and enemy rank changes are removed. Player-driven re-gauging and Techniques still operate. |
| Bosses | The eleven run-profile adaptations and the Core's profile-dependent attack are removed. All six bosses retain distinct attacks and phases. The Regent Locks. The Tyrant uses armor and Guard. The Auditor Locks and sweeps the party in Strict Mode. The Array reflects damage and splits. The Corruptor changes suits and produces Glitches. The Core alternates fixed disruption, barriers and heavy attacks. |
| Routing and prep | Blackout cannot generate. Brace Protocol, Scout Report and Tuned Opening are the three remaining choices. Scout Report delays the opening action by four ATB seconds and Exposes the boss for six seconds. Volatile is unavailable. |

The tests exercise the normal engine commands, including a held slot that draws a valid follow-up, a Reserve Arte, a real Relay, an affordable rewind, locked openers, cancellation and repeated invalid inputs. Independent healing still uses the selected Ready performer and resolves at the scheduled contact.

## Content dependency audit

| Catalogue | Affected entries and their disposition |
| --- | --- |
| Cards and grafts | All 82 playable card definitions and the 11 graft definitions are retained. The change to enemy Scramble preserves temporary variant effects and removes only enemy rank rewriting. Permanent grafts and player rank changes remain. |
| Relics | Oiled Bearings refunds one spent Churn charge per battle. Long Fuse applies half Cash Out damage on an expired chain ending on a basic with at least two executed attacks. Auditor’s Seal retains the first-Perfect Momentum award and loses its retired Citation immunity. |
| Mutations | Quick Exit keeps its 30% damage bonus. Its 2 Momentum now checks for three executed attacks. |
| EX recipes | Quick Settlement keeps its ID, one Churn charge and extra 25% of payout damage. It now needs three executed attacks, a Cross and Cash Out. Interference Reversal, Salvage Circuit, Switchyard, Safety Interlock, Second Wind and the rest of the 17-recipe catalogue keep their recognition and effects. |
| Ordinary enemies and elites | Interference Mite uses Static Lock. Churn Snare uses Crosswire. Suit Scrambler uses Suit Shuffle in place of its rank move. Latch Wisp uses Wisp Flicker. Archive Censor's Misfile and Rank Eater's Devour Signal change suits only. Choir Engine's Feedback deals four damage to each hero. |
| Bosses | Clockwork Regent's Escapement Locks one card and hits for six. Scrap Tyrant's Compactor is a direct hit and Grind Gears gives 12 Guard. Protocol Auditor's Protocol Check Locks and strikes. Strict Mode adds the party sweep. Mirror Array retains its reflect-and-split phases. The Corruptor's Signal Bleed and Rewrite change suits. Signalbreak Core uses Carrier Pulse, Signal Sweep and Terminal Barrier in place of Flow theft, Citation and Counter-Strategy. |
| Adaptations | Chain Dampener, Payout Audit, Guard Piercer, Churn Tax, Suit Filter A and B, Relay Jammer, Momentum Siphon, Flow Clamp, Reserve Seal and Hardened Locks cannot appear in a new battle. Their names are still available to historical summaries. |
| Campaign | Blackout is removed from route generation. Overcharged, Redline, Wildcard and Signal Scramble are retained only as historical preparation labels. Scout Report has a fixed setup effect. |
| Achievement | Break the Bulwark uses the historical `adapt_break` ID and its associated Steam ID. Qualification now uses a boss Guard break in a completed encounter. |

## Compatibility and presentation

- Run save v9 replaces Blackout with an unmodified node without changing routes or assigned encounters. An existing Volatile decision retains any already-applied HP or acquired card and its historical entry. Its retired temporary combat modifiers are removed. Earlier supported fixtures still preserve card instance IDs, upgrades, grafts, rank and suit changes, deck contents and campaign location.
- The achievement ID `adapt_break` and the Steam package ID stay stable. **Break the Bulwark** now awards credit for breaking a boss's Guard with damage in a completed encounter. Earlier earned achievements remain. Existing Museum history and Journal records retain their IDs.
- The skippable desktop introduction uses a short wordmark reveal and a synthesized signal cue through the existing sound bus. Reduced Motion disables the reveal animation and shortens the introduction. Mute applies to the cue.
- The title uses its own panel width. On the packaged Electron viewport check, the old wordmark overhung the right edge by 99.8 CSS pixels at 1920×1080 through 3440×1440. The updated title had 58.5 CSS pixels of clearance at all five tested desktop sizes. The subtitle describes the game, and the stamp sits below the menu.
- On wide desktop layouts, shared HP sits beside Momentum, Guard and the action controls. A visual check exposed a collision between the new Reserve button and the rank badge. The button moved to the artwork area and a collision assertion was added. Reward comparison and confirmation controls sit closer to the cards. The campaign map distinguishes available paths, current and travelled nodes through line style, markers and accessible names.
- Right-clicking a hand card performs one Churn. The adjacent ↑ control and the configured shortcut store cards. The battle hand, Reserve and next-card preview have no detail menu or long-press inspector. Enemy forecasts and noncombat Deck inspection remain. In the touch fixture, a disabled tap made no state changes, a hold opened no inspector, a downward swipe Churned exactly once and an upward swipe stored exactly once.
- English is the default even on a Russian-locale browser. Explicit Russian selection survived offline reload. Across 667×375, 740×360, 844×390 and 1194×834 Chromium viewports, essential hand card effects and restrictions measured at least 12 CSS pixels in both languages.

## Comparative balance

The campaign comparisons used identical initial seeds and policy settings. Later matchups and offers can diverge when removed traits and enemy abilities change random draws. These aggregate results measure the combined changes. Controlled regression tests isolate the rules in the table above. No human difficulty or readability outcome is inferred from the automated policies.

| General policy | Victories, out of 60 | Reached Act III, out of 60 | Net HP lost per encounter | Seconds per encounter | Flow expirations per encounter |
| --- | ---: | ---: | ---: | ---: | ---: |
| Quick | 60 → 59 | 60 → 60 | 3.52 → 5.08 | 27.36 → 28.42 | 0.03 → 0.01 |
| Regular | 47 → 49 | 59 → 60 | 8.24 → 9.04 | 38.07 → 38.41 | 0.10 → 0.02 |
| Learner | 28 → 37 | 54 → 58 | 14.27 → 14.05 | 37.92 → 38.65 | 0.42 → 0.15 |

General campaign seeds were 1001–1030 and 2001–2030. In the separate 2.5-seconds-per-card learner opening study, both versions won all 120 battles across the tutorial and five early encounter groups. The lowest median enemy-action gap among those groups was 2.43 seconds in both versions. Mean timed-out combo share fell from 5.75% to 3.07% across those groups. The encounter fixtures used matched starting decks and enemy configurations.

| Build focus | Wins, out of 60 | Lead tag, out of 60 | Tagged cards held at finish | Signature per encounter, first 30-seed set |
| --- | ---: | ---: | ---: | --- |
| Rank Ladder | 54 → 51 | 60 → 60 | 11.4 → 11.8 | Steps 5.4 → 5.2 |
| Suit Switching | 52 → 48 | 55 → 58 | 8.6 → 9.6 | Crosses 7.1 → 7.1 |
| Relay Echo | 44 → 36 | 56 → 59 | 10.1 → 10.6 | Relays 7.0 → 6.9 |
| Momentum Burst | 48 → 50 | 58 → 59 | 10.4 → 10.4 | Momentum spent 34.5 → 34.5 |
| Flow Extension | 45 → 42 | 57 → 56 | 10.2 → 10.2 | Bonus Flow seconds 2.5 → 2.9 |
| Churn Engine | 49 → 52 | 60 → 60 | 13.9 → 14.6 | Churns 1.2 → 1.1 |
| Reserve Strategy | 48 → 54 | 60 → 57 | 10.2 → 10.2 | Reserve plays 4.1 → 4.3 |
| Guard & Counter | 56 → 60 | 60 → 60 | 14.6 → 15.3 | Guard gained 63.5 → 62.3 |
| Cash Out | 60 → 52 | 54 → 52 | 7.7 → 7.7 | Cash Outs 1.3 → 1.7 |
| Interference Exploit | 36 → 38 | 58 → 59 | 12.1 → 12.4 | Interference payoff cards 8.7 → 8.9 |

The focused study used two 300-campaign samples per version with ten strategies rotated across normal procedural offers. The two sets used different seed ranges. A separate acceptance run passed the focused formation and execution criteria for all ten builds. Each count includes wins earned through actual campaign progression, with no card injection.

**Tradeoffs.** Cash Out is still used frequently and wins 52 of 60 focused campaigns after losing its universal defense. Guard & Counter now leads the focused policy at 60 of 60. Relay Echo's win loss repeated on both seed ranges while its formation and Relay frequency held. Interference Exploit and Relay Echo had the lowest completion rates in this sample. The data support working acquisition and execution for those builds, with uncertainty about comparative strength. The learner reached Act III more often. Among learner runs reaching Signalbreak Core, 11/13 and 15/18 prevailed respectively, so this sample does not establish an easier final boss.


A controlled starter-card sample held the enemy and draw order constant. Weak → Medium → Strong into manual Cash Out went from 47 damage and 6 Guard to 42 damage and 0 Guard at the same 1.80 seconds. Both versions granted 6 Momentum by the end. Adding Scrapfall before Perfect stayed at 50 damage, 8 Momentum and 2.40 seconds. Cash Out remained faster in this example. The Arte had greater damage and Momentum, and the difference in damage per second narrowed from 26.1 versus 20.8 to 23.3 versus 20.8. The comparison includes the recipes that actually activated. [Controlled sample](evidence/finishers.jsonl)

In the regular-policy campaigns, the game averaged 1.04 Cash Outs and 5.18 Perfects per encounter. Of these, 0.24 Cash Outs and 2.02 Perfects were flagged automatic. It also averaged 0.67 single-attack endings. Voluntary finish commands fell from 4.94 to 3.85 per encounter. Average learner Momentum generated and spent changed from 35.51 and 27.08 to 36.86 and 28.96. Stranded-hand Churns for learners fell from 0.11 to 0.09 per encounter. Quick-policy stranded-hand Churns rose from 0.11 to 0.24, and quick-policy time with all heroes recovering rose from 0.21 to 0.49 seconds per encounter.

Enemy actions per encounter were 4.77 → 4.92 for quick, 6.89 → 6.93 for regular and 7.15 → 7.03 for learner. Learner Guard absorption was 23.95 → 24.10, executed Artes were 8.91 → 9.59, and EX activations were 4.91 → 5.29 per encounter. The basic attack catalogue, starter deck, draw weights and reward algorithm were preserved. Card availability can still change with route and combat RNG. Stranded-hand Churn measures how often the policy chose to cycle a stranded hand.

| Learner boss | Victories per encounters reached | Net HP lost per encounter |
| --- | ---: | ---: |
| Clockwork Regent | 24/24 → 24/24 | 13.0 → 24.0 |
| Scrap Tyrant | 36/36 → 36/36 | 17.1 → 18.4 |
| Protocol Auditor | 27/30 → 30/30 | 33.6 → 24.0 |
| Mirror Array | 27/28 → 28/30 | 31.7 → 30.6 |
| The Corruptor | 17/19 → 22/24 | 14.7 → 18.6 |
| Signalbreak Core | 11/13 → 15/18 | 34.7 → 37.3 |

These are conditioned on reaching each boss and include defeats. Later-phase comparisons contain different survivors, decks and resource totals. The samples do show substantial movement in Regent and Auditor attrition, without isolating the causal effect of each intent change.

## Reproduction

    npm ci
    npm test
    npm run build:ios
    npm --prefix desktop ci
    npm --prefix desktop run package -- win32 x64
    node tools/accept8.mjs runs
    node tools/phase12-balance.mjs /tmp/primary.json 1001 30
    node tools/phase12-balance.mjs /tmp/holdout.json 2001 30
    node tools/simulate.mjs 300 1 regular --build=each --tactics
    SB_SEED0=300 node tools/simulate.mjs 300 1 regular --build=each --tactics
    node tools/pacing.mjs 20 --only-slow --act1 --pace=2.5 --json
    node docs/pc-beta-combat/measure.mjs . /tmp/campaign-mechanics.json
    node docs/pc-beta-combat/compare-finishers.mjs /path/to/0.2.19 .
    node tools/pwa.mjs /tmp/signalbreak-pages
    PWA_PATH=/signalbreak/ node tools/pwa.mjs /tmp/signalbreak-mirror
    PWA_PATH=/signalbreak/ PWA_OFFLINE_CAMPAIGN=1 node tools/pwa.mjs /tmp/signalbreak-offline-campaign

The browser tools require Playwright and its Chromium installation. The untouched comparator is the 0.2.19 tree at the checkpoint above. The acceptance campaign driver uses ordinary interface input and reads the game state to choose actions. The build, layout, touch and rare-interaction tests disclose their fixtures.

## Verification evidence

| Check | Result |
| --- | --- |
| Unit suite | 308/308 at the 0.2.19 checkpoint and 310/310 on 0.2.20. Tests of retired penalties were replaced with behavioral assertions for fixed patterns, migration and neutral handling of invalid actions. |
| Historical combat UI | 23/23 Phase 4 interface checks. The scenario plays support, taps and swipes within a real encounter, takes a reward and resumes after reload. |
| Queue and three-hero Relay | 33/33 Phase 5 interface checks, including reservation cancellation, support Recovery, retargeting through the live scheduler and save/restart. |
| Historical profile and finalization | Six historical-profile checks and three interrupted-finalization checks passed through the packaged interface. A retained pending victory completed once after reload. [Migration evidence](evidence/historical-save-migration.json) · [Finalization evidence](evidence/interrupted-finalization.json) |
| Bilingual onboarding and EX Journal | 32/32 Russian Phase 6 tutorial checks and 47/47 English Phase 7 EX checks passed. These used controlled hands to observe lessons, synchronized card resolution, EX overlap, persistent records and encounter restart. |
| Focused campaign formation | 11/11 Phase 8 checks using legal acquisition and deck-management actions. |
| Historical Phase 8 interface | 51/51 checks. Replaced boss-adaptation objectives with checks for fixed intentions, an actionable boss Guard break, a normal first boss clear, and retained reward, mutation, card modification and save/resume behavior. |
| Offline English phone | 18/18 checks. Seed 792411362, Beta Tester’s Badge. Beat Clockwork Regent, Protocol Auditor and The Corruptor. The campaign, results and subsequent start stayed offline. [Run evidence](evidence/offline-phone-en.json) |
| Russian tablet | 16/16 checks. Seed 576716143, Beta Tester’s Badge. Beat Clockwork Regent, Mirror Array and The Corruptor. [Run evidence](evidence/tablet-ru.json) |
| Returning English profile | 16/16 checks. Seed 197838173 loaded the checked-in historical Phase 8 Museum fixture and selected its earned Echo Splice. Beat Clockwork Regent, Protocol Auditor and Signalbreak Core. [Run evidence](evidence/historical-profile-en.json) |
| Six packaged boss variants | A fourth campaign used fixed seed 5 and an accelerated Playwright clock. Route generation, encounters, acquisition and inputs used the normal game. Beat Scrap Tyrant, Mirror Array and Signalbreak Core. Its results complete the six-boss coverage across the four runs. [Run evidence](evidence/tyrant-seed-5.json) |
| Defeat and restart | Started an ordinary new run and passed time with the Playwright clock without taking any combat actions. The defeat recorded once, survived reload and allowed a fresh campaign. [Run evidence](evidence/defeat.json) |
| Mobile input | Chromium touch fixture at 1194×834 and DPR 2. The fixture held enemy time and Locked a visible card. Invalid taps did nothing. A long hold produced no card inspector. Swipes stored and Churned one card each. [Input evidence](evidence/touch.json) |
| Repair Kit and EX | The packaged Repair Kit fixture passed for all three heroes at 667×375, 740×360 and 1194×834. The authoritative contact event and healing animation cue share the same timestamp. All 17 EX recipes retain behavioral unit coverage. |
| PWA installation and update | 24/24 Pages-style and 23/23 mirror-style checks. An interrupted update kept the working cache. An accepted update retained the active save, Russian selection and earned relics. |
| Compact Russian layout | The first sweep flagged clipped Reserve explanations. The revised labels fit in the 667×375 four-slot fixtures while the full explanations remain available to assistive technology. The follow-up sweep examined 338 screen states and recorded no clipping findings. [Layout evidence](evidence/compact-russian-layout.json) |
| Startup audio | Chromium OfflineAudioContext rendered the startup cue with a 0.061 peak, zero clipped samples and a zero muted output. Listening quality remains unverified. [Audio evidence](evidence/startup-audio.json) |
| Localization inventory | All 581 tracked translation keys resolve. The two interface campaigns and compact layout sweep exercised translated content in the game. |

The four campaign drivers above used generated routes and interface actions. All four recorded victory without recovery intervention, reloaded between Acts, and continued into a subsequent run. These browser campaigns ran across the 0.2.20 candidate revisions. The final compact Reserve text correction was retested by the layout and PWA sweeps. Windows CI verifies the final bytes separately.

## Visual evidence

[0.2.19 desktop title at 1920×1080](evidence/before-title.jpg) · [0.2.20 desktop title at 1920×1080](evidence/current-title.jpg) · [Startup wordmark](evidence/startup.jpg)

[Desktop combat and clustered resources](evidence/desktop-combat.jpg) · [Desktop map](evidence/desktop-map.jpg) · [Russian campaign results](evidence/russian-results.jpg)

[Locked hand and desktop HUD before](evidence/before-fixture-combat.jpg) · [Locked hand and desktop HUD after](evidence/current-fixture-combat.jpg)

[Reward comparison before](evidence/before-fixture-reward.jpg) · [Reward comparison after](evidence/current-fixture-reward.jpg) · [Campaign map before](evidence/before-fixture-map.jpg) · [Campaign map after](evidence/current-fixture-map.jpg)

The title capture uses the same viewport and fresh profile on each edition. The paired desktop interface captures use 1366×768, seed 5, a controlled Lock on the same hand card and an ordinary reward roll displayed through a presentation fixture. Both rolls offered Fortress Slam, Pocket Gauge and Momentum Lance. Desktop screenshots use packaged Electron on Linux. Browser device sizes and pixel ratios are emulated. Physical mobile and Apple execution remain unverified.

## Distribution and limitations

| Deliverable | Verification |
| --- | --- |
| Portable Windows x64 | The Windows runner independently built two byte-identical archives, checked the executable and metadata, imported a browser profile, tested offline startup, display settings and focus/minimize/restoration, and finished an ordinary offline campaign in the extracted application. It tested native close, persistence and a later launch. This portable build is unsigned. [Windows workflow](https://github.com/Magma-rager/def/actions/runs/46517389813/job/142196589842) |
| Web and offline PWA | The committed build identifies source `67c7707`. The mirror workflow reported the same stamp from the served site. A separate direct request from this workspace returned HTTP 403. The Pages-style and mirror-style offline tests used the packaged distribution on local servers. [Mirror workflow](https://github.com/Magma-rager/def/actions/runs/46517390183) · [Playable mirror](https://signalbreak-game.website.yandexcloud.net/) |
| Swift Playgrounds | ZIP integrity, version 0.2.20, embedded game resources and font licenses were checked. Native Apple compilation, signing and physical-device execution remain unverified. |
| Browser download | A clean Chrome browser saved both complete packages from their exact delivery links and checked size and SHA-256. The delivery page blocked decryption without the link's fragment. The project mirror serves encrypted chunks. The links handed to the beta recipient contain what the page needs to decrypt the files. The recipient’s own connection and the host’s continued availability are outside that verification. [Transfer workflow](https://github.com/Magma-rager/def/actions/runs/46517389813/job/142203749309) |

| Archive | Bytes | SHA-256 |
| --- | ---: | --- |
| `SignalBreak-0.2.20-Windows-x64.zip` | 162,441,832 | `9ca4d38de8413561c0cd8c3ddd922724327d5b334eecfa0abe14f101135f3309` |
| `SignalBreak-0.2.20-Swift-Playgrounds.zip` | 934,956 | `742294d1617332d7dd742e4f7577e1475248ef2121258a3ab3f6c8d8c4c75510` |

The Windows [English](../pc-publication/BETA.en.md) and [Russian](../pc-publication/BETA.ru.md) guides cover installation, controls and save transfer. The earlier portable Windows beta is identified by `pc-candidate-0.2.19-r3`. Its source and distribution remain recoverable at the 0.2.19 checkpoint above. Human readability, difficulty, audio quality and physical Apple compatibility require their own verification.
