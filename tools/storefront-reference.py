"""Capture current official platform requirements without account access."""
import concurrent.futures
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.request import Request, urlopen

SOURCES = {
    "Steam capsules": "https://partner.steamgames.com/doc/store/assets/standard",
    "Steam library": "https://partner.steamgames.com/doc/store/assets/libraryassets",
    "Steam community": "https://partner.steamgames.com/doc/store/assets/community",
    "Steam Pipe": "https://partner.steamgames.com/doc/sdk/uploading",
    "Steam Cloud": "https://partner.steamgames.com/doc/features/cloud",
    "Steam achievements": "https://partner.steamgames.com/doc/features/achievements",
    "Steam Deck": "https://partner.steamgames.com/doc/steamdeck/compat",
    "Steam trailer": "https://partner.steamgames.com/doc/store/trailer",
    "itch HTML5": "https://itch.io/docs/creators/html5",
    "itch Butler": "https://itch.io/docs/butler/pushing",
}


class Copy(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.ignored = None

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style"}:
            self.ignored = tag
        if tag in {"p", "li", "div", "br", "tr", "h1", "h2", "h3", "h4"}:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if self.ignored == tag:
            self.ignored = None

    def handle_data(self, data):
        if self.ignored is None:
            self.parts.append(data)


def check(item):
    name, link = item
    try:
        with urlopen(Request(link, headers={"User-Agent": "Mozilla/5.0"}), timeout=25) as response:
            html = response.read().decode("utf-8", errors="replace")
            source = response.url
        parser = Copy()
        parser.feed(html)
        content = "\n".join(part for line in "".join(parser.parts).splitlines()
                            if (part := " ".join(unescape(line).split())))
        target = Path("storefront-reference") / (re.sub(r"\W+", "-", name.lower()) + ".txt")
        target.write_text(f"{source}\n\n{content}\n", encoding="utf-8")
        clues = [line[:180] for line in content.splitlines() if not line.startswith('ISteamUserStats Interface') and re.search(
            r"\b\d{2,4}(?:\s*px)?(?:\s+wide)?\s*[x×]\s*\d{2,4}\b|Format:|index\.html|1920|\bPreview\b|Auto-Cloud|butler push|ISteamUserStats", line, re.I)]
        return f"{name} HTTP 200 {source} " + " | ".join(clues[:14])
    except Exception as error:
        return f"{name} {link} {error}"


if __name__ == "__main__":
    Path("storefront-reference").mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        summaries = list(executor.map(check, SOURCES.items()))
    for summary in summaries:
        print("::notice::" + summary.replace("%", "%25"))
    Path("storefront-reference/summary.txt").write_text("\n".join(summaries) + "\n")
    if not all(" HTTP 200 " in line for line in summaries):
        raise SystemExit("At least one official reference could not be retrieved.")
