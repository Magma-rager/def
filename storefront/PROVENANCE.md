# Retail asset and third-party inventory

| Material | Provenance and notice |
| --- | --- |
| Game logic, text, Canvas artwork, procedural enemy and hero animations, event plates and synthesis | Project source under `src/`, with in-game card art, UI, music and sound generated or authored for this project. The packaging and source record provide the contributor trail. Repository ownership and final distribution rights should be confirmed before a commercial release. |
| Sixteen fonts | See `FONT-LICENSES.txt` and `public/fonts/notices/manifest.json`. Complete SIL OFL notices include all five upstream copyright headers and the license text. |
| Electron 45.5.0 and files bundled with it | Each Windows ZIP includes the upstream `LICENSE` and `LICENSES.chromium.html` with runtime and third-party notices. The Electron archive includes Chromium, Node and the supporting runtime libraries. |
| esbuild, Playwright, Electron Packager and yazl | Build and testing dependencies, pinned by the lockfiles. The published game's JavaScript is the bundled project source. Browser automation and dependency sources are excluded from player archives. The CSS/type assets are explicitly inventoried below. |
| Steamworks bridge | Optional Steam depot dependency. `steamworks.js@0.4.0` is MIT, with the upstream LICENSE staged with its files. The Valve Steamworks API DLL is for use under the authorized Steam partner distribution. Standalone Windows and HTML5 ZIPs lack the sidecar. |
| Publication artwork | `art/key-art.png` was generated with OpenAI ImageGen using a genuine game screenshot and descriptions of the game's three original protagonists. The composition program renders the title from the already licensed Big Shoulders Display. Storefront artwork and print dimensions are derived from this editable master. |
| Otherturn Games | Owner-supplied logo screenshot, reconstructed as vector artwork in `src/data/studio.js`. Lettering is outlined from Liberation Sans and set to the reference proportions. The distribution includes the outlines, with no Liberation Sans font files. Game credits, itch.io art and the trailer end card share this source. |
| Screenshots and trailer | Captured from the native packaged Electron edition. Edited trailer uses genuine game footage and the game's own synthesized audio. The capture records its deterministic boss/EX setup. Existing game icons are reused. |

**Draft generative AI disclosure**  
The game and its presentation were developed with generative-AI-assisted coding. The in-game procedural artwork and audio are rendered locally from shipped code. The publication key artwork was generated before release using a screenshot of the game's original characters as reference. The game makes no generative AI calls during play. Disclose the applicable pre-generated visual content and AI-assisted development based on the final submission and current storefront questionnaire.

**Draft content-rating answers**  
The title contains frequent stylized fantasy combat. Weapons include hammers, firearms and magic, and enemies include fictional creatures and machines. Combat is presented as animated hits, sparks, floating damage numbers and defeats. The optional Rust Oracle event references a blood payment and subtracts shared HP. No simulation of real-money gambling, player-to-player communication or in-app purchases is implemented. Review the final English and Russian scripts and illustrations against the questionnaire for exact settings such as language and substance references. No official age rating has been obtained.
