# itch.io packages

The Windows archive contains a portable game. Enable its Windows platform flag in the project. The separate HTML5 ZIP places `index.html` and all referenced assets at the root. The hosted game should open in a landscape frame, with fullscreen enabled where supported. The web service worker can cache the game under a secure origin that permits service workers. The portable app bundles its own runtime and can launch offline directly after extraction.

The desktop packager also emits SHA-256 checksums. For a private update test, authenticate **Butler** on an authorized machine and select a restricted or draft project. Use `butler push PATH OWNER/PROJECT:windows --userversion VERSION` with the unpacked portable directory and `butler push PATH OWNER/PROJECT:html5 --userversion VERSION` with the unpacked equivalent of the HTML5 ZIP. Keep the channel names across versions and test updating through the itch app. Use Settings → Export save before replacing a local installation or changing browser origin.

References [HTML5 hosting](https://itch.io/docs/creators/html5) · [Butler channels and versioning](https://itch.io/docs/butler/pushing).
