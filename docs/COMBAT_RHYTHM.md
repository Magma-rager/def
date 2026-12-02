# SIGNAL//BREAK 0.2.22 · Combat rhythm and choreography

The source baseline is `7542c7cf30e957e74afd26c4385180113a141be0` on `claude/adoring-newton-e9l4sf`. The 0.2.21 package remains available from that Git checkpoint. Baseline unit tests passed 311/311.

## Player-facing changes

| Change | Behavior |
| --- | --- |
| Studio introduction | An 800 ms entrance, 1,600 ms hold and 800 ms exit preserve the Otherturn lockup. Escape and Skip advance immediately. Reduced Motion uses a short static plate. The synthesized opening and exit sounds use a dedicated audio bus. Web audio observes browser gesture rules. |
| Press Start | A separate screen waits indefinitely on a cold launch, including a full reload. Keyboard, mouse and touch can enter. The same music bus continues into the menu. In-session returns go straight to the menu. |
| Reserve controls | Right-click Churns and middle-click stores the hovered card. Configurable keys remain available. Touch still taps to play and swipes up or down for Reserve or Churn. |
| Combo endings | Executed single basics, multi-attack basic endings and final Artes settle as single, Cash Out and Perfect. Flow expiry uses the same grading. Committed cards, Relays, activating Techniques and replacements remain part of the decision. |
| Early end | Native PC uses the existing configurable key, default Space. The browser has a compact End combo action for touch. An early request settles behind already committed actions. |
| Action staging | Basic ranks target 0.88 / 1.02 / 1.14 seconds. Artes target 1.8 / 2.4 / 3.2 and Relay targets 1.0. Apply effects and show the replacement at contact. Use the tail to read or queue. |
| Aftermath | Multi-card settlements offer up to 2.4 seconds of protected planning and singles offer 1.1. The recap identifies damage, cards and relevant rewards. A Ready hero can act early. Fully busy parties automatically return to mechanical Recovery. |
| Hero movement | Hessa’s ordinary attacks plant, swing and recoil locally. Sunderline and Final Notice have authored displacement. Corvin’s arc, array and seal include bracing and discharge. Pin’s aimed volleys, braced shots and relay finisher include recoil, checking the line and resetting the weapon. |
| Enemy choreography | Existing intent and ATB drive visual anticipation. Elite, boss and area cues anticipate earlier. Impact and recoil follow the same authoritative action event as damage, Guard, Cover, counters and interference. |
| Encounter entry and restore | A new encounter waits for a valid committed card. Continue into an unfinished encounter loads its opening checkpoint, waits for explicit readiness and runs a protected three-second countdown. Continue on the map skips the countdown. |
| Teaching and saves | First lessons use protected time. Later context-sensitive hints stay inline. Existing hint records and the full How to Play remain available. Pause, quit and Continue explain encounter-start restoration. |

## Timing decisions

The fixed 60 Hz scheduler is the authority for combat decisions. Mechanical action durations and contact offsets remain the reference. The new wind-up and tails add elapsed presentation time around that reference. A basic can start with any legal rank and a Ready hero can take over while the earlier hero recovers. No cinematic wait generates passive Momentum, Churn, status expiry or extra ATB.

When a combo can still continue and first reaches its actual deadline, **Long Fuse** can restore up to 1.5 seconds within the existing Flow ceiling. The rescue can occur once per combo. A chain with no viable continuation settles immediately. For an unusual opening with no playable action, emergency Churn remains available under its existing rule. If cycling an entire deck still leaves the hand stranded, the engine releases the opening protection so time-dependent restrictions can clear.

An enemy action stays at the original scheduler instant. On defeat, queued actions remain cancelled. A lethal attack records the ending it actually reached, while damage that would need a living target does not apply after victory. The live mid-battle hand, effects and queue remain transient.

## Balance evidence

Each row combines two disjoint 20-seed cohorts starting at 1001 and 2001. Campaigns use ordinary rewards and generation. Focused runs prefer their requested tags through legitimate acquisitions. The opening fight was won in every recorded run across all cohorts and versions.

| Policy or build | 0.2.21 wins / 40 | 0.2.22 wins / 40 |
| --- | ---: | ---: |
| Quick, 0.55 s | 40 | 40 |
| Regular, 1.0 s | 32 | 40 |
| Learner, 1.4 s | 25 | 35 |
| Learner, 2.5 s | 0 | 16 |
| Rank Ladder | 36 | 40 |
| Suit Switching | 31 | 39 |
| Relay Echo | 28 | 39 |
| Momentum Burst | 38 | 40 |
| Flow Extension | 35 | 38 |
| Churn Engine | 34 | 40 |
| Reserve Strategy | 31 | 40 |
| Guard & Counter | 40 | 40 |
| Cash Out | 38 | 40 |
| Interference Exploit | 28 | 40 |

The first simulation withheld intentional early endings after a player had already declined the available continuation. Regular wins fell from 17 to 10 on seeds 1001–1020. The comparison above gives both policies access to deliberate early endings. A separate comparison found that a learner policy waiting through the entire animation missed visible post-impact planning opportunities. Waiting until the hit and replacement are visible, with at most the next action queued, was applied to both commits in the learner comparisons. It left the baseline aggregates unchanged for these seeds. No enemy stats, base recovery, reward-pool weights or card damage were tuned to produce these results.

On seeds 1001–1020, a regular encounter averaged 39.0 gameplay seconds in 0.2.21 and 28.7 in 0.2.22. Elapsed simulation rose from 40.4 to 65.4 seconds. The candidate averaged 21.1 seconds of protected follow-through and 8.8 of protected aftermath. It averaged 5.69 enemy actions per encounter against 7.05 before, and received 13.70 damage against 22.90. Intentional early endings fell from 4.18 to 3.43 per battle. The difference in campaign difficulty under this policy is material. Whether the new tempo feels too forgiving or prolonged requires human evaluation. The 2.5-second learner still lost most campaigns. Both test ranges reached the victory ceiling for most focused regular strategies, which limits comparisons between their strengths.

The [balance data](combat-rhythm/balance-summary.json) includes exposure time, enemy actions, Guard, Momentum, automatic expiry, manual endings, Relay, Reserve, Churn regeneration, EX activation and boss wins.

## Reproducing verification

```sh
npm ci
npm --prefix desktop ci
npm test
node tools/i18n-keys.mjs
npm run build:ios
npm --prefix desktop run package -- win32 x64
```

- With two local servers serving exported 0.2.21 and 0.2.22 distributions, run `node tools/rhythm-browser.mjs <baseline-url> <candidate-url> <output-dir>`. The fixture orders the starter hand and keeps enemies alive so the same contact, replacement and Relay can be observed through the real interface. The [event trace](combat-rhythm/baseline-candidate-timing.json) and [frame comparison](combat-rhythm/visual-comparison.jpg) show the controlled sequence, English and Russian startup, and checkpoint restoration.
- Run `node tools/creative-browser.mjs <candidate-url> <output-dir>` for title continuity, after-battle homage, countdown input isolation and the technical audio mix. The opening cue had peak amplitude 0.04794, zero clipped samples and silence when muted. Complete human listening assessment remains separate.
- Run `node tools/combat-tutorial-browser.mjs <candidate-url>` for the first protected prompt and the live rank, Arte and Perfect instruction in English and Russian. A rank hint had previously remained active after its teaching action, delaying the Arte hint. The replacement tests verify that instruction follows actual executed attacks and never pauses their animations.
- Run `node tools/phase22-rhythm.mjs <baseline-checkout> <metrics.json> 1001 20`, then repeat at 2001. For the learner rows, copy the candidate `tools/lib/bot.mjs` into a disposable baseline checkout and set `SB_COHORT=learner,learner-1.4s`. The archived game core remains unchanged.
- `node tools/accept8.mjs campaign` plays through the actual packaged interface. Use `SB_ELECTRON` for the extracted desktop executable and `SB_CAMPAIGN_OFFLINE=1` for offline operation. See the [desktop guide](DESKTOP.md) for run instructions and the [Windows workflow](https://github.com/Magma-rager/def/actions/workflows/windows-desktop.yml) for native package and verification evidence.
- `PWA_FROM=<0.2.21-dist> node tools/pwa.mjs <work-dir>` checks offline restoration and interrupted update recovery before upgrading to the candidate.

The Windows package remains an unsigned portable build. Swift Playgrounds packaging verifies the wrapper and enclosed web artifact. Native Apple signing, compilation, physical-device behavior and subjective gameplay pacing require separate evidence.

## Verification across the packaged builds

- `npm test` passed **316/316**. Translation-key inspection found 0 missing keys across 587 live keys.
- The Phase 6 first-battle and returning-profile acceptance scenario passed **32/32** after learning to observe both inline tips and staged lessons. It waits for the actual battle handoff through terminal choreography. The separate English and Russian tutorial fixtures confirmed the order of the four foundational cues and no pause during executed attacks.
- The browser trace observed the replacement after Scrapfall's contact and before the Relay. The standard attack stayed planted. A separate [movement and settlement capture](combat-rhythm/settlement-and-movement.jpg) shows Final Notice deliberately crossing the field, its automatic Perfect and a separate automatic Cash Out in Russian at 667 × 375. The [capture record](combat-rhythm/settlement-and-movement.json) records the scheduled contact and the full 2.4-second protected interval in both endings. These are controlled ability and hand fixtures.
- The Russian 844 × 390 PWA and English 1180 × 780 Linux Electron candidate campaigns both reached victory, credits, results and the next run offline. Both restored checkpoints in all three Acts. Their bosses were Scrap Tyrant, Protocol Auditor and Signalbreak Core. These ordinary candidate campaigns predated the final tutorial follow-through fix. The final packaged tutorial and update checks cover that fix separately.
- The final Russian 844 × 390 browser package passed [18/18 offline campaign checks](combat-rhythm/pwa-campaign-ru.json) without a recovery intervention on seed 87730088. It defeated Scrap Tyrant, Protocol Auditor and the Corruptor. All six bosses appeared in the matched headless comparison across both versions.
- The final packaged PWA passed **24/24** Pages-style cache, upgrade and historical-profile checks. The mirror-style path passed **23/23** in its earlier candidate check. The compact interface sweep examined 986 Russian screens across 667 × 375, 844 × 390 and 1194 × 834. At 667 × 375 one contextual opener label was shortened with an ellipsis in a Core fixture. The three Repair Kit performer checks kept essential card effects at 12 CSS pixels or above in their sampled layouts.
- The final source is `c253c80c5bbac14a4218b0614bb59c021cc0dca1`. Its distribution is `42a8e03fe4643f093b7936ebe6b5104181e98817`. The [mirror runner](https://github.com/Magma-rager/def/actions/runs/46892781005/job/143501036012) confirmed that it served source stamp `c253c80`. Direct independent access from the development cloud was blocked by its network proxy.
- The [Windows job](https://github.com/Magma-rager/def/actions/runs/46892781041/job/143501036389) extracted and ran the exact Windows x64 package through a full offline campaign, then archived it. Earlier steps passed two identical independent Windows package builds, the browser-to-desktop transfer, native save and close, countdown and focus checks, display settings and fonts.
- The [private verification job](https://github.com/Magma-rager/def/actions/runs/46892781041/job/143515829461) saved each complete package using the exact private URL in Chromium and compared its SHA-256. The Swift delivery archive also matched an independent rebuild from the distribution commit.
  - `SignalBreak-0.2.22-Windows-x64.zip`, 162,453,833 bytes, SHA-256 `2c3b1d991c8739acddf6bc2082382f9aa94d5dac609f3cab61906d3050718346`.
  - `SignalBreak-0.2.22-Swift-Playgrounds.zip`, 947,179 bytes, SHA-256 `1502a741e77d8c5a1786ad0da6d917091d154c0c06c9292eb8d666f7ae0311eb`.
