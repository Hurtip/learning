import shutil
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

ASSETS = (
    "javascripts/community.js",
    "stylesheets/community.css",
)


def generate_learning_community(destination):
    for relative in ASSETS:
        source = ROOT / "assets" / relative
        target = destination / "assets" / relative

        if not source.is_file():
            raise RuntimeError(
                f"Community asset not found: {source}"
            )

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(source, target)

        print(f"[COMMUNITY] {relative}")

    print("[OK] Community assets generated")
