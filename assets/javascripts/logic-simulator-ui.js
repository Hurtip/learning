(function () {
    "use strict";

    const STORAGE_PREFIX = "hurtip.learning.logic.v1.";

    function initializeSimulator(container) {
        if (container.dataset.logicInitialized === "true") {
            return;
        }

        const simulator = window.HurtipLogicSimulator;

        if (!simulator) {
            console.error("Hurtip Logic Simulator unavailable.");
            return;
        }

        const experiment = JSON.parse(
            container.dataset.experiment
        );

        const source = container.querySelector("[data-logic-source]");
        const run = container.querySelector("[data-logic-run]");
        const clear = container.querySelector("[data-logic-clear]");
        const output = container.querySelector("[data-logic-output]");
        const result = container.querySelector("[data-logic-result]");

        const storageKey = STORAGE_PREFIX + experiment.id;

        container.dataset.logicInitialized = "true";

        function save() {
            try {
                localStorage.setItem(storageKey, source.value);
            } catch (error) {
                console.warn("Unable to save logic experiment.", error);
            }
        }

        function restore() {
            try {
                source.value = localStorage.getItem(storageKey) || "";
            } catch (error) {
                console.warn("Unable to restore logic experiment.", error);
            }
        }

        function updateInstructionAvailability() {
            if (!experiment.unique_instructions) {
                return;
            }

            const normalize = simulator.normalizeInstruction;

            const used = new Set(
                source.value
                    .split(/\r?\n/)
                    .map(normalize)
                    .filter(Boolean)
            );

            const buttons = container.querySelectorAll(
                "[data-logic-instruction]"
            );

            for (const button of buttons) {
                const label = button.dataset.logicInstruction;

                const definition = experiment.vocabulary.find(
                    item => item.label === label
                );

                const expressions = [
                    label,
                    ...(definition?.aliases || [])
                ];

                const unavailable = expressions.some(
                    expression => used.has(normalize(expression))
                );

                button.disabled = unavailable;
                button.draggable = !unavailable;

                button.classList.toggle(
                    "hurtip-logic-instruction-used",
                    unavailable
                );

                button.title = unavailable
                    ? "Instrucao ja utilizada"
                    : "Arraste ou clique para adicionar";

                const indicator = button.querySelector(
                    ".hurtip-logic-add"
                );

                if (indicator) {
                    indicator.textContent = unavailable
                        ? "\u2713"
                        : "+";
                }
            }
        }

        function updateControls() {
            run.disabled = !source.value.trim();

            updateInstructionAvailability();
        }

        function resetOutput(message) {
            output.replaceChildren();

            const line = document.createElement("span");

            line.className = "hurtip-logic-log-idle";
            line.textContent = message;

            output.appendChild(line);

            result.hidden = true;
        }

        function execute() {
            if (!source.value.trim()) {
                return;
            }

            const execution = simulator.execute(
                source.value,
                experiment
            );

            output.replaceChildren();

            for (const log of execution.logs) {
                const line = document.createElement("span");

                line.className = "hurtip-logic-log-" + log.type;

                line.textContent = log.line === null
                    ? log.message
                    : "Linha " + log.line + ": " + log.message;

                output.appendChild(line);
            }

            result.hidden = !execution.success;

            save();
        }


        function insertInstruction(instruction, position) {
            const value = source.value;

            let index = Math.max(
                0,
                Math.min(position, value.length)
            );

            // Preserve existing instructions when inserting
            // a new instruction in the middle of the editor.
            if (
                index > 0 &&
                value[index - 1] !== "\n" &&
                index < value.length &&
                value[index] !== "\n"
            ) {
                const nextBreak = value.indexOf("\n", index);

                index = nextBreak === -1
                    ? value.length
                    : nextBreak + 1;
            }

            const before = value.slice(0, index);
            const after = value.slice(index);

            const prefix =
                before && !before.endsWith("\n")
                    ? "\n"
                    : "";

            const suffix =
                after.startsWith("\n") ? "" : "\n";

            const insertion =
                prefix + instruction + suffix;

            source.setRangeText(
                insertion,
                index,
                index,
                "end"
            );

            source.focus();

            source.dispatchEvent(
                new Event("input", { bubbles: true })
            );
        }

        const instructionButtons = container.querySelectorAll(
            "[data-logic-instruction]"
        );

        let draggedInstruction = null;

        for (const button of instructionButtons) {
            button.addEventListener("click", function () {
                insertInstruction(
                    button.dataset.logicInstruction,
                    source.value.length
                );
            });

            button.addEventListener("dragstart", function (event) {
                draggedInstruction =
                    button.dataset.logicInstruction;

                event.dataTransfer.effectAllowed = "copy";

                event.dataTransfer.setData(
                    "text/plain",
                    draggedInstruction
                );

                event.dataTransfer.setData(
                    "application/x-hurtip-instruction",
                    experiment.id
                );

                button.classList.add(
                    "hurtip-logic-dragging"
                );
            });

            button.addEventListener("dragend", function () {
                draggedInstruction = null;

                button.classList.remove(
                    "hurtip-logic-dragging"
                );

                source.classList.remove(
                    "hurtip-logic-drop-active"
                );
            });
        }

        source.addEventListener("dragover", function (event) {
            if (!draggedInstruction) return;

            event.preventDefault();

            event.dataTransfer.dropEffect = "copy";

            source.classList.add(
                "hurtip-logic-drop-active"
            );
        });

        source.addEventListener("dragleave", function () {
            source.classList.remove(
                "hurtip-logic-drop-active"
            );
        });

        source.addEventListener("drop", function (event) {
            if (!draggedInstruction) return;

            event.preventDefault();

            source.classList.remove(
                "hurtip-logic-drop-active"
            );

            const origin = event.dataTransfer.getData(
                "application/x-hurtip-instruction"
            );

            if (origin !== experiment.id) return;

            const instruction = draggedInstruction;

            draggedInstruction = null;

            insertInstruction(
                instruction,
                source.selectionStart
            );
        });

        source.addEventListener("input", function () {
            save();
            updateControls();

            resetOutput("Instruções alteradas. Execute novamente.");
        });

        run.addEventListener("click", execute);

        clear.addEventListener("click", function () {
            source.value = "";

            save();
            updateControls();

            resetOutput("Aguardando instruções...");

            source.focus();
        });

        source.addEventListener("keydown", function (event) {
            if (
                (event.ctrlKey || event.metaKey) &&
                event.key === "Enter"
            ) {
                event.preventDefault();
                execute();
            }
        });

        restore();
        updateControls();
    }

    function initializeAll() {
        document
            .querySelectorAll("[data-hurtip-logic-simulator]")
            .forEach(initializeSimulator);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeAll);
    } else {
        initializeAll();
    }

    if (
        typeof document$ !== "undefined" &&
        typeof document$.subscribe === "function"
    ) {
        document$.subscribe(initializeAll);
    }
})();
