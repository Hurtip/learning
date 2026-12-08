"""Validate educational illustration paths in the built site."""

from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote


ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
BASE_URL = "https://hurtip.github.io/learning/"


class IllustrationParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.inside_illustration = False
        self.images = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)

        if tag == "figure":
            classes = attrs.get("class", "").split()
            self.inside_illustration = (
                "hurtip-learning-illustration" in classes
            )

        if tag == "img" and self.inside_illustration:
            self.images.append(attrs.get("src", ""))

    def handle_endtag(self, tag):
        if tag == "figure":
            self.inside_illustration = False


def main():
    if not SITE.is_dir():
        raise SystemExit("[ERROR] Built site not found")

    errors = []
    checked = 0

    for document in sorted(SITE.rglob("*.html")):
        parser = IllustrationParser()
        parser.feed(document.read_text(encoding="utf-8"))

        relative = document.relative_to(SITE).as_posix()

        if relative.endswith("index.html"):
            relative = relative[:-len("index.html")]

        page_url = urljoin(BASE_URL, relative)

        for image in parser.images:
            checked += 1

            resolved = urljoin(page_url, image)
            parsed = urlsplit(resolved)
            base = urlsplit(BASE_URL)

            if (
                not image
                or parsed.netloc != base.netloc
                or not parsed.path.startswith(base.path)
            ):
                errors.append(f"{relative}: {image}")
                continue

            asset = unquote(parsed.path[len(base.path):])
            target = SITE / asset

            if not target.is_file():
                errors.append(f"{relative}: {image}")
                continue

            print(f"[OK] {relative or '/'} -> {image}")

    print(f"\nIllustrations checked: {checked}")

    if not checked:
        raise SystemExit("[ERROR] No illustrations found")

    if errors:
        for error in errors:
            print(f"[ERROR] {error}")

        raise SystemExit(
            f"[FAILED] {len(errors)} invalid illustration paths"
        )

    print("[OK] All illustration paths are valid")


if __name__ == "__main__":
    main()
