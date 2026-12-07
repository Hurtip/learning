import re
import shutil
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

ASSETS_DIR = ROOT / "assets"


START_MARKER = "<!-- learning-resume:start -->"
END_MARKER = "<!-- learning-resume:end -->"


def remove_generated_content(content):
    pattern = (
        re.escape(START_MARKER)
        + r".*?"
        + re.escape(END_MARKER)
    )

    return re.sub(
        pattern,
        "",
        content,
        flags=re.DOTALL,
    )


def create_resume_card():
    return """
<div class="hurtip-resume-card"
     data-hurtip-resume-card
     hidden>

    <div class="hurtip-resume-label">
        Continue de onde parou
    </div>

    <div class="hurtip-resume-stage"
         data-hurtip-resume-track>
    </div>

    <div class="hurtip-resume-title"
         data-hurtip-resume-title>
    </div>

    <div class="hurtip-resume-details">
        <span>Posição da leitura</span>

        <strong data-hurtip-resume-percentage>
            0%
        </strong>
    </div>

    <progress
        class="hurtip-resume-progress"
        data-hurtip-resume-progress
        aria-label="Posição da leitura"
        value="0"
        max="100">
    </progress>

    <a class="hurtip-resume-link"
       data-hurtip-resume-link>
        Continuar aprendendo
    </a>

    <p class="hurtip-resume-note">
        Sua posição de leitura é salva
        automaticamente neste navegador.
    </p>

</div>
""".strip()


def copy_assets(destination):
    files = (
        Path("javascripts/resume.js"),
        Path("stylesheets/resume.css"),
    )

    for relative in files:
        source = ASSETS_DIR / relative
        target = destination / "assets" / relative

        if not source.is_file():
            raise RuntimeError(
                f"Required asset not found: {source}"
            )

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(source, target)

        print(f"[OK] Resume asset: {relative}")


def insert_resume_card(document):
    if not document.is_file():
        raise RuntimeError(
            f"Required document not found: {document}"
        )

    content = remove_generated_content(
        document.read_text(encoding="utf-8")
    )

    block = (
        f"{START_MARKER}\n\n"
        f"{create_resume_card()}\n\n"
        f"{END_MARKER}"
    )

    heading = re.search(
        r"^#\s+.+$",
        content,
        re.MULTILINE,
    )

    if heading:
        position = heading.end()

        updated = (
            content[:position]
            + "\n\n"
            + block
            + "\n\n"
            + content[position:].lstrip("\n")
        )
    else:
        updated = (
            block
            + "\n\n"
            + content.lstrip()
        )

    document.write_text(
        updated,
        encoding="utf-8",
    )

    print(f"[RESUME] Card generated: {document.name}")


def generate_learning_resume(destination):
    destination = Path(destination)

    print("\n[INFO] Generating learning resume controls")

    copy_assets(destination)

    insert_resume_card(
        destination / "index.md"
    )

    insert_resume_card(
        destination / "beginners" / "README.md"
    )

    print("[OK] Learning resume enabled")


if __name__ == "__main__":
    generate_learning_resume(ROOT / "docs")