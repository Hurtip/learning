import re
import json
import shutil
import posixpath
from pathlib import Path

from learning_progress import (
    LOGIC_CHAPTERS,
    INTRODUCTION_CHAPTERS,
    CHAPTERS,
)


ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "assets"

START_MARKER = "<!-- learning-next-steps:start -->"
END_MARKER = "<!-- learning-next-steps:end -->"

REPOSITORY = "https://github.com/Hurtip/Hurtip"

LIBRARIES_URL = (
    "https://github.com/Hurtip/Hurtip/"
    "blob/main/docs/features/native-libraries.md"
)

PROJECTS_URL = (
    "https://github.com/orgs/Hurtip/repositories"
)


def validate_catalog():
    catalog_path = ASSETS_DIR / "data" / "next-steps.json"

    catalog = json.loads(
        catalog_path.read_text(encoding="utf-8")
    )

    if catalog.get("version") != 1:
        raise RuntimeError("Invalid next steps catalog version")

    areas = catalog.get("areas")

    if not isinstance(areas, list) or not areas:
        raise RuntimeError("Interest areas not found")

    ids = set()

    for area in areas:
        if not isinstance(area, dict):
            raise RuntimeError("Invalid interest area")

        for field in ("id", "name", "icon", "description"):
            value = area.get(field)

            if not isinstance(value, str) or not value.strip():
                raise RuntimeError(
                    f"Invalid interest area field: {field}"
                )

        if area["id"] in ids:
            raise RuntimeError(
                f"Duplicated interest area: {area['id']}"
            )

        ids.add(area["id"])

        ideas = area.get("ideas")

        if (
            not isinstance(ideas, list)
            or not ideas
            or not all(
                isinstance(idea, str) and idea.strip()
                for idea in ideas
            )
        ):
            raise RuntimeError(
                f"Invalid ideas: {area['id']}"
            )

    print(f"[OK] Interest areas validated: {len(areas)}")


def create_action(url, title, description):
    return f"""
<a class="hurtip-next-action"
   href="{url}"
   target="_blank"
   rel="noopener noreferrer">
    <span class="hurtip-next-action-title">
        {title}
    </span>
    <span class="hurtip-next-action-description">
        {description}
    </span>
</a>
""".strip()


def create_next_steps(certificate_url):
    required = ",".join(CHAPTERS)

    return f"""
<section class="hurtip-next-steps"
         data-hurtip-next-steps
         data-required-chapters="{required}"
         aria-label="Próximos passos"
         hidden>

    <span class="hurtip-next-eyebrow">
        Hurtip Learning
    </span>

    <button type="button"
            class="hurtip-next-primary"
            data-next-open>
        Explorar próximos passos
    </button>

    <dialog class="hurtip-next-dialog"
            data-next-completion
            aria-labelledby="hurtip-completion-title">

        <button type="button"
                class="hurtip-next-close"
                data-next-close
                aria-label="Fechar">
            &times;
        </button>

    <h2 id="hurtip-completion-title">
        O fim do material. O começo das suas ideias.
    </h2>

    <p class="hurtip-next-description">
        Você explorou os fundamentos da programação.
        Agora, que tal descobrir o que consegue construir
        com eles?
    </p>

    <div class="hurtip-next-summary">

        <span class="hurtip-next-summary-label">
            {len(CHAPTERS)} de {len(CHAPTERS)} capítulos concluídos
        </span>

        <h3>Olhe o quanto você avançou.</h3>

        <p>
            Durante o aprendizado, você explorou:
        </p>

        <ul>
            <li>Resolução de problemas e algoritmos.</li>
            <li>Decisões, condições e operadores lógicos.</li>
            <li>Padrões, repetições e decomposição.</li>
            <li>Criação de programas e bibliotecas.</li>
            <li>Investigação e correção de erros.</li>
            <li>Desenvolvimento assistido por IA.</li>
            <li>Compartilhamento de projetos open-source.</li>
        </ul>

    </div>

    <button type="button"
            class="hurtip-next-primary"
            data-next-recognize>
        Continuar
    </button>

    </dialog>

    <dialog class="hurtip-next-dialog"
            data-next-recognition
            aria-labelledby="hurtip-recognition-title">

        <button type="button"
                class="hurtip-next-close"
                data-next-close
                aria-label="Fechar">
            &times;
        </button>

    <div class="hurtip-recognition-emblem"
         aria-hidden="true">

        <svg viewBox="0 0 160 140"
             xmlns="http://www.w3.org/2000/svg">

            <circle cx="80" cy="65" r="56"
                    fill="#d4a72c" opacity=".035"/>

            <circle cx="80" cy="65" r="45"
                    fill="#d4a72c" opacity=".06"/>

            <circle cx="80" cy="65" r="44"
                    stroke="#d4a72c"
                    stroke-dasharray="2 6"
                    opacity=".35" fill="none"/>

            <path d="M62 83 L53 124 L75 112 L82 91
                     M98 83 L107 124 L85 112 L78 91"
                  fill="#302610"
                  stroke="#b68b24"
                  stroke-width="1.8"
                  stroke-linejoin="round"/>

            <circle cx="80" cy="64" r="31"
                    fill="#211c12"
                    stroke="#d4a72c"
                    stroke-width="2"/>

            <circle cx="80" cy="64" r="25"
                    fill="none"
                    stroke="#d4a72c"
                    stroke-width=".8"
                    opacity=".6"/>

            <path d="M69 56 L60 64 L69 72
                     M91 56 L100 64 L91 72
                     M84 51 L76 77"
                  stroke="#e4b83c"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  fill="none"/>

            <path d="M26 35 h8 M30 31 v8
                     M123 42 h8 M127 38 v8
                     M111 13 h8 M115 9 v8
                     M39 97 h8 M43 93 v8"
                  stroke="#d4a72c"
                  stroke-width="1.5"
                  stroke-linecap="round"/>

        </svg>

    </div>

    <div class="hurtip-recognition-label">
        Reconhecimento Hurtip Learning
    </div>

    <div class="hurtip-next-recognition">
        <h2 id="hurtip-recognition-title">Seu conhecimento merece reconhecimento.</h2>
        <p>
            Você pode conquistar um certificado digital
            de reconhecimento colocando em prática
            o que aprendeu e contribuindo com o código
            da Hurtip.
        </p>
    </div>

    <button type="button"
            class="hurtip-next-primary"
            data-next-discover>
        Conquistar meu certificado
    </button>

    <button type="button"
            class="hurtip-next-secondary"
            data-next-close>
        Continuar depois
    </button>

    </dialog>

    <dialog class="hurtip-next-dialog"
            data-next-discovery
            aria-labelledby="hurtip-discovery-title">

        <button type="button"
                class="hurtip-next-close"
                data-next-close
                aria-label="Fechar">
            &times;
        </button>

    <div class="hurtip-next-section">

        <h2 id="hurtip-discovery-title">
            O que você gostaria de criar?
        </h2>

        <p>
            Escolha algo que desperte sua curiosidade
            e explore algumas possibilidades.
        </p>

        <div class="hurtip-next-areas"
             data-next-areas
             role="group"
             aria-label="Áreas de interesse">
        </div>

    </div>

    <button type="button"
            class="hurtip-next-secondary"
            data-next-back>
        Voltar
    </button>

    </dialog>

</section>
""".strip()


def copy_assets(destination):
    files = (
        Path("data/next-steps.json"),
        Path("images/certificate-recognition.svg"),
        Path("images/explore/robotics.svg"),
        Path("images/explore/games.svg"),
        Path("images/explore/security.svg"),
        Path("images/explore/automation.svg"),
        Path("images/explore/science.svg"),
        Path("images/explore/art.svg"),
        Path("images/explore/tools.svg"),
        Path("images/explore/undecided.svg"),
        Path("javascripts/learning-next-steps.js"),
        Path("stylesheets/learning-next-steps.css"),
    )

    for relative in files:
        source = ASSETS_DIR / relative
        target = destination / "assets" / relative

        if not source.is_file():
            raise RuntimeError(
                f"Required next steps asset not found: {source}"
            )

        target.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(source, target)

        print(f"[OK] Next steps asset: {relative}")


def create_explore_pages(destination):
    from html import escape

    catalog = json.loads(
        (ASSETS_DIR / "data" / "next-steps.json")
        .read_text(encoding="utf-8")
    )

    directory = destination / "explore"
    directory.mkdir(parents=True, exist_ok=True)

    colors = {
        "robotics": "#38bdf8",
        "games": "#a78bfa",
        "security": "#4ade80",
        "automation": "#fb923c",
        "science": "#22d3ee",
        "art": "#f472b6",
        "tools": "#60a5fa",
        "undecided": "#d4a72c",
    }

    icons = {
        "code": '<path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 4l-4 16"/>',
        "book": '<path d="M12 5v16M3 4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3Z"/>',
        "folder": '<path d="M3 7V5h7l2 2h9v13H3Z"/>',
        "list": '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
        "idea": '<path d="M9 18h6M10 22h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z"/>',
        "fork": '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M6 7v3a6 6 0 0 0 6 6v1M18 7v3a6 6 0 0 1-6 6"/>',
        "award": '<circle cx="12" cy="9" r="6"/><path d="m8 14-2 8 6-3 6 3-2-8m-7-5 2 2 4-4"/>',
        "arrow": '<path d="M7 17 17 7M7 7h10v10"/>',
    }

    def icon(name):
        return (
            '<svg viewBox="0 0 24 24" '
            'xmlns="http://www.w3.org/2000/svg" '
            'fill="none" stroke="currentColor" '
            'stroke-width="1.7" stroke-linecap="round" '
            'stroke-linejoin="round" aria-hidden="true">'
            + icons[name] + '</svg>'
        )

    resources = [
        ("book", "Documentação das bibliotecas",
         "Conheça os recursos disponíveis.", LIBRARIES_URL),

        ("folder", "Explorar projetos existentes",
         "Descubra o que já está sendo construído.", PROJECTS_URL),

        ("list", "Explorar propostas existentes",
         "Conheça as ideias da comunidade.", REPOSITORY + "/issues"),

        ("idea", "Propor uma ideia",
         "Compartilhe uma nova possibilidade.", REPOSITORY + "/issues/new"),

        ("fork", "Criar um fork da Hurtip",
         "Experimente suas próprias alterações.", REPOSITORY + "/fork"),
    ]

    for area in catalog["areas"]:
        area_id = area["id"]

        if not re.fullmatch(r"[a-z0-9-]+", area_id):
            raise RuntimeError(f"Invalid area ID: {area_id}")

        color = colors.get(area_id, "#38bdf8")
        name = escape(area["name"])
        description = escape(area["description"])

        ideas = []

        for number, idea in enumerate(area["ideas"], 1):
            ideas.append(f"""
<div class="hurtip-explore-idea">
    <span class="hurtip-explore-icon">
        {icon("code")}
    </span>
    <div>
        <span class="hurtip-explore-small">
            Ideia {number:02d}
        </span>
        <strong>{escape(idea)}</strong>
    </div>
</div>
""")

        actions = []

        for symbol, title, detail, url in resources:
            actions.append(f"""
<a class="hurtip-explore-resource"
   href="{escape(url, quote=True)}"
   target="_blank"
   rel="noopener noreferrer">
    <span class="hurtip-explore-icon">
        {icon(symbol)}
    </span>
    <span class="hurtip-explore-resource-text">
        <strong>{escape(title)}</strong>
        <small>{escape(detail)}</small>
    </span>
    <span class="hurtip-explore-arrow">
        {icon("arrow")}
    </span>
</a>
""")

        other_areas = []

        for other in catalog["areas"]:
            if other["id"] == area_id:
                continue

            other_id = escape(other["id"], quote=True)
            other_name = escape(other["name"])

            other_areas.append(f"""
<a class="hurtip-explore-other"
   href="../{other_id}/">
    <img src="../../assets/images/explore/{other_id}.svg"
         alt="" width="48" height="48">
    <span>{other_name}</span>
</a>
""")

        idea_cards = "\n".join(ideas)
        resource_cards = "\n".join(actions)
        other_cards = "\n".join(other_areas)

        content = f"""---
title: {area['name']}
hide:
  - toc
---

<div class="hurtip-explore-page"
     style="--explore-color: {color};">

<div class="hurtip-explore-hero">

    <img class="hurtip-explore-illustration"
         src="../../assets/images/explore/{area_id}.svg"
         alt="" width="180" height="180">

    <span class="hurtip-explore-eyebrow">
        Explore suas possibilidades
    </span>

    <h1>{name}</h1>

    <p>{description}</p>

</div>

<section class="hurtip-explore-section">

    <h2>O que você pode criar?</h2>

    <div class="hurtip-explore-ideas">
        {idea_cards}
    </div>

    <p class="hurtip-explore-note">
        Algumas ideias podem exigir recursos que ainda
        não estão disponíveis na Hurtip.
    </p>

</section>

<section class="hurtip-explore-section">

    <h2>Conheça o que já existe.</h2>

    <p>
        Antes de começar, explore as bibliotecas,
        os projetos e as propostas existentes.
    </p>

    <p>
        Talvez alguém já tenha desenvolvido parte
        daquilo que você precisa. Você pode reutilizar
        esses recursos, melhorar algo existente
        ou explorar uma nova possibilidade.
    </p>

    <div class="hurtip-explore-resources">
        {resource_cards}
    </div>

</section>

<section class="hurtip-explore-section">

    <h2>Comece a construir.</h2>

    <p>
        Você não precisa saber tudo para começar.
        Escolha uma ideia pequena, experimente
        e aprenda durante o desenvolvimento.
    </p>

    <p>
        Caso a Hurtip ainda não possua os recursos
        necessários, compartilhe uma proposta.
    </p>

</section>

<section class="hurtip-explore-recognition">

    <div class="hurtip-explore-award">
        {icon("award")}
    </div>

    <h2>Seu conhecimento merece reconhecimento.</h2>

    <p>
        Coloque em prática o que aprendeu, contribua
        com a Hurtip e conquiste gratuitamente seu
        certificado digital de reconhecimento.
    </p>

    <a class="hurtip-explore-primary"
       href="../../certificate/">
        Como conquistar meu certificado
    </a>

</section>

<section class="hurtip-explore-section">

    <h2>Explore outras possibilidades.</h2>

    <p>
        Sua curiosidade não precisa se limitar
        a uma única área.
    </p>

    <div class="hurtip-explore-other-grid">
        {other_cards}
    </div>

</section>

<a class="hurtip-explore-home" href="../../">
    &larr; Voltar para Hurtip Learning
</a>

</div>
"""

        target = directory / f"{area_id}.md"
        target.write_text(content, encoding="utf-8")

        print(f"[EXPLORE] {area_id}.md")


def create_certificate_page(destination):
    source = ASSETS_DIR / "templates" / "certificate.md"
    target = destination / "certificate.md"

    if not source.is_file():
        raise RuntimeError("Certificate template not found")

    shutil.copy2(source, target)

    print("[OK] Certificate page generated")


def get_certificate_url(document, destination):
    relative = document.relative_to(destination)

    if relative.name.lower() in ("index.md", "readme.md"):
        directory = relative.parent
    else:
        directory = relative.with_suffix("")

    return posixpath.relpath(
        "certificate",
        start=directory.as_posix(),
    ) + "/"


def update_document(document, destination):
    if not document.is_file():
        raise RuntimeError(
            f"Next steps document not found: {document}"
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

    certificate_url = get_certificate_url(
        document,
        destination,
    )

    block = (
        f"{START_MARKER}\n\n"
        f"{create_next_steps(certificate_url)}\n\n"
        f"{END_MARKER}"
    )

    document.write_text(
        content.rstrip() + "\n\n" + block + "\n",
        encoding="utf-8",
    )

    print(f"[NEXT STEPS] {document.name}")


def generate_learning_next_steps(destination):
    destination = Path(destination)

    beginners = destination / "beginners"
    logic = beginners / "logic"

    print("\n[INFO] Generating learning next steps")

    validate_catalog()
    copy_assets(destination)
    create_certificate_page(destination)
    create_explore_pages(destination)

    update_document(destination / "index.md", destination)
    update_document(beginners / "README.md", destination)

    for chapter in LOGIC_CHAPTERS:
        update_document(logic / f"{chapter}.md", destination)

    for chapter in INTRODUCTION_CHAPTERS:
        update_document(beginners / f"{chapter}.md", destination)

    print("[OK] Learning next steps generated")


if __name__ == "__main__":
    generate_learning_next_steps(ROOT / "docs")
