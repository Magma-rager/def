# Storefront illustration

The editable package contains the AI-assisted master, separate layout code and reusable transparent title. The master depicts Corvin, Hessa and Pin in the Scrapworks. It was generated from the game's native character art reference and commissioned layout instructions. Preserve the provenance in any submitted release.

Render with Node.js, Python, Pillow, FontTools, Brotli and Inkscape.

```sh
node tools/studio-assets.mjs
python storefront/art/compose.py OUTPUT
```

Wide store, narrow small, vertical library and text-free library hero formats use separate type layouts and focal framing. Community and shortcut icons are derived from the game's existing icon. The store capsule files contain artwork and the game title.

The four Otherturn Games SVGs are generated from the same outlined lockups that ship in the game. The portrait with the full slogan also supplies the 1920 × 1080 trailer end card. The horizontal lockup appears on the itch.io banner. Steam game capsules keep their game artwork and title.

The verified trailer end card and artwork previews are in [branding](branding/). To apply the end card to the prior approved gameplay cut with the same studio cue as the game, render the cue using `tools/creative-browser.mjs`, then run:

```sh
node tools/brand-trailer.mjs prior-trailer.mp4 OUTPUT/otherturn-trailer-end-card.png \
  /tmp/sb-creative-browser/studio-cue.s16le SIGNAL-BREAK-trailer.mp4
```

Official size references [Store capsule artwork](https://partner.steamgames.com/doc/store/assets/standard) · [Library artwork](https://partner.steamgames.com/doc/store/assets/libraryassets) · [Community artwork](https://partner.steamgames.com/doc/store/assets/community).
