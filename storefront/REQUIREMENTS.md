# Windows system requirements

The package targets Windows x64 and bundles Electron 45.5.0. It does not require a separately installed runtime or an internet connection for ordinary gameplay. It has no ARM64 build and does not advertise Steam Deck, controller or macOS support. The minimum supported hardware remains provisional pending tests on representative consumer systems.

| | Provisional minimum | Provisional recommended |
| --- | --- | --- |
| OS | Windows 11, 64-bit | Current Windows 11, 64-bit |
| CPU | Modern x64 dual-core | Modern x64 quad-core |
| RAM | 4 GB system memory | 8 GB system memory |
| Graphics | Integrated adapter/driver supporting the included Chromium renderer | Current integrated or discrete GPU |
| Storage | 500 MB free for an extracted copy, plus room for the archive and updates | 1 GB free |
| Display | 1280 × 720 | 1920 × 1080 |
| Input | Mouse and keyboard | Mouse and keyboard |

The table is a target for further Windows compatibility checks. Automated run evidence identifies the actual host and package. Native Windows CI runs on Windows Server 2025 x64. The renderer sizing checks exercise 1280×720 through 3440×1440 and a 2× pixel ratio on virtual displays. Lab CPU and frame-pacing measurements do not establish minimum performance on a low-end laptop. The packaged build's filesystem size and checksums are recorded with each candidate.
