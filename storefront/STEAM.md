# SteamPipe private test setup

The Windows content root contains `SignalBreak.exe`, its local Electron resources and redistributable notices. Configure its Steamworks launch option as **SignalBreak.exe** with Windows selected and the working directory at the depot root. The ordinary portable game has no account dependency.

From a clean source checkout, install dependencies, build the web and Windows packages, then run the following commands. Set the two identifiers to values assigned to the project in Steamworks.

```sh
SB_STEAM_APP=YOUR_APP_ID SB_STEAM_DEPOT=YOUR_WINDOWS_DEPOT_ID node desktop/storefront.mjs --steam
```

The generated VDF uses SteamPipe preview mode by default. On a machine with SteamCMD and a previously authenticated build account, set `SB_STEAMCMD` and `SB_STEAM_BUILDER`, then pass `--upload` explicitly. It configures an upload without setting the build live. In Steamworks, assign the accepted build to a password-protected testing branch and validate install, launch, offline re-entry, save import, upgrades, Cloud and achievements from that branch. Keep the public default branch untouched until release authorization.

## Optional Steamworks integration

Create the 27 achievement API names from `steam/achievements.json` and configure their localized names in Steamworks. To add the optional SDK sidecar, obtain the pinned npm package `steamworks.js@0.4.0` using `npm pack`, extract it and set `SB_STEAM_SDK_DIR` to its package directory when assembling the authorized Steam depot. Its MIT notice stays beside the binding. The Steam API DLL is for the licensed Steam distribution, with Valve SDK terms applicable. The standalone and itch archives omit both files.

Enable Steam Cloud for the app with Remote Storage API quota for one 2 MiB file. Do not use Auto-Cloud against Chromium's internal storage. Settings offers an explicit backup or restore when the SDK is active. The game checks for a changed remote copy immediately before replacing it and uses the same staged import as transfer from a browser. There is no automatic merge across diverging runs, and local play neither waits for Steam nor writes Cloud on exit. Export local backups before restoring. Achievement sync is local-to-Steam and idempotent per achievement. It retries on subsequent normal save checkpoints or relaunch when Steam accepts the request.

Set `SB_STEAM_OVERLAY=1` only for an overlay test depot. This uses the bridge's Electron compatibility flags without continuous invalidation. Steam client, overlay, Proton and Steam Deck behavior require separate private verification. The listing omits claims for these capabilities until then.

References [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading) · [Steam Cloud](https://partner.steamgames.com/doc/features/cloud) · [Steam achievements](https://partner.steamgames.com/doc/features/achievements) · [Steam Deck compatibility](https://partner.steamgames.com/doc/steamdeck/compat).
