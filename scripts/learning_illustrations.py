"""Generate educational illustrations for Hurtip Learning."""

import re
import shutil

from pathlib import Path
from html import escape


ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"


ILLUSTRATIONS = (
    {
        "id": "building-from-zero",
        "document": "index.md",
        "image": "images/building-from-zero.svg",
        "anchor": "# Hurtip Learning",
        "alt": (
            "Quatro etapas conectadas representam "
            "o processo de começar, organizar, "
            "programar e criar."
        ),
    },
    {
        "id": "learning-path",
        "document": "beginners/WELCOME.md",
        "image": "images/learning-path.svg",
        "anchor": "Por isso, nossa jornada começa pela lógica de programação.",
        "alt": (
            "Caminho sinuoso conectando conceitos "
            "de lógica de programação, desde a "
            "curiosidade até a criação de programas."
        ),
    },
    {
        "id": "hurtip-possibilities",
        "document": "beginners/00-before-starting.md",
        "image": "images/introduction/hurtip-possibilities.svg",
        "anchor": 'Imagine o que podemos criar combinando tudo o que aprendemos até aqui.',
        "alt": (
            "Uma instrução em Hurtip conectada a seis "
            "áreas de criação: robótica, jogos, automação, "
            "segurança, arte e ferramentas."
        ),
    },
    {
        "id": "error-types",
        "document": "beginners/logic/08-logical-errors.md",
        "image": "images/logic/error-types.svg",
        "anchor": '| Erro de lógica (_logic error_)     | O programa executou, mas produziu um resultado indesejado. |',
        "alt": (
            "Três terminais demonstrando as diferenças "
            "entre erros de sintaxe, execução e lógica."
        ),
    },
    {
        "id": "logical-error",
        "document": "beginners/logic/08-logical-errors.md",
        "image": "images/logic/logical-error.svg",
        "anchor": "Mas esperávamos `24`.",
        "alt": (
            "Comparação entre a soma de 8 mais 3, "
            "que resulta em 11, e a multiplicação "
            "de 8 por 3, que resulta em 24."
        ),
    },
    {
        "id": "problem-decomposition",
        "document": "beginners/logic/07-decomposition.md",
        "image": "images/logic/problem-decomposition.svg",
        "anchor": (
            "Em vez de tentar resolver tudo de uma vez, "
            "dividimos o problema em pequenas\n"
            "tarefas."
        ),
        "alt": (
            "A tarefa de arrumar um quarto dividida "
            "em quatro tarefas menores: guardar roupas, "
            "organizar livros, guardar brinquedos "
            "e organizar sapatos."
        ),
    },
    {
        "id": "information-boxes",
        "document": "beginners/logic/05-logical-operators.md",
        "image": "images/logic/information-boxes.svg",
        "anchor": "## Imagine algumas caixas",
        "alt": (
            "Cinco caixas armazenando informações "
            "sobre marca, validade, disponibilidade, "
            "preço e quantidade."
        ),
    },
    {
        "id": "access-control",
        "document": "beginners/logic/05-logical-operators.md",
        "image": "images/logic/access-control.svg",
        "anchor": "## Colocando a lógica em prática",
        "alt": (
            "Cartão autorizado e senha correta "
            "combinados pelo operador AND, "
            "permitindo o acesso."
        ),
    },
    {
        "id": "temperature-control",
        "document": "beginners/logic/04-decisions.md",
        "image": "images/logic/temperature-control.svg",
        "anchor": "a temperatura de um ambiente.",
        "alt": (
            "Três estados de temperatura mostrando "
            "quando ligar ou desligar o aquecedor "
            "e o ventilador."
        ),
    },
    {
        "id": "decision-making",
        "document": "beginners/logic/04-decisions.md",
        "image": "images/logic/decision-making.svg",
        "anchor": "um raciocínio semelhante.",
        "alt": (
            "Robô verificando se está chovendo "
            "e escolhendo entre levar um guarda-chuva "
            "ou sair sem guarda-chuva."
        ),
    },
    {
        "id": "backpack-challenge",
        "document": "beginners/logic/01-problem-solving.md",
        "image": "images/logic/backpack-challenge.svg",
        "anchor": "preparar uma mochila para um dia fora de casa.",
        "alt": (
            "Mochila cercada por um guarda-chuva, "
            "uma garrafa de água, um caderno e uma roupa."
        ),
    },
    {
        "id": "input-process-output",
        "document": "beginners/logic/03-input-process-output.md",
        "image": "images/logic/input-process-output.svg",
        "anchor": "Você encontrou três produtos:",
        "alt": (
            "Três valores entram em um processador "
            "que realiza a soma e apresenta "
            "o resultado de 26 reais."
        ),
    },
    {
        "id": "recipe-algorithm",
        "document": "beginners/logic/02-algorithms.md",
        "image": "images/logic/recipe-algorithm.svg",
        "anchor": (
            "Você já seguiu uma receita para preparar alguma coisa?"
        ),
        "position": "before",
        "alt": (
            "Sequência de quatro etapas para preparar um bolo: "
            "ingredientes, preparação, forno e resultado."
        ),
    },
    {
        "id": "algorithm-sequence",
        "document": "beginners/logic/02-algorithms.md",
        "image": "images/logic/algorithm-sequence.svg",
        "anchor": "ou outras formas de representar nossas ideias.",
        "alt": (
            "Robô apresentando uma sequência organizada "
            "de cinco instruções para preparar um bolo."
        ),
    },
    {
        "id": "excessive-instructions",
        "document": "beginners/logic/01-problem-solving.md",
        "image": "images/logic/excessive-instructions.svg",
        "anchor": (
            "Quanto tempo você levaria apenas "
            "para ler essas instruções?"
        ),
        "alt": (
            "Robô sobrecarregado com instruções "
            "excessivas para comprar um suco."
        ),
    },
    {
        "id": "missing-instruction",
        "document": "beginners/logic/01-problem-solving.md",
        "image": "images/logic/missing-instruction.svg",
        "anchor": (
            "Não existe nenhuma instrução explicando "
            "o que fazer nessa situação."
        ),
        "alt": (
            "Robô confuso segurando uma lista de "
            "instruções incompleta."
        ),
    },
    {
        "id": "market",
        "document": "beginners/logic/01-problem-solving.md",
        "image": "images/logic/market.svg",
        "anchor": (
            "Você chega ao mercado, procura pelo suco "
            "e percebe que não tem."
        ),
        "alt": (
            "Prateleira com o suco de laranja indisponível "
            "e três refrigerantes disponíveis."
        ),
    },
)


def copy_asset(relative_path, destination):
    source = ASSETS_DIR / relative_path
    target = destination / "assets" / relative_path

    if not source.is_file():
        raise FileNotFoundError(source)

    target.parent.mkdir(parents=True, exist_ok=True)

    shutil.copy2(source, target)

    print(f"[OK] Illustration asset: {relative_path}")


def insert_illustration(destination, illustration):
    document = destination / illustration["document"]

    if not document.is_file():
        raise FileNotFoundError(document)

    source = document.read_text(encoding="utf-8")

    identifier = illustration["id"]

    start = f"<!-- illustration:{identifier}:start -->"
    end = f"<!-- illustration:{identifier}:end -->"

    source = re.sub(
        r"\n*" + re.escape(start)
        + r".*?" + re.escape(end) + r"\n*",
        "\n\n",
        source,
        flags=re.DOTALL,
    )

    anchor = illustration["anchor"]

    if source.count(anchor) != 1:
        raise ValueError(
            f"Expected one illustration anchor: {identifier}"
        )

    depth = len(Path(illustration["document"]).parent.parts)

    if depth == 0:
        image = "assets/" + illustration["image"]
    else:
        image = "../" * max(1, depth - 1) + "assets/" + illustration["image"]
    alt = escape(illustration["alt"], quote=True)

    block = f'''
{start}

<figure class="hurtip-learning-illustration">
    <img src="{image}"
         alt="{alt}"
         loading="lazy"
         decoding="async">
</figure>

{end}
'''

    position = illustration.get("position", "after")

    if position == "before":
        replacement = block.strip() + "\n\n" + anchor
    elif position == "after":
        replacement = anchor + "\n\n" + block.strip()
    else:
        raise ValueError(
            f"Invalid illustration position: {identifier}"
        )

    source = source.replace(
        anchor,
        replacement,
        1,
    )

    document.write_text(source, encoding="utf-8")

    print(f"[ILLUSTRATION] {identifier}")


def generate_learning_illustrations(destination):
    destination = Path(destination)

    print()
    print("[INFO] Generating learning illustrations")

    copy_asset(
        "stylesheets/illustrations.css",
        destination,
    )

    for illustration in ILLUSTRATIONS:
        copy_asset(
            illustration["image"],
            destination,
        )

        insert_illustration(
            destination,
            illustration,
        )

    print(
        f"[OK] Illustrations generated: {len(ILLUSTRATIONS)}"
    )
