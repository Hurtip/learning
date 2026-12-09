"""Validate local image paths across the built learning site."""

from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote


ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
BASE_URL = "https://hurtip.github.io/learning/"


class ImageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []

    def handle_starttag(self, tag, attrs):
        if tag == "img":
            attributes = dict(attrs)
            self.images.append(attributes.get("src", "").strip())


def main():
    if not SITE.is_dir():
        raise SystemExit("[ERROR] Built site not found")

    errors = []
    checked = 0
    skipped = 0

    base = urlsplit(BASE_URL)
    site_root = SITE.resolve()

    for document in sorted(SITE.rglob("*.html")):
        parser = ImageParser()
        parser.feed(document.read_text(encoding="utf-8"))
        parser.close()

        relative = document.relative_to(SITE).as_posix()

        if relative.endswith("index.html"):
            relative = relative[:-len("index.html")]

        page_url = urljoin(BASE_URL, relative)

        for image in parser.images:
            if not image:
                errors.append(
                    f"{relative}: Empty image source"
                )
                continue

            resolved = urljoin(page_url, image)
            parsed = urlsplit(resolved)

            # Embedded images do not require local files.
            if parsed.scheme == "data":
                skipped += 1
                continue

            # External images are outside local validation.
            if (
                parsed.scheme in ("http", "https")
                and parsed.netloc != base.netloc
            ):
                skipped += 1
                continue

            checked += 1

            if (
                parsed.scheme not in ("http", "https")
                or parsed.netloc != base.netloc
                or not parsed.path.startswith(base.path)
            ):
                errors.append(
                    f"{relative}: Invalid path: {image}"
                )
                continue

            asset = unquote(
                parsed.path[len(base.path):]
            )

            target = (SITE / asset).resolve()

            if not target.is_relative_to(site_root):
                errors.append(
                    f"{relative}: Path outside site: {image}"
                )
                continue

            if not target.is_file():
                errors.append(
                    f"{relative}: Missing image: {image}"
                )
                continue

            print(f"[OK] {relative or '/'} -> {image}")

    print(f"\nLocal images checked: {checked}")
    print(f"External or embedded images skipped: {skipped}")
    print(f"Invalid images: {len(errors)}")

    if errors:
        for error in errors:
            print(f"[ERROR] {error}")

        raise SystemExit(
            f"[FAILED] {len(errors)} invalid image paths"
        )

    if not checked:
        raise SystemExit("[ERROR] No local images found")

    print("[OK] All local image paths are valid")


if __name__ == "__main__":
    main()
