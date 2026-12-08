import json
import re
import shutil

from pathlib import Path

from learning_progress import (
    LOGIC_CHAPTERS,
    INTRODUCTION_CHAPTERS,
)


ROOT = Path(__file__).resolve().parents[1]

ASSETS_DIR = ROOT / "assets"

CATALOG_PATH = ASSETS_DIR / "data" / "challenges.json"

CATALOG_VERSION = 1


REQUIRED_FIELDS = {
    "id",
    "module",
    "chapter",
    "question",
    "options",
    "correctAnswer",
    "hint",
    "explanation",
    "objective",
}


IDENTIFIER_PATTERN = re.compile(
    r"^[a-z0-9]+(?:-[a-z0-9]+)*$"
)


MARKER_PATTERN = re.compile(
    r"^<!-- discovery:([a-z0-9-]+) -->[ \t]*$",
    re.MULTILINE,
)


GENERATED_PATTERN = re.compile(
    r"^<!-- learning-challenge:([a-z0-9-]+):start -->"
    r".*?"
    r"^<!-- learning-challenge:\1:end -->[ \t]*$",
    re.MULTILINE | re.DOTALL,
)


# Catalog validation


def load_catalog():
    if not CATALOG_PATH.is_file():
        raise RuntimeError(
            f"Challenge catalog not found: {CATALOG_PATH}"
        )

    data = json.loads(
        CATALOG_PATH.read_text(encoding="utf-8")
    )

    if not isinstance(data, dict):
        raise RuntimeError(
            "Invalid challenge catalog."
        )

    if data.get("version") != CATALOG_VERSION:
        raise RuntimeError(
            "Unsupported challenge catalog version."
        )

    challenges = data.get("challenges")

    if not isinstance(challenges, list) or not challenges:
        raise RuntimeError(
            "Challenge catalog is empty or invalid."
        )

    catalog = {}

    modules = {
        "logic": LOGIC_CHAPTERS,
        "introduction": INTRODUCTION_CHAPTERS,
    }

    for challenge in challenges:
        if not isinstance(challenge, dict):
            raise RuntimeError(
                "Invalid challenge definition."
            )

        missing = REQUIRED_FIELDS - challenge.keys()

        if missing:
            raise RuntimeError(
                f"Missing challenge fields: {sorted(missing)}"
            )

        identifier = challenge["id"]

        if (
            not isinstance(identifier, str)
            or not IDENTIFIER_PATTERN.fullmatch(identifier)
        ):
            raise RuntimeError(
                f"Invalid challenge ID: {identifier}"
            )

        if identifier in catalog:
            raise RuntimeError(
                f"Duplicate challenge ID: {identifier}"
            )

        module = challenge["module"]
        chapter = challenge["chapter"]

        if (
            not isinstance(module, str)
            or module not in modules
        ):
            raise RuntimeError(
                f"Invalid module in {identifier}: {module}"
            )

        if (
            not isinstance(chapter, str)
            or chapter not in modules[module]
        ):
            raise RuntimeError(
                f"Invalid chapter in {identifier}: {chapter}"
            )

        for field in (
            "question",
            "hint",
            "explanation",
            "objective",
        ):
            value = challenge[field]

            if (
                not isinstance(value, str)
                or not value.strip()
            ):
                raise RuntimeError(
                    f"Invalid {field} in {identifier}"
                )

        options = challenge["options"]

        if (
            not isinstance(options, list)
            or len(options) < 2
        ):
            raise RuntimeError(
                f"Invalid options in {identifier}"
            )

        if not all(
            isinstance(option, str) and option.strip()
            for option in options
        ):
            raise RuntimeError(
                f"Empty or invalid option in {identifier}"
            )

        if len(set(options)) != len(options):
            raise RuntimeError(
                f"Duplicate options in {identifier}"
            )

        answer = challenge["correctAnswer"]

        if (
            type(answer) is not int
            or not 0 <= answer < len(options)
        ):
            raise RuntimeError(
                f"Invalid correct answer in {identifier}"
            )

        if "code" in challenge:
            if (
                not isinstance(challenge["code"], str)
                or not challenge["code"].strip()
            ):
                raise RuntimeError(
                    f"Invalid code in {identifier}"
                )

        catalog[identifier] = challenge

    return catalog


# Static assets


def copy_assets(destination):
    files = (
        "data/challenges.json",
        "javascripts/challenges.js",
        "stylesheets/challenges.css",
    )

    for relative_path in files:
        source = ASSETS_DIR / relative_path

        target = (
            destination
            / "assets"
            / relative_path
        )

        if not source.is_file():
            raise RuntimeError(
                f"Missing challenge asset: {source}"
            )

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(source, target)

        print(
            f"Copied challenge asset: {relative_path}"
        )


# Challenge component


def create_challenge_component(identifier):
    return f"""
<!-- learning-challenge:{identifier}:start -->

<div class="hurtip-challenge-card"
     data-hurtip-challenge="{identifier}"
     hidden>
</div>

<!-- learning-challenge:{identifier}:end -->
""".strip()


# Documentation paths


def get_chapter_path(destination, challenge):
    chapter = challenge["chapter"]

    if challenge["module"] == "logic":
        return (
            destination
            / "beginners"
            / "logic"
            / f"{chapter}.md"
        )

    return (
        destination
        / "beginners"
        / f"{chapter}.md"
    )


# Document processing


def restore_markers(content):
    return GENERATED_PATTERN.sub(
        lambda match: (
            f"<!-- discovery:{match.group(1)} -->"
        ),
        content,
    )


def process_document(
    document,
    catalog,
    destination,
    inserted,
):
    content = document.read_text(
        encoding="utf-8"
    )

    content = restore_markers(content)

    def replace_marker(match):
        identifier = match.group(1)

        if identifier not in catalog:
            raise RuntimeError(
                f"Unknown challenge marker: "
                f"{identifier} in {document}"
            )

        if identifier in inserted:
            raise RuntimeError(
                f"Duplicate challenge marker: "
                f"{identifier}"
            )

        challenge = catalog[identifier]

        expected = get_chapter_path(
            destination,
            challenge,
        )

        if document.resolve() != expected.resolve():
            raise RuntimeError(
                f"Challenge {identifier} belongs to "
                f"{expected}, not {document}"
            )

        inserted.add(identifier)

        print(
            f"Inserted discovery point: {identifier}"
        )

        return create_challenge_component(
            identifier
        )

    updated = MARKER_PATTERN.sub(
        replace_marker,
        content,
    )

    return updated


# Main generator


def generate_learning_challenges(
    destination,
    strict=False,
):
    destination = Path(destination)

    catalog = load_catalog()

    inserted = set()

    pending_documents = {}

    for challenge in catalog.values():
        document = get_chapter_path(
            destination,
            challenge,
        )

        if not document.is_file():
            raise RuntimeError(
                f"Challenge chapter not found: "
                f"{document}"
            )

    beginners = destination / "beginners"

    for document in sorted(
        beginners.rglob("*.md")
    ):
        updated = process_document(
            document,
            catalog,
            destination,
            inserted,
        )

        pending_documents[document] = updated

    missing = set(catalog) - inserted

    if missing:
        message = (
            "Challenges without discovery markers: "
            + ", ".join(sorted(missing))
        )

        if strict:
            raise RuntimeError(message)

        print(f"Warning: {message}")

    copy_assets(destination)

    for document, content in pending_documents.items():
        original = document.read_text(
            encoding="utf-8"
        )

        if content != original:
            document.write_text(
                content,
                encoding="utf-8",
            )

    logic_count = sum(
        catalog[identifier]["module"] == "logic"
        for identifier in inserted
    )

    introduction_count = sum(
        catalog[identifier]["module"] == "introduction"
        for identifier in inserted
    )

    print()
    print("Learning challenges generated.")
    print(f"Catalog challenges: {len(catalog)}")
    print(f"Inserted challenges: {len(inserted)}")
    print(f"Logic challenges: {logic_count}")
    print(
        f"Introduction challenges: "
        f"{introduction_count}"
    )
    print(f"Missing markers: {len(missing)}")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description=(
            "Generate Hurtip Learning discovery points."
        )
    )

    parser.add_argument(
        "--strict",
        action="store_true",
        help="Require every challenge marker.",
    )

    arguments = parser.parse_args()

    generate_learning_challenges(
        ROOT / "docs",
        strict=arguments.strict,
    )
