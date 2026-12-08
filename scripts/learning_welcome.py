import re
import shutil
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "assets"

START = "<!-- learning-welcome:start -->"
END = "<!-- learning-welcome:end -->"


SECTION_ICONS = {
    "Antes de escrever código": (
        "purple",
        '''
        <path d="M12 4a4 4 0 0 0-7 3
                 a4 4 0 0 0-1 7
                 a4 4 0 0 0 8 4Z"/>
        <path d="M12 4a4 4 0 0 1 7 3
                 a4 4 0 0 1 1 7
                 a4 4 0 0 1-8 4Z"/>
        <path d="M8 8v3l-2 2
                 M16 8v3l2 2
                 M8 17v-2
                 M16 17v-2"/>
        '''
    ),
    "Vamos aprender criando?": (
        "green",
        '''
        <path d="m8 6-6 6 6 6
                 m8-12 6 6-6 6
                 m-2-16-4 20"/>
        '''
    ),
    "Você não precisa aprender sozinho": (
        "cyan",
        '''
        <path d="M12 2 14.5 9.5
                 22 12 14.5 14.5
                 12 22 9.5 14.5
                 2 12 9.5 9.5Z"/>
        '''
    ),
    "Vamos começar?": (
        "gold",
        '''
        <circle cx="12" cy="12" r="9"/>
        <path d="m16 8-3 5-5 3 3-5Z"/>
        '''
    ),
}


def copy_assets(destination):
    files = (
        "images/welcome.svg",
        "stylesheets/welcome.css",
    )

    for filename in files:
        source = ASSETS_DIR / filename
        target = destination / "assets" / filename

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(source, target)


def create_hero(title, reading):
    from html import escape

    reading = reading.replace("**", "").strip()

    return f"""{START}

<div class="hurtip-welcome-hero">

    <img
        src="../../assets/images/welcome.svg"
        class="hurtip-welcome-illustration"
        alt="Curiosidade, lógica, conhecimento e programação"
    >

    <p class="hurtip-welcome-eyebrow">
        Tudo começa com curiosidade
    </p>

    <div class="hurtip-welcome-title">
        {escape(title)}
    </div>

    <p class="hurtip-welcome-description">
        Aprenda a pensar, experimente suas ideias
        e descubra o que você consegue construir.
    </p>

    <div class="hurtip-welcome-reading">
        {escape(reading)}
    </div>

</div>

{END}
"""


def create_section_icon(color, paths):
    paths = " ".join(paths.split())

    return (
        f'<span class="hurtip-welcome-section-icon '
        f'hurtip-welcome-{color}" aria-hidden="true">'
        '<svg xmlns="http://www.w3.org/2000/svg" '
        'viewBox="0 0 24 24" fill="none" '
        'stroke="currentColor" stroke-width="1.6" '
        'stroke-linecap="round" '
        'stroke-linejoin="round">'
        f'{paths}</svg></span>'
    )


def generate_learning_welcome(destination):
    destination = Path(destination)

    document = (
        destination / "beginners" / "WELCOME.md"
    )

    if not document.is_file():
        raise RuntimeError(
            "Welcome document not found"
        )

    content = document.read_text(
        encoding="utf-8"
    )

    copy_assets(destination)

    # Avoid inserting the same hero twice.
    if START in content:
        print("[OK] Welcome experience already generated")
        return

    title = re.search(
        r"^# (.+)$",
        content,
        flags=re.MULTILINE,
    )

    reading = re.search(
        r"<!-- reading-time:start -->"
        r"(.*?)"
        r"<!-- reading-time:end -->",
        content,
        flags=re.DOTALL,
    )

    if not title or not reading:
        raise RuntimeError(
            "Unexpected welcome document structure"
        )

    if reading.start() < title.end():
        raise RuntimeError(
            "Unexpected reading time position"
        )

    hero = create_hero(
        title.group(1),
        reading.group(1).strip(),
    )

    content = (
        content[:title.start()]
        + "# " + title.group(1) + "\n\n"
        + hero
        + content[reading.end():]
    )

    for heading, (color, paths) in SECTION_ICONS.items():
        original = f"## {heading}"

        icon = create_section_icon(color, paths)

        replacement = f"## {icon} {heading}"

        content = re.sub(
            rf"^{re.escape(original)}$",
            lambda match: replacement,
            content,
            count=1,
            flags=re.MULTILINE,
        )

    document.write_text(
        content.rstrip() + "\n",
        encoding="utf-8",
    )

    print("[OK] Welcome experience generated")


if __name__ == "__main__":
    generate_learning_welcome(ROOT / "docs")
