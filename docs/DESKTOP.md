# SIGNAL//BREAK for Windows

The Windows x64 build uses the existing game engine, Canvas art, synthesized Web Audio
and bundled fonts. Version 0.2.22 is the unsigned Windows candidate.

## Play and move a save

1. Open the **Windows desktop** run on the [development branch Actions page](https://github.com/Magma-rager/def/actions/workflows/windows-desktop.yml?query=branch%3Aclaude%2Fadoring-newton-e9l4sf). Download the `SignalBreak-Windows-x64` artifact and extract the included `SignalBreak-0.2.22-Windows-x64.zip` in full. Run `SignalBreak.exe` from the extracted folder, keeping its sibling files in place. GitHub requires a signed-in account for Actions downloads. The package is unsigned.
2. To move browser progress, open **Settings → Export save** in the exact browser profile and game address where the records are stored. Use the updated browser build, whose settings contain the export button.
3. In the desktop game, open **Settings → Import save**, choose the JSON file and confirm **Replace save**. The file carries the active run checkpoint, Museum records, and game settings. Import replaces the destination profile as a unit. Export the destination first to make a backup. Use the same controls to move a profile back to the browser.
4. Use **Quit to Desktop** in the title or pause menu, or the window close button. Cancel returns to play. Save & quit keeps the current run checkpoint. Continue restarts an unfinished battle at its saved encounter start, like the browser game. The restored battlefield waits for Ready to fight, then counts down from three.

The executable and its files can move together. The desktop profile stays in
`%APPDATA%\SignalBreak` for the Windows account. Browser profiles, the installed PWA and
Swift Playgrounds retain their own storage. Portable refers to application deployment.
Use the JSON file when moving progression to a different account or computer.

## Framework and storage

Electron was selected because it ships Chromium and can render the existing single-file
bundle with Canvas, Web Audio and persistent origin storage. An operating-system WebView
would depend on the separate WebView runtime available on the target Windows machine.
The same game bundle generator still produces web/PWA and Swift Playgrounds assets.
The desktop packager uses its own output directory and keeps Electron dependencies out
of the game bundle.

A private `signalbreak://game` origin serves the packaged HTML with an embedded script,
CSS and fonts. The application opens no local web server. The game session blocks
outbound HTTP, HTTPS and WebSocket requests and external navigation. It starts without
PWA installation, remote resources or a dependency on the Yandex mirror. The window runs
with context isolation, sandboxing and a preload limited to display, lifecycle, save dialogs and optional Steam requests.

Regular saves use the established checkpoint and interrupted-finalization protocol in
the app profile. A confirmed import writes one staged transfer record first, then applies
its three values. Storage reads complete any interrupted transfer before loading a run or
profile. Failed staging leaves the previous profile readable. Import rejects incompatible
versions and malformed files. Historical saves use the game's existing migrations. On a
normal quit, the game saves the checkpoint and the desktop process flushes origin storage.
An explicit second confirmation lets the player close after a storage failure and keep the
last successful checkpoint.

## Reproduce the package

Node 24.22.3 and both npm lockfiles are used on the Windows runner. Dependencies are
needed for a build. The resulting ZIP embeds all runtime dependencies for play.

```sh
npm ci
npm --prefix desktop ci
npm test
npm --prefix desktop run package -- win32 x64
```

Output is `desktop/out/SignalBreak-0.2.22-Windows-x64.zip` with a SHA-256 sidecar. The
README, Electron notices, bundled game and build provenance are inside the archive. The
executable carries the `SIGNAL//BREAK` product and version metadata and an icon derived
from the existing app art. The workflow builds twice with the same inputs, compares the
ZIP hashes, extracts that ZIP and tests the extracted executable. The package is archived
only after the native checks and the complete offline campaign pass.

The portable package targets x64. For local native acceptance after extracting the Windows
ZIP, run these in PowerShell from the repository root. The browser-to-desktop transfer
smoke test uses the current web build and a genuine historical profile fixture. A test
substitutes deterministic file-picker paths while the visible import and export actions
and native reads and writes run normally.

```powershell
npm run build
node desktop/node_modules/playwright/cli.js install chromium
Expand-Archive desktop/out/SignalBreak-0.2.22-Windows-x64.zip desktop/out/extracted
$env:SB_ELECTRON = (Resolve-Path 'desktop/out/extracted/SignalBreak/SignalBreak.exe').Path
node desktop/smoke.mjs "$env:SB_ELECTRON" desktop/out/smoke
$env:SB_CAMPAIGN_OFFLINE = '1'
node tools/accept8.mjs campaign en 1180 780 desktop/out/acceptance
```

The normal campaign uses the packaged game, ordinary map generation and actual mouse
inputs with networking disabled in Chromium. It checks the three Acts, checkpoint
restores, results, Museum, next run and clean process exit. For Linux verification, build
with `npm --prefix desktop run package -- linux x64` and use the executable there under a
working X11 session. This target is for development verification.

## Verification

- A Windows Server 2025 runner built the package twice with matching hashes, checked the executable metadata and ran the browser transfer and close tests against the extracted Windows executable. It then cleared all three Acts through the ordinary interface while offline, without a recovery nudge. The job archived both the portable ZIP and the test evidence. [Verified Windows run](https://github.com/Magma-rager/def/actions/runs/46260477870#artifacts)
- The engine suite passes **301 tests**, including saves from versions 3 through 8, input validation, stale-profile protection and interrupted import recovery.
- The packaged Linux run started with no network, cleared all three Acts through the normal UI, restored three checkpoints, reached the Museum, began another run and closed through the desktop save prompt. Test seed `284799119` defeated the Scrap Tyrant, Protocol Auditor and Signalbreak Core. A separate packaged probe measured a playing Web Audio title track offline and confirmed that the app blocked an HTTP request before it reached the test server.
- The desktop transfer smoke test preserves a historical Act II save, Museum records and settings through browser export, desktop import, native export and process relaunch. The desktop export was also imported through the Russian web settings at 667×375.
- Packaged PWA updates from the preceding 0.2.13 build passed **22/22** on Pages-style paths and **21/21** on mirror-style paths. Swift Playgrounds was rebuilt and its ZIP passed integrity checks. Physical Apple execution remains unverified. The web mirror reports build `fd588b7`, with the browser Save export control. [Mirror verification](https://github.com/Magma-rager/def/actions/runs/46260558741)

## PC configuration

Right-click a hand card to Churn, and middle-click it to put it in Reserve. Alt plus the hand slot is the default keyboard alternative. Right-click enemies for their forecast. Card details remain in the Deck and reward screens. Use Settings to configure keyboard shortcuts, display mode, resolution and scale. The desktop game pauses on focus loss and restores to a paused state. The [Windows beta guide](pc-publication/BETA.en.md) covers these controls and save recovery. The [private release instructions](pc-publication/RELEASE.md) cover build verification and rollback.
