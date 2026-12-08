"""Generate interactive logic experiments for Hurtip Learning."""

import json
import re
import shutil

from html import escape
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"

CONFIG = ASSETS_DIR / "data/logic-experiments.json"


def copy_asset(relative_path, destination):
    source = ASSETS_DIR / relative_path
    target = destination / "assets" / relative_path

    if not source.is_file():
        raise FileNotFoundError(source)

    target.parent.mkdir(parents=True, exist_ok=True)

    shutil.copy2(source, target)

    print(f"[OK] Logic simulator asset: {relative_path}")


def render_experiment(experiment):
    identifier = escape(experiment["id"], quote=True)
    title = escape(experiment["title"])
    question = escape(experiment["question"])

    image_alt = escape(
        experiment.get("image_alt", "Bilhete do experimento."),
        quote=True,
    )

    editor_label = escape(
        experiment.get("editor_label", "Suas instruções")
    )

    button_label = escape(
        experiment.get("button_label", "Executar")
    )

    success_title = escape(
        experiment.get(
            "success_title",
            "Você construiu sua primeira solução!",
        )
    )

    success_message = escape(
        experiment.get(
            "success_message",
            "Mas será que suas instruções funcionariam em qualquer situação?",
        )
    )

    help_text = escape(experiment.get("help", ""))
    reflection = escape(experiment.get("reflection", ""))

    help_block = (
        f'<p class="hurtip-logic-help">{help_text}</p>'
        if help_text else ""
    )

    reflection_block = (
        f'<p class="hurtip-logic-reflection">{reflection}</p>'
        if reflection else ""
    )

    rows = int(experiment.get(
        "rows",
        14 if experiment.get("mode") == "conditional" else 7,
    ))

    depth = len(Path(experiment["document"]).parent.parts)

    image = escape(
        "../" * depth + "assets/" + experiment["image"],
        quote=True,
    )

    configuration = escape(
        json.dumps(experiment, ensure_ascii=False),
        quote=True,
    )

    vocabulary = "\n".join(
        '<button type="button" '
        'class="hurtip-logic-instruction" '
        'draggable="true" '
        'data-logic-instruction="'
        + escape(item["label"], quote=True)
        + '" title="Arraste ou clique para adicionar">'
        '<span class="hurtip-logic-grip" aria-hidden="true">'
        '&#8942;&#8942;</span>'
        '<span class="hurtip-logic-instruction-text">'
        + escape(item["label"])
        + '</span>'
        '<span class="hurtip-logic-add" aria-hidden="true">'
        '+</span></button>'
        for item in experiment["vocabulary"]
    )

    return f'''
<!-- logic-experiment:{identifier}:start -->

<section class="hurtip-logic-simulator"
         data-hurtip-logic-simulator
         data-experiment="{configuration}"
         aria-label="{title}">

    <div class="hurtip-logic-header">
        <span class="hurtip-logic-header-icon"
              aria-hidden="true">&gt;_</span>
        <span class="hurtip-logic-header-title">
            Hurtip — Laboratório de lógica
        </span>
    </div>

    <div class="hurtip-logic-illustration">
        <img src="{image}"
             alt="{image_alt}"
             loading="lazy"
             decoding="async">
    </div>

    <p class="hurtip-logic-question">{question}</p>

    {help_block}

    <div class="hurtip-logic-workspace">

        <div class="hurtip-logic-vocabulary">

            <span class="hurtip-logic-label">
                Instruções reconhecidas
            </span>

            <p class="hurtip-logic-vocabulary-hint">
                Arraste as instruções para o editor, clique para
                adicioná-las ou escreva diretamente nele.
            </p>

            <div class="hurtip-logic-vocabulary-list">
                {vocabulary}
            </div>

        </div>

        <div class="hurtip-logic-editor">

            <label class="hurtip-logic-label"
                   for="logic-source-{identifier}">
                {editor_label}
            </label>

            <textarea
                id="logic-source-{identifier}"
                class="hurtip-logic-source"
                data-logic-source
                placeholder="Escreva uma instrução por linha..."
                spellcheck="false"
                autocomplete="off"
                autocapitalize="off"
                rows="{rows}"></textarea>

            <div class="hurtip-logic-actions">

                <button type="button"
                        class="hurtip-logic-button"
                        data-logic-clear>
                    Limpar
                </button>

                <button type="button"
                        class="hurtip-logic-button hurtip-logic-run"
                        data-logic-run
                        disabled>
                    {button_label}
                </button>

            </div>

        </div>

    </div>

    <div class="hurtip-logic-terminal">

        <span class="hurtip-logic-terminal-title">
            Terminal simulado
        </span>

        <div class="hurtip-logic-output"
             data-logic-output
             role="log"
             aria-live="polite">

            <span class="hurtip-logic-log-idle">
                Aguardando instruções...
            </span>

        </div>

    </div>

    <div class="hurtip-logic-result"
         data-logic-result
         role="status"
         hidden>

        <strong>{success_title}</strong>

        <p>{success_message}</p>

        {reflection_block}

    </div>

    <noscript>
        Ative o JavaScript para executar este experimento.
    </noscript>

</section>

<!-- logic-experiment:{identifier}:end -->
'''.strip()


def insert_experiment(destination, experiment):
    document = destination / experiment["document"]

    if not document.is_file():
        raise FileNotFoundError(document)

    source = document.read_text(encoding="utf-8")

    identifier = experiment["id"]

    start = f"<!-- logic-experiment:{identifier}:start -->"
    end = f"<!-- logic-experiment:{identifier}:end -->"

    source = re.sub(
        r"\n*" + re.escape(start)
        + r".*?" + re.escape(end) + r"\n*",
        "\n\n",
        source,
        flags=re.DOTALL,
    )

    anchor = experiment["anchor"]

    if source.count(anchor) != 1:
        raise ValueError(
            f"Expected one logic experiment anchor: {identifier}"
        )

    block = render_experiment(experiment)

    source = source.replace(
        anchor,
        anchor + "\n\n" + block,
        1,
    )

    document.write_text(source, encoding="utf-8")

    print(f"[EXPERIMENT] {identifier}")


def generate_learning_logic_simulator(destination):
    destination = Path(destination)

    configuration = json.loads(
        CONFIG.read_text(encoding="utf-8")
    )

    if configuration["version"] != 1:
        raise ValueError("Unsupported logic experiment version")

    experiments = configuration["experiments"]

    print()
    print("[INFO] Generating logic experiments")

    copy_asset(
        "stylesheets/logic-simulator.css",
        destination,
    )

    copy_asset(
        "javascripts/logic-simulator.js",
        destination,
    )

    copy_asset(
        "javascripts/logic-simulator-ui.js",
        destination,
    )

    for experiment in experiments:
        copy_asset(experiment["image"], destination)
        insert_experiment(destination, experiment)

    print(f"[OK] Logic experiments generated: {len(experiments)}")
