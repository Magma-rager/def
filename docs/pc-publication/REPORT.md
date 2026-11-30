# SIGNAL//BREAK PC publication implementation

**Candidate 0.2.19 r3.** The Windows x64 package passed the complete native offline campaign on Windows CI. The web/PWA and Swift Playgrounds packages are assembled and checked. Storefront material is ready for account-side review. The public release remains pending private storefront verification, beta feedback and a release decision.

| Checkpoint | Evidence |
| --- | --- |
| Phase 13 Windows baseline | `8dbff14732d92d1c0946647210fa7114d2277843`, version 0.2.13, 301 automated tests. [Native baseline run](https://github.com/Magma-rager/def/actions/runs/46260893104) |
| Phase 14 font notices | `36cdeca` |
| Phase 15 PC controls and lifecycle | `37c738d` |
| Phase 16 commercial presentation | `574d283` |
| Phase 17 storefront integration and assets | `b46b4ed` and `38581f8` |
| Phase 18 Windows regression workflow | `7c16202`. [Completed 0.2.18 Windows run](https://github.com/Magma-rager/def/actions/runs/46401475633) |
| Phase 19 release and rollback infrastructure | `afeeb44` |
| Final game and distribution | Source `c938015`, distribution `cc0bd17`, tag `pc-candidate-0.2.19-r3`. [Tagged distribution](https://github.com/Magma-rager/def/tree/pc-candidate-0.2.19-r3) |

## Packaging and rights

The 16 embedded font assets have provenance and SHA-256 entries in the font manifest. The five complete SIL OFL notices cover Barlow Condensed, Big Shoulders Display, Spectral, Fira Sans Extra Condensed and Oswald. The builder checks every font referenced by CSS, the corresponding authors and the complete notices. Credits expose the notices inside self-contained builds. The Windows portable folder, web distribution, Steam depot staging, itch HTML5 ZIP and Swift Resources contain the same full standalone notice. The PWA installs only when the notice and app bytes match its own release. The verified notice SHA-256 is `46310543d19dc8fdff5da20fc17365af635f64aeceeb94695a93e9d7d7506c9d`. [Font manifest](../../public/fonts/notices/manifest.json) · [Build checks](../../tools/font-notices.mjs)

The native archive contains both Electron runtime notice files. The optional Steam binding preserves its MIT notice and licensed Steam API runtime when explicitly staged. The standalone, browser and itch packages ship with the local game and without the Steam binding. The publication materials include asset provenance, a draft AI disclosure and rating notes. They describe the game’s stylized fantasy combat and the Rust Oracle’s fictional blood reference. The key illustration was generated using an original character capture and composed into separately framed storefront formats. [Retail inventory](../../storefront/PROVENANCE.md)

## Desktop experience and presentation

- Right-click cards for inspection, Churn and Reserve, or use their displayed action button. Right-click an enemy for its next-move forecast. Existing performer selection, Relay, Cash Out, reward and deck interactions use mouse and keyboard in the desktop edition. Touch interaction remains available in the browser/mobile edition.
- The configurable physical-key bindings cover all six hand cards, three heroes, targeting, card and enemy inspection, Momentum actions, cancellation, pause and all four Reserve slots. Conflict handling, resets, shortcut display, persistence and modal isolation are exercised in the packaged app.
- Desktop settings provide Windowed, Fullscreen and Borderless modes, applicable window resolution presets, and 85–150% scaling. A saved invalid configuration falls back to defaults. Minimize, focus loss and display transitions suspend gameplay activity. Returning to an interrupted fight leaves it paused. The native close confirmation still saves to the same local profile.
- All 21 existing events have distinct procedural compositions. The Signal Choir fixture shows the prior generic glyph alongside the new three-speaker scene. Route states use stronger line and node distinctions, and the map carries Act-specific accents. Rewards use a separate desktop comparison surface and make greater use of screen space. Enemy and hero artwork still come from the same procedural rigs. Wider battlefield composition shares geometry with hit testing.
- The synthesized score adds separate event, reward, victory and defeat music, boss-specific cues, alternate phrases and transitions. Guard and repair cues were revised. Desktop suspension stops audio sequencing. The mixed game output, volume control and exact packaged playback were exercised technically. Listening preference remains a beta question.

## Measured verification

| Check | Observed evidence |
| --- | --- |
| Rules, saves, packaging, localization and integrations | 308 automated tests passed. No combat-engine files changed from the 0.2.13 checkpoint. Unit coverage adds font validation, keyboard and display helpers, presentation and Steam behavior. |
| Native Electron controls and transfer | Seven PC check groups and twelve browser/native transfer and exit checks passed. Renderer layouts exercised 1280×720, 1366×768, 1920×1080, 2560×1440, 3440×1440 and 2× pixel ratio. The native wrapper checks used Windows CI and Linux Electron. A real window switch driven by Alt-Tab in Linux left combat time unchanged and preserved the pause on return. Physical monitors and consumer Windows configurations were unavailable. |
| Native update | An installed 0.2.13 game created a real run through its menu. Relaunching the 0.2.19 package under the same local OS profile retained the exact run seed and settings. Linux Electron used the same profile architecture as the Windows package. |
| Ordinary offline campaign | Packaged Linux Electron at 0.2.19 reached victory after 16 battles and 27 floors with the default Badge. Save/Continue restored checkpoints in each Act. The campaign ended against Signalbreak Core after Clockwork Regent and Protocol Auditor. Ten EX recipes were discovered. The Museum and a subsequent alternative-loadout run worked offline. The native suite passed 20/20 without recovery intervention. A Russian 0.2.19 replay loaded a disclosed Phase 8 returning profile and used Stopwatch Gear. It reached the same three bosses and won after 16 battles without recovery intervention, also passing 20/20. The corrected 0.2.19 r3 build also won an English offline campaign after 17 battles against Clockwork Regent, Mirror Array and The Corruptor, with 20/20 checks. The three packaged runs covered five bosses through ordinary generation. Scrap Tyrant was also exercised in the controlled trailer capture and all six entered the visual regression harness. The Windows 0.2.18 and corrected 0.2.19 r3 CI campaigns both completed successfully. In a separate 0.2.19 native Linux run, ordinary enemy attacks defeated a fresh party. The loss was recorded exactly once and a subsequent campaign began at standard HP. |
| Build and recipe regressions | The ordinary acquisition test passed 11/11 on 30 headless campaigns and exercised all ten build directions. The recipe-aware combat lab activated all 17 EX recipes under disclosed draft fixtures. The presentation harness exercised all 28 enemy designs including six bosses and their transitions. The inherited 844×390 UI suite passed 23/23. |
| Bilingual layouts and accessibility | Eight viewport sizes per language in the combat layout sweep. Essential effect and restriction text stayed at or above 12 CSS px. One Russian tablet fixture measured an 11.25 px card name. The smallest 740×360 view retained 141 px of battlefield height. The reduced-motion, muted, keyboard and simulated-rotation checks passed. A broader Russian sweep inspected 996 rendered screen fixtures at phone, tablet and desktop sizes with zero clipping issues reported. |
| Offline web and HTML5 | 22 Pages-style and 21 mirror-style PWA checks covered old-cache retention during a partial update, offline battle, save and progression. Final Pages-style and mirror-style replays passed 22 and 21 checks respectively. Firefox ESR 153.5.1 and WebKitGTK 2.52.6 each played a card in a Russian 844×390 fight and restored the run after reload. Firefox headless audio remained suspended. WebKitGTK is Linux browser-engine coverage. A Chromium cross-origin iframe launched an ordinary battle from the extracted itch HTML5 ZIP without external requests. |
| Swift Playgrounds | ZIP integrity, version, resources and full notices checked. No Apple compilation, signing or physical-device run was available. |
| Development mirror | The runner fetched HTTP 200 with source stamp `c938015`. Independent network access from this workspace was blocked by the proxy. [Runner verification](https://github.com/Magma-rager/def/actions/runs/46404095569) · [Development mirror](https://signalbreak-game.website.yandexcloud.net/) |

### Performance observations

Phase 15 and Phase 16 profiles used native packaged Electron 45.5.0 in a Linux virtual display at 1200×820. One startup observation went from 578 ms to 509 ms. Reduced-motion title draw calls fell from 181 to one over three seconds. Paused battlefield draw calls stayed at zero over four seconds. The steady battlefield measured about 16.7 ms p95 in both samples, with 35 seconds of earlier capture and 90 seconds after the change. Aggregate process CPU snapshot for the reduced-motion title dropped from 14.84% to 0.60%; these are lab snapshots. The after-sample renderer used about 230 MB working set during the battle sample and about 6.6 MB of JavaScript heap. Native shutdown confirmation took 310 ms in that run. The portable archive is about 155 MiB and extracts to about 359 MiB. The Windows CI profile is also preserved as a job artifact. Neither host establishes a consumer hardware floor or long-session memory trend. [Provisional requirements](../../storefront/REQUIREMENTS.md)

### Audio and storefront capture

The 44-case Chromium offline audio probe recorded title, map, event, reward, victory and defeat themes, all three Acts, all six boss cues, all recipes, selected effects, stress mix and mute. The stress fixture peaked at 0.153 full scale in the first pass and 0.088 in the repeated randomized mix. It produced zero clipped samples in both passes. Mute returned exact zero. The final trailer uses authentic in-game output, encoded as 1920×1080 H.264 at 30 fps with 48 kHz AAC, 30.17 seconds. The measured trailer mix was −17.9 LUFS integrated and −1.6 dBTP. The inspected captions sit above combat controls. Technical verification cannot establish perceived mixing quality.

Nine screenshots were taken from the packaged 0.2.19 Electron desktop. Title, map, first encounter and reward follow ordinary gameplay. A disclosed boss fixture prepares the deck and Momentum; visible card and hero actions trigger Straight Circuit and Relay. The Journal displays the resulting discovery. The media package includes the untouched capture, mix, edit script, subtitles and art master. Capsule compositions include Steam header, small, main and vertical, library hero/capsule/header/logo, icons, and itch cover and banner. The 184×69 small-capsule derivative was checked for title readability. [Official reference run](https://github.com/Magma-rager/def/actions/runs/46400379104)

## Storefront and release engineering

SteamPipe staging produces a Windows depot, launch instructions and a preview app build script that accepts assigned IDs. Explicit upload mode supports an authenticated SteamCMD builder and requires a separate private branch assignment. A test with synthetic IDs produced preview VDFs and an optional SDK sidecar. The achievement bridge maps all 27 local achievements to stable, unique Steam names. Historical local unlocks sync idempotently once Steam accepts them. Steam Cloud provides manual backup and restore, with conflict checking, staged local import and no automatic replacement. The overlay build flag keeps the standalone renderer path free of extra redraws. No authenticated Steam tests, Steam Deck tests or native Overlay session were available. [Steam setup](../../storefront/STEAM.md)

The itch preparation includes a versioned portable ZIP, SHA-256 and HTML5 ZIP with root-level `index.html`. The Butler workflow documents versioned private update channels. Restricted project permissions and hosted updates require an owner-authorized itch project. EN/RU listing material, draft disclosures and provisional requirements are supplied. [itch setup](../../storefront/ITCH.md) · [English copy](../../storefront/LISTING.en.md) · [Russian copy](../../storefront/LISTING.ru.md)

The package index stamps source, version and runtime. Exact checksum lists identify downloads. The workflow builds Windows twice and compares archive hashes before opening the extracted app. Web/PWA, Swift and Windows candidates can be reproduced with the pinned Node and npm locks. The pre-publication checkpoint and candidate tags are recoverable. The beta package includes Windows controls, installation, profile recovery, known limitations and an EN/RU defect and feedback guide. The release guide covers upgrades, rollback and optional Authenticode. No signing identity or public publishing authorization was used. [Candidate workflow](../../.github/workflows/windows-desktop.yml) · [Release procedures](RELEASE.md) · [Windows beta guide](BETA.en.md) · [Руководство для беты Windows](BETA.ru.md)

## Final Windows acceptance

The corrected 0.2.19 r3 run completed the Windows tests, reproducible ZIP builds, browser/native transfer, lifecycle and desktop controls, profiling, artifact and license staging, and the full offline campaign from the extracted executable. The workflow attached all four artifacts, including the verified portable ZIP and the unpublished multi-platform candidate. GitHub sign-in is required for the Actions downloads. [Final Windows CI and artifacts](https://github.com/Magma-rager/def/actions/runs/46404095673)

Earlier 0.2.19 runs exposed two separate issues. The package-preparation step depended on a shell ZIP utility, which was replaced with a locked cross-platform JavaScript ZIP implementation. A display test could read the prior success message while the next mode was still applying. The view now clears stale feedback at the start of each change and the verification asserts the applied native mode. One earlier offline campaign exited before writing its report. That specific cause is unknown. Diagnostics now retain the console, checkpoint and screen if the failure recurs. [Earlier campaign run](https://github.com/Magma-rager/def/actions/runs/46402450559) · [Display failure trace](https://github.com/Magma-rager/def/actions/runs/46403653224/job/141796267521)

The standalone candidate is ready for a Windows beta within the tested conditions. Steam and itch packages are prepared for authorized private testing. Remaining storefront requirements include checking the actual Steam client, private depot, itch updates and review process, and approving the marketing and rating material. Signed Windows builds, representative consumer hardware, complete controller support, Steam Deck and physical Apple device execution remain unverified. Subjective quality and final public readiness require the planned beta. No storefront or public 1.0 release was initiated.

## Reproduce the evidence

```sh
npm ci
npm --prefix desktop ci
npm test
npm run build:ios
npm --prefix desktop run package -- win32 x64
node desktop/storefront.mjs
node desktop/release-index.mjs
node desktop/pc-smoke.mjs PATH_TO_EXTRACTED_EXECUTABLE EVIDENCE_DIR
node desktop/smoke.mjs PATH_TO_EXTRACTED_EXECUTABLE EVIDENCE_DIR
node desktop/profile.mjs PATH_TO_EXTRACTED_EXECUTABLE EVIDENCE_DIR/performance.json 90
node tools/accept8.mjs runs 3 en dummy EVIDENCE_DIR
node tools/recipelab.mjs 12 1.0
```

For native campaign replay, set `SB_ELECTRON` to the extracted executable and `SB_CAMPAIGN_OFFLINE=1`, then run `node tools/accept8.mjs campaign en 1180 780 EVIDENCE_DIR`. For the returning Russian replay use `ru`, `SB_CAMPAIGN_PROFILE=tests/fixtures/meta-v2-phase8.json` and `SB_CAMPAIGN_STARTER=stopwatch_gear`. For a packaged offline update test, set `PWA_FROM` to the previous distribution and run `node tools/pwa.mjs EVIDENCE_DIR`. Give `tools/presentation.mjs` the development URL with `SB_URL`, and run its `layout`, `roster`, `motion`, `audio` and `access` modes. These tests have separate fixture and ordinary-play scopes.
