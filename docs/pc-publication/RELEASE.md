# Private PC candidate production

Build from a committed, clean checkout on the development branch. Use Node 24.22.3, the two npm lockfiles and the same UTC timezone as the CI runner when reproducing archive checksums. The Windows workflow extracts the actual candidate, checks executable metadata and complete font notices, compares two builds and runs a native offline campaign before attaching verification and publication packages. Store packages and media can be reviewed independently before any storefront approval.

```sh
npm ci
npm --prefix desktop ci
npm test
npm run build:ios
npm --prefix desktop run package -- win32 x64
node desktop/storefront.mjs
node desktop/release-index.mjs
```

Check `desktop/out/storefront/SHA256SUMS` and `desktop/out/candidate/SHA256SUMS`. The latter covers the web/PWA ZIP, Swift Playgrounds archive, original Windows ZIP and itch editions. `BUILD.json` identifies source, version and Electron runtime. Archive paths are stable. The versioned Windows run and its logs are the evidence checkpoint.

## Update and rollback

Keep each version in a separate extraction directory. Export a JSON backup and keep the established native profile. Install or extract the newer version before replacing shortcuts. Open the game, confirm the expected version and resume a checkpoint with the appropriate account and browser origin. Check the Museum and run totals after an update. Web/PWA updates stage one complete build, including font notices and a matching app digest, before claiming the new cache.

Keep the previous Windows ZIP and SHA-256 outside the new install. For rollback, exit the game cleanly and extract the previous package. If a future save schema becomes incompatible, use the exported old profile in that version after preserving the new one. Test both profile branches on disposable profiles first. For the development mirror, deploy the previously verified artifact from its published source/distribution pair. Do not rewind the development branch. The pre-publication checkpoint is `8dbff14732d92d1c0946647210fa7114d2277843`.

For Steam, promote a previously verified build only within the authorized private branch. For itch, preserve channel names and test the supported upload workflow. The release index generates local artifacts without an upload. Version 1.0.0 remains reserved for authorized publication after beta.

## Signing and support

Windows candidates are unsigned. Production Authenticode requires the release owner's signing identity or managed signing service, timestamping and a post-signing verification on Windows. Use the owner-controlled credential outside the repository, then check `Get-AuthenticodeSignature` and recompute the package checksum after signing. No signing identity was available for this candidate.

See the Windows beta instructions for controls, defect reporting and save recovery. Media and copy remain under `storefront/`. Web mirror transport logs can confirm the served source stamp even when direct access from the development network is unavailable.
