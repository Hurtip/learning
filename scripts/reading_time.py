import math
import re
from pathlib import Path

from learning_progress import (
    LOGIC_CHAPTERS,
    INTRODUCTION_CHAPTERS,
)


# Reading speed configuration.
WORDS_PER_MINUTE = 180
CODE_LINES_PER_MINUTE = 12


CODE_BLOCK_PATTERN = re.compile(
    r"^[ \t]*(`{3,}|~{3,})[^\n]*\n"
    r"(.*?)^[ \t]*\1[ \t]*$",
    re.MULTILINE | re.DOTALL,
)


START_MARKER = "<!-- reading-time:start -->"
END_MARKER = "<!-- reading-time:end -->"


def remove_generated_content(content):
    markers = (
        (
            START_MARKER,
            END_MARKER,
        ),
        (
            "<!-- learning-progress:start -->",
            "<!-- learning-progress:end -->",
        ),
        (
            "<!-- learning-resume:start -->",
            "<!-- learning-resume:end -->",
        ),
    )

    for start, end in markers:
        pattern = (
            re.escape(start)
            + r".*?"
            + re.escape(end)
        )

        content = re.sub(
            pattern,
            "",
            content,
            flags=re.DOTALL,
        )

    return content


def remove_reading_time(content):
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


def estimate_reading_time(content):
    content = remove_generated_content(content)

    # Count non-empty lines inside code blocks.
    code_blocks = CODE_BLOCK_PATTERN.findall(content)

    code_lines = sum(
        sum(
            1
            for line in block.splitlines()
            if line.strip()
        )
        for _, block in code_blocks
    )

    # Remove code blocks from the text calculation.
    text = CODE_BLOCK_PATTERN.sub("", content)

    # Remove HTML comments.
    text = re.sub(
        r"<!--.*?-->",
        "",
        text,
        flags=re.DOTALL,
    )

    # Remove Markdown images.
    text = re.sub(
        r"!\[[^\]]*\]\([^)]*\)",
        "",
        text,
    )

    # Preserve link labels without counting URLs.
    text = re.sub(
        r"\[([^\]]+)\]\([^)]*\)",
        r"\1",
        text,
    )

    # Remove HTML tags and standalone URLs.
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"https?://\S+", "", text)

    words = len(
        re.findall(r"\b\w+\b", text)
    )

    text_minutes = words / WORDS_PER_MINUTE

    code_minutes = (
        code_lines / CODE_LINES_PER_MINUTE
    )

    total_minutes = math.ceil(
        text_minutes + code_minutes
    )

    return max(1, total_minutes)


def format_duration(minutes):
    hours, remaining = divmod(minutes, 60)

    if hours and remaining:
        return f"{hours}h {remaining}min"

    if hours:
        return f"{hours}h"

    return f"{remaining} min"


def get_title(content, fallback):
    match = re.search(
        r"^#\s+(.+)$",
        content,
        re.MULTILINE,
    )

    if match:
        return match.group(1).strip()

    return fallback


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


def add_reading_time(content, minutes):
    content = remove_reading_time(content)

    duration = format_duration(minutes)

    block = (
        f"{START_MARKER}\n\n"
        f"⏱ **Tempo estimado de leitura: {duration}**\n\n"
        f"{END_MARKER}"
    )

    return insert_after_title(
        content,
        block,
    )


def process_document(document):
    if not document.is_file():
        raise RuntimeError(
            f"Learning document not found: {document}"
        )

    content = document.read_text(
        encoding="utf-8",
    )

    content = remove_reading_time(content)

    minutes = estimate_reading_time(content)

    title = get_title(
        content,
        document.stem,
    )

    updated = add_reading_time(
        content,
        minutes,
    )

    document.write_text(
        updated,
        encoding="utf-8",
    )

    print(
        f"[READING] {document.name}: "
        f"{format_duration(minutes)}"
    )

    return title, minutes


def generate_overview(
    overview,
    logic_chapters,
    introduction_chapters,
):
    if not overview.is_file():
        raise RuntimeError(
            f"Learning overview not found: {overview}"
        )

    content = overview.read_text(
        encoding="utf-8",
    )

    content = remove_reading_time(content)

    logic_minutes = sum(
        minutes
        for _, minutes in logic_chapters
    )

    introduction_minutes = sum(
        minutes
        for _, minutes in introduction_chapters
    )

    total_minutes = (
        logic_minutes
        + introduction_minutes
    )

    total_chapters = (
        len(logic_chapters)
        + len(introduction_chapters)
    )

    lines = [
        START_MARKER,
        "",
        "## Tempo estimado da jornada",
        "",
        f"⏱ **{format_duration(total_minutes)} de leitura**",
        "",
        f"**{total_chapters} etapas de aprendizado.**",
        "",
        "> O tempo apresentado é uma estimativa de leitura "
        "e análise dos exemplos. As atividades práticas "
        "podem exigir mais tempo. Aprenda no seu ritmo.",
        "",
        END_MARKER,
    ]

    updated = insert_after_title(
        content,
        "\n".join(lines),
    )

    overview.write_text(
        updated,
        encoding="utf-8",
    )

    return total_minutes


def generate_reading_times(docs_dir):
    beginners = Path(docs_dir) / "beginners"

    logic = beginners / "logic"

    if not beginners.is_dir():
        raise RuntimeError(
            "Beginner documentation directory not found."
        )

    if not logic.is_dir():
        raise RuntimeError(
            "Programming logic directory not found."
        )

    logic_chapters = []
    introduction_chapters = []

    print("\n[INFO] Calculating reading times")

    # Programming logic.
    for chapter in LOGIC_CHAPTERS:
        document = logic / f"{chapter}.md"

        result = process_document(document)

        logic_chapters.append(result)

    # Practical programming.
    for chapter in INTRODUCTION_CHAPTERS:
        document = beginners / f"{chapter}.md"

        result = process_document(document)

        introduction_chapters.append(result)

    # Additional learning documents.
    shared_documents = (
        beginners / "WELCOME.md",
        beginners / "using-ai.md",
    )

    for document in shared_documents:
        if document.is_file():
            process_document(document)

    overview = beginners / "README.md"

    total_minutes = generate_overview(
        overview,
        logic_chapters,
        introduction_chapters,
    )

    total_chapters = (
        len(logic_chapters)
        + len(introduction_chapters)
    )

    logic_minutes = sum(
        minutes
        for _, minutes in logic_chapters
    )

    introduction_minutes = sum(
        minutes
        for _, minutes in introduction_chapters
    )

    print(
        f"[OK] Logic chapters: {len(logic_chapters)}"
    )

    print(
        f"[OK] Logic reading time: "
        f"{format_duration(logic_minutes)}"
    )

    print(
        f"[OK] Introduction chapters: "
        f"{len(introduction_chapters)}"
    )

    print(
        f"[OK] Introduction reading time: "
        f"{format_duration(introduction_minutes)}"
    )

    print(
        f"[OK] Total chapters: {total_chapters}"
    )

    print(
        "[OK] Total learning journey duration: "
        f"{format_duration(total_minutes)}"
    )


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]

    generate_reading_times(root / "docs")