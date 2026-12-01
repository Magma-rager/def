# SIGNAL//BREAK 0.2.21 creative touches

## What ships

- On a fresh session the Otherturn Games splash runs for up to 1.45 seconds. Escape, the skip button or a tap on that button advances to the title. Reduced Motion shortens the splash to half a second and removes the reveal.
- The animated Scrapworks title accepts a key, click or tap. The main menu uses the same scene and music sequencer, so entering it keeps the track at its current position. Returning to the menu or reloading a tab that has already reached it bypasses both introductions.
- The studio motif is synthesized through the existing sound engine. On the web, audio follows the browser's user-gesture policy. A gesture on the splash can play the studio cue, and the title score is ready to start on the first permitted input.
- Museum records and run rules are unaffected by the new dialogue. Granraku's tribute qualifies after a successful Cash Out or Perfect in which a Relay separates damaging attacks by at least two heroes. An encounter checkpoint saves the evidence. The line appears after combat and is recorded once per profile. It is localized in English and Russian.
- Otherturn Games appears on the splash, main menu, About and credits. The logo is an outlined reconstruction of the supplied screenshot. Its symbol, navy field, cream and gold lettering, and original slogan carry across the four lockups. About includes the build version and font notices. [Logo variants and end card](../storefront/art/branding/) · [Branded gameplay trailer](../storefront/media/SignalBreak-gameplay-trailer.mp4)

The itch.io banner includes the studio credit. Steam's game capsules remain composed around the game art and title. The trailer adds the new lockup and studio cue to the existing genuine footage. The exported video is 1920 × 1080 at 30 fps with H.264 and 48 kHz AAC. It runs 32.53 seconds and measured −18.0 LUFS integrated and −1.2 dBTP. [Asset commands](../storefront/art/README.md) · [Provenance](../storefront/PROVENANCE.md)

## Screens

[Studio splash](creative-touches/01-studio.jpg) · [Title prompt](creative-touches/02-title.jpg) · [Main menu](creative-touches/03-menu.jpg) · [About](creative-touches/04-about.jpg) · [Post-battle dialogue](creative-touches/05-relay-homage.jpg)

[Russian phone title](creative-touches/06-russian-phone-title.jpg) · [Russian phone About](creative-touches/07-russian-phone-about.jpg) · [Russian tribute](creative-touches/08-russian-relay.jpg)

The Russian captures use touch emulation at 667 × 375 and Reduced Motion. The Russian dialogue fixture starts with proof from a completed encounter. The desktop browser test keeps enemies alive for a real two-hero chain and checks that the dialogue stays off the battlefield. The startup and title captures use 1366 × 768. The browser test verifies that the same music bus, sequence position and scene canvas carry into the menu and that the recorded tribute stays dismissed after reload. The synthesized motif has measurable output, zero clipped samples and zero output when muted. [Audio measurement](creative-touches/audio-levels.json)

## Reproduce the checks

```sh
npm ci
npm test
npm run build:ios
python -m http.server 8371 --bind 127.0.0.1 --directory dist
# In a second terminal with Playwright available:
SB_BROWSER_BIN=/usr/bin/chromium node tools/creative-browser.mjs
SB_BROWSER_BIN=/usr/bin/chromium node tools/pwa.mjs
npm --prefix desktop ci
npm --prefix desktop run package -- win32 x64
```

The 311 unit tests passed and the interface audit found coverage for all 585 tracked translation keys. The targeted Chromium pass exercised 16 checks. The Pages-style PWA verification passed 24 checks. The mirror-style upgrade from 0.2.20 to the session-aware 0.2.21 package passed 23 checks, including active save and unlock retention, recovery after an interrupted update, and launching and fighting offline. Extracted Linux Electron passed 12 checks for offline launching, authentic browser save transfer, persistent settings and native shutdown.

## Checkpoints

| What | Revision |
|---|---|
| Before creative touches | `43e0f013251b3f8cef091aa41a8736a8bdbc01ed` |
| Creative source and packaging correction | `d21dfb7d8370c25d9990d0a8aaeeef06706eec32` |
| Committed web, offline and Swift Playgrounds distribution | `301d62c437f79e27eaebe01880fd87cce2df0a4c` |

The mirror's runner observed source stamp `d21dfb7` on the served home page. A separate direct request through the cloud network proxy was blocked. [Mirror verification](https://github.com/Magma-rager/def/actions/runs/46643246702) · [Playable mirror](https://signalbreak-game.website.yandexcloud.net/)

## Distributed archives

The Windows runner built two byte-identical Windows x64 ZIPs, tested the extracted executable and finished a full campaign offline. Save transfer, display modes, native focus and restore, and shutdown passed in the same run. Electron's pinned release checksums now verify the runtime without an extra lookup. An independent run in the Linux Electron package also passed all 20 campaign checks across three Acts, 27 floors and 20 battles. It reached victory and began a new run offline. [Windows job](https://github.com/Magma-rager/def/actions/runs/46643246405/job/142627638664) · [Linux campaign evidence](creative-touches/offline-campaign.json)

The transfer runner used the exact recipient links in clean Chrome, saved both full archives, and matched their byte counts and SHA-256 digests. The Swift project also rebuilt locally to the same digest and passed ZIP integrity checks. Apple compilation and physical-device execution remain unverified. [Transfer job](https://github.com/Magma-rager/def/actions/runs/46643246405/job/142633547938)

| Delivered package | Bytes | SHA-256 |
|---|---:|---|
| `SignalBreak-0.2.21-Windows-x64.zip` | 162,451,409 | `6d1f72f2daf3c361529d10dc4406c355773de74a1e463187f79518d6eab7cf28` |
| `SignalBreak-0.2.21-Swift-Playgrounds.zip` | 944,338 | `0e7e9beee272c9a01c1b0b110f148b42f90bb53df656c5899fe8637f69e560bb` |
