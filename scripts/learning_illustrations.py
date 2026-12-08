"""Generate educational illustrations for Hurtip Learning."""

import re
import shutil

from pathlib import Path
from html import escape


ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"


ILLUSTRATIONS = (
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

    image = "../../../assets/" + illustration["image"]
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
