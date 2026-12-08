import re
import json
import shutil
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


def create_next_steps():
    required = ",".join(CHAPTERS)

    actions = "\n".join((
        create_action(
            LIBRARIES_URL,
            "Documentação das bibliotecas",
            "Conheça os recursos disponíveis na Hurtip.",
        ),
        create_action(
            PROJECTS_URL,
            "Explorar projetos existentes",
            "Descubra bibliotecas e projetos da comunidade.",
        ),
        create_action(
            f"{REPOSITORY}/issues",
            "Explorar propostas existentes",
            "Conheça ideias e recursos em desenvolvimento.",
        ),
        create_action(
            f"{REPOSITORY}/issues/new",
            "Propor uma ideia",
            "Compartilhe uma proposta por meio de uma issue.",
        ),
        create_action(
            f"{REPOSITORY}/fork",
            "Criar um fork da Hurtip",
            "Experimente e desenvolva sem alterar o projeto original.",
        ),
    ))

    return f"""
<section class="hurtip-next-steps"
         data-hurtip-next-steps
         data-required-chapters="{required}"
         aria-label="Próximos passos"
         hidden>

    <span class="hurtip-next-eyebrow">
        Hurtip Learning
    </span>

    <h2>O fim do material. O começo das suas ideias.</h2>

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

    <div class="hurtip-next-section">

        <h3>O que você gostaria de criar?</h3>

        <p>
            Escolha algo que desperte sua curiosidade
            e explore algumas possibilidades.
        </p>

        <div class="hurtip-next-areas"
             data-next-areas
             role="group"
             aria-label="Áreas de interesse">
        </div>

        <div class="hurtip-next-ideas"
             data-next-ideas
             aria-live="polite"
             hidden>
        </div>

    </div>

    <div class="hurtip-next-section">

        <h3>Conheça o que já existe.</h3>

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

        <div class="hurtip-next-actions">
            {actions}
        </div>

    </div>

    <div class="hurtip-next-section">

        <h3>Comece a construir.</h3>

        <p>
            Você não precisa saber tudo para começar.
            Escolha uma ideia pequena, experimente
            e aprenda durante o desenvolvimento.
        </p>

        <p>
            Se quiser contribuir com um projeto existente,
            crie um fork do repositório correspondente.
            Se preferir desenvolver uma biblioteca independente,
            você também pode criar seu próprio repositório.
        </p>

        <p>
            Caso a Hurtip ainda não possua os recursos
            necessários para sua ideia, compartilhe
            uma proposta. Podemos explorar essas
            possibilidades juntos.
        </p>

    </div>

    <div class="hurtip-next-certificate">

        <span class="hurtip-next-certificate-label">
            Reconhecimento
        </span>

        <h3>Certificado de aprendizado prático</h3>

        <p>
            Seu conhecimento merece reconhecimento.
        </p>

        <p>
            A proposta do certificado da Hurtip é reconhecer
            estudantes que demonstrem seus conhecimentos
            por meio de uma contribuição prática.
        </p>

        <p>
            Para solicitar seu certificado:
        </p>

        <ol>
            <li>
                Desenvolva uma contribuição para um projeto
                da Hurtip.
            </li>
            <li>
                Documente o que desenvolveu e explique
                os conceitos que utilizou.
            </li>
            <li>
                Envie sua contribuição por meio
                de um Pull Request.
            </li>
            <li>
                Informe na documentação que estudou
                pelo Hurtip Learning e deseja solicitar
                seu certificado.
            </li>
        </ol>

        <div class="hurtip-next-certificate-template">

            <p>
                <strong>
                    Exemplo para incluir na documentação:
                </strong>
            </p>

            <p>
                Esta contribuição foi desenvolvida a partir
                dos conhecimentos adquiridos no Hurtip Learning.
            </p>

            <p>
                <strong>O que desenvolvi:</strong><br>
                Descreva sua contribuição.
            </p>

            <p>
                <strong>O que aprendi:</strong><br>
                Explique os conceitos utilizados e os
                desafios encontrados.
            </p>

            <p>
                <strong>Certificado:</strong><br>
                Gostaria de solicitar meu certificado
                de aprendizado prático da Hurtip.
            </p>

        </div>

        <p>
            A emissão gratuita do certificado dependerá
            da análise da contribuição, da demonstração
            de conhecimento e dos critérios oficiais
            de aprovação.
        </p>

        <p class="hurtip-next-note">
            Os critérios e o processo de emissão
            estão em desenvolvimento.
        </p>

        <p>
            <em>
                Não apenas pelo que você estudou,
                mas pelo que conseguiu construir.
            </em>
        </p>

    </div>

    <p class="hurtip-next-footer">
        Continue explorando, questionando e construindo.
    </p>

</section>
""".strip()


def copy_assets(destination):
    files = (
        Path("data/next-steps.json"),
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


def update_document(document):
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

    block = (
        f"{START_MARKER}\n\n"
        f"{create_next_steps()}\n\n"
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

    update_document(destination / "index.md")
    update_document(beginners / "README.md")

    for chapter in LOGIC_CHAPTERS:
        update_document(logic / f"{chapter}.md")

    for chapter in INTRODUCTION_CHAPTERS:
        update_document(beginners / f"{chapter}.md")

    print("[OK] Learning next steps generated")


if __name__ == "__main__":
    generate_learning_next_steps(ROOT / "docs")
