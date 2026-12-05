
import math
import re
from pathlib import Path


# Reading speed configuration
WORDS_PER_MINUTE = 180
CODE_LINES_PER_MINUTE = 12

CHAPTER_PATTERN = re.compile(r"^\d{2}-.*\.md$")

CODE_BLOCK_PATTERN = re.compile(
    r"^[ \t]*(`{3,}|~{3,})[^\n]*\n"
    r"(.*?)^[ \t]*\1[ \t]*$",
    re.MULTILINE | re.DOTALL,
)

START_MARKER = "<!-- reading-time:start -->"
END_MARKER = "<!-- reading-time:end -->"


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

    words = len(re.findall(r"\b\w+\b", text))

    text_minutes = words / WORDS_PER_MINUTE
    code_minutes = code_lines / CODE_LINES_PER_MINUTE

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
    content = remove_generated_content(content)

    duration = format_duration(minutes)

    block = (
        f"{START_MARKER}\n\n"
        f"⏱ **Tempo estimado de leitura: {duration}**\n\n"
        f"{END_MARKER}"
    )

    return insert_after_title(content, block)


def generate_overview(overview, chapters):
    content = overview.read_text(encoding="utf-8")
    content = remove_generated_content(content)

    total_minutes = sum(
        minutes
        for _, _, minutes in chapters
    )

    lines = [
        START_MARKER,
        "",
        "## Tempo estimado da trilha",
        "",
        f"⏱ **{format_duration(total_minutes)} de leitura**",
        "",
        f"**{len(chapters)} etapas de aprendizado.**",
        "",
        "| Etapa | Tempo estimado |",
        "| --- | ---: |",
    ]

    for title, filename, minutes in chapters:
        title = title.replace("|", r"\|")

        lines.append(
            f"| [{title}]({filename}) "
            f"| {format_duration(minutes)} |"
        )

    lines.extend([
        "",
        "> O tempo apresentado é uma estimativa de leitura "
        "e análise dos exemplos. As atividades práticas "
        "podem exigir mais tempo. Aprenda no seu ritmo.",
        "",
        END_MARKER,
    ])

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

    if not beginners.is_dir():
        raise RuntimeError(
            "Beginner documentation directory not found."
        )

    chapters = []

    print("\n[INFO] Calculating reading times")

    for document in sorted(beginners.glob("*.md")):
        if document.name == "README.md":
            continue

        content = document.read_text(
            encoding="utf-8",
        )

        content = remove_generated_content(content)

        minutes = estimate_reading_time(content)

        title = get_title(
            content,
            document.stem,
        )

        if CHAPTER_PATTERN.match(document.name):
            chapters.append(
                (title, document.name, minutes)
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

    overview = beginners / "README.md"

    if not overview.is_file():
        raise RuntimeError(
            "Learning path overview not found."
        )

    if not chapters:
        raise RuntimeError(
            "No learning chapters found."
        )

    total_minutes = generate_overview(
        overview,
        chapters,
    )

    print(
        f"[OK] Chapters: {len(chapters)}"
    )

    print(
        "[OK] Total learning path duration: "
        f"{format_duration(total_minutes)}"
    )


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]

    generate_reading_times(root / "docs")
