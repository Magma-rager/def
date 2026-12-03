# Working on SIGNAL//BREAK

## Every report ends with the links to the game

End every report on finished work with the current web version, after checking which build it serves:

- **Web version (plays anywhere, installs on iPhone/iPad):** https://signalbreak-game.website.yandexcloud.net/play.html — updated by `.github/workflows/mirror.yml` on web distribution pushes. The workflow compares the hosted files with the uploaded bytes and opens the play link in Chromium. Give the verified version and commit. The same-origin play link can reach the current build even if an older worker still controls the root.
- **Claude artifact (needs claude.ai access):** https://claude.ai/artifact/EgNdNyi1qmYWnvLpEsVVkw — republish `dist/artifact.html` after each build.
- **GitHub Pages:** https://magma-rager.github.io/def/ — only once Pages is switched on in the repository settings (a "pages build and deployment" workflow appears); until then say it is off.

If a link is not serving the latest build, say so instead of listing it as current.
