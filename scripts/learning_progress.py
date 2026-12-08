import re
import shutil
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

ASSETS_DIR = ROOT / "assets"


LOGIC_CHAPTERS = (
    "01-problem-solving",
    "02-algorithms",
    "03-input-process-output",
    "04-decisions",
    "05-logical-operators",
    "06-repetition",
    "07-decomposition",
    "08-logical-errors",
    "09-challenges",
    "10-from-logic-to-code",
)

INTRODUCTION_CHAPTERS = (
    "00-before-starting",
    "01-getting-started",
    "02-first-program",
    "03-learning-with-ai",
    "04-debugging",
    "05-first-library",
    "06-publishing",
    "07-contributing",
)

CHAPTERS = (
    *LOGIC_CHAPTERS,
    *INTRODUCTION_CHAPTERS,
)


START_MARKER = "<!-- learning-progress:start -->"
END_MARKER = "<!-- learning-progress:end -->"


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


def create_progress_card():
    return f"""
<div class="hurtip-progress-card">

    <div class="hurtip-progress-header">
        <span class="hurtip-progress-title">
            Seu progresso
        </span>

        <span class="hurtip-progress-percentage"
              data-hurtip-progress
              aria-live="polite">
            0%
        </span>
    </div>

    <progress
        class="hurtip-progress-track"
        data-hurtip-progress-bar
        aria-label="Progresso da jornada de aprendizado"
        value="0"
        max="100">
    </progress>

    <p class="hurtip-progress-count"
       data-hurtip-progress-count>
        0 de {len(CHAPTERS)} etapas concluídas
    </p>

    <p class="hurtip-progress-warning"
       data-hurtip-progress-warning
       hidden>
        O navegador não conseguiu salvar seu progresso.
    </p>

    <button
        type="button"
        class="hurtip-progress-reset"
        data-hurtip-progress-reset>
        Reiniciar progresso
    </button>

</div>
""".strip()


def create_completion_button(chapter):
    return f"""
<div class="hurtip-chapter-completion">

    <p>Você terminou este capítulo?</p>

    <button
        type="button"
        class="hurtip-progress-button"
        data-hurtip-chapter="{chapter}"
        aria-pressed="false">
        Marcar como concluído
    </button>

</div>
""".strip()


def create_generated_block(content):
    return (
        f"{START_MARKER}\n\n"
        f"{content}\n\n"
        f"{END_MARKER}"
    )


def insert_after_title(content, block):
    heading = re.search(
        r"^#\s+.+$",
        content,
        re.MULTILINE,
    )

    if not heading:
        return block + "\n\n" + content.lstrip()

    position = heading.end()

    return (
        content[:position]
        + "\n\n"
        + block
        + "\n\n"
        + content[position:].lstrip("\n")
    )


def copy_assets(destination):
    files = (
        Path("javascripts/progress.js"),
        Path("stylesheets/progress.css"),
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

        print(f"[OK] Learning asset: {relative}")


def update_overview(beginners):
    overview = beginners / "README.md"

    if not overview.is_file():
        raise RuntimeError(
            "Learning path overview not found."
        )

    content = remove_generated_content(
        overview.read_text(encoding="utf-8")
    )

    block = create_generated_block(
        create_progress_card()
    )

    content = insert_after_title(
        content,
        block,
    )

    overview.write_text(
        content,
        encoding="utf-8",
    )

    print("[OK] Learning journey progress card generated")


def update_chapter(directory, chapter):
    document = directory / f"{chapter}.md"

    if not document.is_file():
        raise RuntimeError(
            f"Learning chapter not found: {document}"
        )

    content = remove_generated_content(
        document.read_text(encoding="utf-8")
    ).rstrip()

    completion = create_generated_block(
        create_completion_button(chapter)
    )

    progress = create_generated_block(
        create_progress_card()
    )

    # Locate the final chapter navigation.
    navigation = list(re.finditer(
        r"(?m)^\[(?:Anterior:|Voltar ao módulo|Próximo:)",
        content,
    ))

    if navigation:
        position = navigation[-1].start()

        # Preserve the separator above the navigation.
        before = content[:position].rstrip()
        separator = re.search(
            r"(?m)^---[ \t]*$",
            before,
        )

        if separator and before[separator.end():].strip() == "":
            position = separator.start()

        updated = (
            content[:position].rstrip()
            + "\n\n"
            + completion
            + "\n\n"
            + content[position:].lstrip()
            + "\n\n"
            + progress
            + "\n"
        )
    else:
        updated = (
            content
            + "\n\n"
            + completion
            + "\n\n"
            + progress
            + "\n"
        )

        print(
            f"[WARNING] Navigation not found: {document.name}"
        )

    document.write_text(
        updated,
        encoding="utf-8",
    )

    print(f"[PROGRESS] {document.name}")


def generate_learning_progress(destination):
    destination = Path(destination)

    beginners = destination / "beginners"
    logic = beginners / "logic"

    if not beginners.is_dir():
        raise RuntimeError(
            "Beginner documentation directory not found."
        )

    if not logic.is_dir():
        raise RuntimeError(
            "Programming logic directory not found."
        )

    print("\n[INFO] Generating learning progress controls")

    copy_assets(destination)

    update_overview(beginners)

    # Programming logic.
    for chapter in LOGIC_CHAPTERS:
        update_chapter(
            logic,
            chapter,
        )

    # Practical programming.
    for chapter in INTRODUCTION_CHAPTERS:
        update_chapter(
            beginners,
            chapter,
        )

    print(
        f"[OK] Logic chapters: {len(LOGIC_CHAPTERS)}"
    )

    print(
        f"[OK] Introduction chapters: "
        f"{len(INTRODUCTION_CHAPTERS)}"
    )

    print(
        f"[OK] Progress enabled for {len(CHAPTERS)} chapters"
    )


if __name__ == "__main__":
    generate_learning_progress(ROOT / "docs")