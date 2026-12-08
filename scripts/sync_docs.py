import argparse
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from reading_time import generate_reading_times
from learning_progress import generate_learning_progress
from learning_resume import generate_learning_resume
from learning_achievements import generate_learning_achievements
from learning_challenges import generate_learning_challenges
from learning_next_steps import generate_learning_next_steps
from learning_welcome import generate_learning_welcome
from learning_illustrations import generate_learning_illustrations
from learning_logic_simulator import generate_learning_logic_simulator
from learning_community import generate_learning_community


ROOT = Path(__file__).resolve().parents[1]
DOCS_DIR = ROOT / "docs"

REPOSITORY = "https://github.com/Hurtip/Hurtip.git"


# Shared learning documents.
SHARED_DOCUMENTS = (
    "README.md",
    "WELCOME.md",
    "using-ai.md",
)


# Introduction to programming learning path.
INTRODUCTION_DOCUMENTS = (
    "00-before-starting.md",
    "01-getting-started.md",
    "02-first-program.md",
    "03-learning-with-ai.md",
    "04-debugging.md",
    "05-first-library.md",
    "06-publishing.md",
    "07-contributing.md",
)


# Programming logic learning path.
LOGIC_DOCUMENTS = (
    "logic/README.md",
    "logic/01-problem-solving.md",
    "logic/02-algorithms.md",
    "logic/03-input-process-output.md",
    "logic/04-decisions.md",
    "logic/05-logical-operators.md",
    "logic/06-repetition.md",
    "logic/07-decomposition.md",
    "logic/08-logical-errors.md",
    "logic/09-challenges.md",
    "logic/10-from-logic-to-code.md",
)


REQUIRED_FILES = (
    *SHARED_DOCUMENTS,
    *INTRODUCTION_DOCUMENTS,
    *LOGIC_DOCUMENTS,
)


ROOT_DOCUMENTS = (
    "README.md",
    "CONTRIBUTING.md",
    "CODE_OF_CONDUCT.md",
    "GOVERNANCE.md",
)


HOMEPAGE = """# Hurtip Learning

## Tudo começa com curiosidade.

Aprenda programação enquanto cria, experimenta
e participa de projetos reais.

Você não precisa ter experiência para começar.

[Comece sua jornada](beginners/WELCOME.md){ .md-button .md-button--primary }

## Aprenda criando.

Desenvolva seus primeiros programas, descubra como resolver
problemas e compartilhe suas criações.

Aprenda no seu ritmo, questione e experimente.

## Conhecimento livre.

Uma experiência gratuita, independente e construída
coletivamente.

---

O conhecimento é livre. O caminho é seu. A construção é coletiva.

**A Hurtip é do povo. De pessoas, para pessoas.**
"""


def run(command):
    subprocess.run(command, check=True)


def validate(source):
    beginners = source / "docs" / "beginners"

    missing_documents = []

    for filename in REQUIRED_FILES:
        if not (beginners / filename).is_file():
            missing_documents.append(
                f"docs/beginners/{filename}"
            )

    for filename in ROOT_DOCUMENTS:
        if not (source / filename).is_file():
            missing_documents.append(filename)

    if missing_documents:
        missing = "\n".join(
            f"  - {filename}"
            for filename in missing_documents
        )

        raise RuntimeError(
            f"Required documents not found:\n{missing}"
        )

    print("[OK] Required documents validated")

    print(
        "[OK] Introduction to programming: "
        f"{len(INTRODUCTION_DOCUMENTS)} chapters"
    )

    print(
        "[OK] Programming logic: "
        f"{len(LOGIC_DOCUMENTS) - 1} chapters"
    )

    print(
        "[OK] Total learning chapters: "
        f"{len(INTRODUCTION_DOCUMENTS) + len(LOGIC_DOCUMENTS) - 1}"
    )


def copy_documentation(source, destination):
    shutil.copytree(
        source / "docs",
        destination,
        ignore=shutil.ignore_patterns(
            ".git",
            "__pycache__",
        ),
    )

    # The learning platform has its own homepage.
    original_index = destination / "index.html"

    if original_index.is_file():
        original_index.unlink()

        print("[OK] Original index.html excluded")

    print("[OK] Technical documentation copied")


def copy_community_documents(source, destination):
    community = destination / "community"

    community.mkdir(
        parents=True,
        exist_ok=True,
    )

    for filename in ROOT_DOCUMENTS:
        shutil.copy2(
            source / filename,
            community / filename,
        )

        print(f"[OK] Community document: {filename}")


def fix_document_links(source, destination, revision):
    link_pattern = re.compile(
        r"(?P<prefix>\]\()"
        r"(?P<target>[^)\s]+)"
        r"(?P<suffix>\))"
    )

    total = 0

    for document in destination.rglob("*.md"):
        relative = document.relative_to(destination)

        if (
            relative.parent == Path("community")
            and document.name in ROOT_DOCUMENTS
        ):
            original = source / document.name
        else:
            original = source / "docs" / relative

        content = document.read_text(
            encoding="utf-8",
        )

        def replace(match):
            nonlocal total

            target = match.group("target")

            # Preserve external URLs and local anchors.
            if (
                target.startswith(("#", "/", "//"))
                or re.match(
                    r"^[a-zA-Z][a-zA-Z0-9+.-]*:",
                    target,
                )
            ):
                return match.group(0)

            path, separator, fragment = target.partition("#")

            if not path:
                return match.group(0)

            resolved = (
                original.parent / path
            ).resolve()

            try:
                original_relative = resolved.relative_to(
                    source
                )
            except ValueError:
                return match.group(0)

            # Redirect root documents to the community section.
            if (
                len(original_relative.parts) == 1
                and original_relative.name in ROOT_DOCUMENTS
            ):
                new_target = (
                    destination
                    / "community"
                    / original_relative.name
                )

                replacement = Path(
                    os.path.relpath(
                        new_target,
                        document.parent,
                    )
                ).as_posix()

            # Preserve links between synchronized documents.
            elif (
                original_relative.parts
                and original_relative.parts[0] == "docs"
            ):
                new_target = destination.joinpath(
                    *original_relative.parts[1:]
                )

                if not new_target.exists():
                    return match.group(0)

                replacement = Path(
                    os.path.relpath(
                        new_target,
                        document.parent,
                    )
                ).as_posix()

            # Redirect other repository files to GitHub.
            elif resolved.exists():
                kind = (
                    "tree"
                    if resolved.is_dir()
                    else "blob"
                )

                replacement = (
                    "https://github.com/Hurtip/Hurtip/"
                    f"{kind}/{revision}/"
                    f"{original_relative.as_posix()}"
                )

            else:
                return match.group(0)

            # Preserve document anchors.
            if separator:
                replacement += f"#{fragment}"

            if replacement != target:
                total += 1

            return (
                match.group("prefix")
                + replacement
                + match.group("suffix")
            )

        updated = link_pattern.sub(
            replace,
            content,
        )

        if updated != content:
            document.write_text(
                updated,
                encoding="utf-8",
            )

    print(f"[OK] Relative links updated: {total}")


def create_homepage(destination):
    (destination / "index.md").write_text(
        HOMEPAGE,
        encoding="utf-8",
    )

    print("[OK] Learning homepage created")


def synchronize(branch):
    print(
        f"[INFO] Synchronizing Hurtip documentation: {branch}"
    )

    with tempfile.TemporaryDirectory() as temporary:
        source = Path(temporary) / "hurtip"
        staged = Path(temporary) / "documentation"

        # Download the official Hurtip repository.
        run([
            "git",
            "clone",
            "--depth", "1",
            "--branch", branch,
            REPOSITORY,
            str(source),
        ])

        # Validate the required learning materials.
        validate(source)

        revision = subprocess.check_output(
            [
                "git",
                "-C",
                str(source),
                "rev-parse",
                "HEAD",
            ],
            text=True,
        ).strip()

        # Prepare synchronized documentation.
        copy_documentation(source, staged)

        copy_community_documents(source, staged)

        fix_document_links(
            source,
            staged,
            revision,
        )

        create_homepage(staged)

        # Calculate individual and total reading times.
        generate_reading_times(staged)

        # Generate individual learning progress controls.
        generate_learning_progress(staged)

        # Generate learning resume controls.
        generate_learning_resume(staged)

        # Generate learning achievement cards and assets.
        generate_learning_achievements(staged)

        # Generate interactive discovery points and assets.
        generate_learning_challenges(staged, strict=True)

        # Generate the final learning experience.
        generate_learning_next_steps(staged)

        # Generate the welcome experience.
        generate_learning_welcome(staged)

        # Generate educational illustrations.
        generate_learning_illustrations(staged)
        generate_learning_logic_simulator(staged)

        # Generate community contribution assets.
        generate_learning_community(staged)

        # Replace the generated documentation only after
        # all preparation steps have completed.
        if DOCS_DIR.exists():
            shutil.rmtree(DOCS_DIR)

        shutil.copytree(
            staged,
            DOCS_DIR,
        )

        print()
        print(f"[OK] Source revision: {revision}")

        print(
            f"[OK] Documentation synchronized: {DOCS_DIR}"
        )

        print(
            "[OK] Reading time information generated"
        )

        print(
            "[OK] Learning progress controls generated"
        )

        print(
            "[OK] Learning resume controls generated"
        )

        print(
            "[OK] Learning achievement cards generated"
        )

        print(
            "[OK] Learning discovery points generated"
        )

        print(
            "[OK] Synchronization completed successfully"
        )


def main():
    parser = argparse.ArgumentParser(
        description="Synchronize Hurtip learning materials."
    )

    parser.add_argument(
        "--branch",
        default="main",
        help="Source branch (default: main)",
    )

    args = parser.parse_args()

    try:
        synchronize(args.branch)

    except (
        OSError,
        RuntimeError,
        subprocess.CalledProcessError,
    ) as error:
        parser.exit(
            1,
            f"[ERROR] {error}\n",
        )


if __name__ == "__main__":
    main()
