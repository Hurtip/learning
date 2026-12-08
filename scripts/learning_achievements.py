import re
import shutil
from pathlib import Path

from learning_progress import (
    LOGIC_CHAPTERS,
    INTRODUCTION_CHAPTERS,
)

ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "assets"

START_MARKER = "<!-- learning-achievements:start -->"
END_MARKER = "<!-- learning-achievements:end -->"


def create_achievements_card():
    return """
<section class="hurtip-achievements-card"
         data-hurtip-achievements
         aria-label="Suas conquistas">

    <div class="hurtip-achievements-header">
        <span class="hurtip-achievements-title">
            Suas conquistas
        </span>

        <span class="hurtip-achievements-count"
              data-hurtip-achievements-count
              aria-live="polite">
            0 de 13
        </span>
    </div>

    <div class="hurtip-achievements-grid"
         data-hurtip-achievements-grid>
    </div>

</section>
""".strip()


def copy_assets(destination):
    files = (
        Path("javascripts/achievements.js"),
        Path("stylesheets/achievements.css"),
    )

    for relative in files:
        source = ASSETS_DIR / relative
        target = destination / "assets" / relative

        if not source.is_file():
            raise RuntimeError(
                f"Required achievement asset not found: {source}"
            )

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(source, target)

        print(f"[OK] Achievement asset: {relative}")


def update_document(document):
    if not document.is_file():
        raise RuntimeError(
            f"Achievement document not found: {document}"
        )

    content = document.read_text(encoding="utf-8")

    pattern = (
        re.escape(START_MARKER)
        + r".*?"
        + re.escape(END_MARKER)
    )

    content = re.sub(
        pattern,
        "",
        content,
        flags=re.DOTALL,
    )

    block = (
        f"{START_MARKER}\n\n"
        f"{create_achievements_card()}\n\n"
        f"{END_MARKER}"
    )

    updated = (
        content.rstrip()
        + "\n\n"
        + block
        + "\n"
    )

    document.write_text(
        updated,
        encoding="utf-8",
    )

    print(f"[ACHIEVEMENTS] {document.name}")


def generate_learning_achievements(destination):
    destination = Path(destination)
    beginners = destination / "beginners"
    logic = beginners / "logic"

    print("\n[INFO] Generating learning achievements")

    copy_assets(destination)

    # Homepage and learning overview.
    update_document(destination / "index.md")
    update_document(beginners / "README.md")

    # Programming logic.
    for chapter in LOGIC_CHAPTERS:
        update_document(logic / f"{chapter}.md")

    # Practical programming.
    for chapter in INTRODUCTION_CHAPTERS:
        update_document(beginners / f"{chapter}.md")

    print("[OK] Learning achievements generated")


if __name__ == "__main__":
    generate_learning_achievements(ROOT / "docs")