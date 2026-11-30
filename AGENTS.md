# SIGNAL//BREAK development

Use the checkout verification instructions in the workspace AGENTS.md. The production development
branch is `claude/adoring-newton-e9l4sf` on `Magma-rager/def`. Compare the local HEAD, origin ref,
version and working tree before starting a milestone. Preserve local work and create a recoverable
reference for the verified prior build.

Read the relevant sections of README.md, docs/COMBAT_SPEC.md, docs/AUDIT.md and the preceding phase
report. Treat the engine as authoritative. Rendering, music, accessibility effects and browser
verification must not change action resolution, clocks, saved progression or the reward economy
unless the authorized milestone explicitly changes the rule. Keep English and Russian, local save
migration, and the offline Canvas/WebAudio build working.

Run `npm test` and the applicable browser acceptance tools. Record controlled fixtures, inspect
screens and motion, and distinguish ordinary campaigns, emulated viewports and physical devices.
Build with `npm run build:ios` and commit generated distribution separately so its stamp identifies
the source commit. Push only the selected development branch when authorized. Verify the source
stamp through the existing `Mirror web app` workflow and provide the current playable link in the
finished report. CLAUDE.md records the historical distribution routes. Treat unreachable or stale
routes as such. Ship previews in the development version sequence. Phase 12 and the planned human
beta remain separate milestones.

## Verify artifact delivery before handing off a link

1. Identify the exact requested package, version and build reference. Read it back, verify its
   archive contents and record its size and SHA-256 before choosing a delivery route.
2. Check the recipient's delivery surface and access requirements first. A workspace path is a
   local reference. A GitHub Actions listing verifies that an artifact is stored. A localhost
   response verifies the server in its own environment. Each needs a separate transfer check
   before it can serve as a download handoff.
3. Use the exact URL returned by the attachment, hosting or preview service. Check that the route
   is enabled in the active environment. Exercise the delivered URL from outside the file's host
   in a matching access context where available. Follow redirects, download the full payload, and
   compare its size and SHA-256 with the intended archive. A successful page request, HEAD response,
   file listing or partial-content check alone is insufficient.
4. Report only the evidence obtained. Distinguish a successful test transfer from confirmed access
   in the recipient's own account or client. State any required sign-in and the verified expiry.
   When only build, storage or local service evidence exists, describe that state and leave out a
   download link until the recipient-facing route has evidence.
5. After a reported failure, inspect the exact rendered destination and reproduce the failing
   layer as closely as possible. Reuse the verified package and switch to a materially different
   authorized delivery route, or establish what changed before retrying the same one. Preserve the
   intended audience and unpublished status. Keep signed credentials out of public logs and source.
6. Generate the final Markdown link directly from the verified URL receipt. Extract the href from
   that exact outbound Markdown and compare it byte for byte with the receipt. Use the checked
   Markdown unchanged in the reply. Stop on any mismatch, including signed URL parameters,
   percent escapes, or fragments. Retyping the link after testing bypasses this check.
7. When a user reports a browser download error, compare their actual opened URL with the tested
   URL and record both outcomes. A transfer on the agent's network does not explain a failure on
   the user's network. If the difference does not reproduce the reported error, keep the cause
   open and use a different authorized host or transfer mechanism. Test the new route through a
   browser and verify the saved file when the failure involved browser downloads.
