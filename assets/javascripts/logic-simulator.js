(function () {
    "use strict";

    function normalizeInstruction(value) {
        return value
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
            .replace(/[.!?]+$/, "")
            .replace(/\s+/g, " ");
    }

    function createVocabulary(experiment) {
        const vocabulary = new Map();

        for (const item of experiment.vocabulary) {
            const expressions = [
                item.label,
                ...(item.aliases || [])
            ];

            for (const expression of expressions) {
                vocabulary.set(
                    normalizeInstruction(expression),
                    item.action
                );
            }
        }

        return vocabulary;
    }

    function execute(source, experiment) {
        const vocabulary = createVocabulary(experiment);

        const state = {
            location: "home",
            found: false,
            purchased: false
        };

        const logs = [];

        function addLog(line, type, message) {
            logs.push({ line, type, message });
        }

        function fail(line, type, message) {
            addLog(line, type, message);

            return {
                success: false,
                logs,
                state
            };
        }

        const lines = source.split(/\r?\n/);

        for (let index = 0; index < lines.length; index++) {
            const line = index + 1;
            const instruction = normalizeInstruction(lines[index]);

            if (!instruction) {
                continue;
            }

            const action = vocabulary.get(instruction);

            if (!action) {
                return fail(
                    line,
                    "instruction-error",
                    "Não compreendi esta instrução. Consulte as instruções reconhecidas."
                );
            }

            switch (action) {
                case "go":
                    state.location = "market";
                    state.found = false;

                    addLog(
                        line,
                        "success",
                        "Cheguei ao mercado."
                    );

                    break;

                case "search":
                    if (state.location !== "market") {
                        return fail(
                            line,
                            "logic-error",
                            "Ainda não estou no mercado."
                        );
                    }

                    state.found = true;

                    addLog(
                        line,
                        "success",
                        "Encontrei o suco de laranja."
                    );

                    break;

                case "buy":
                    if (state.location !== "market") {
                        return fail(
                            line,
                            "logic-error",
                            "Não estou no mercado."
                        );
                    }

                    if (!state.found) {
                        return fail(
                            line,
                            "logic-error",
                            "Ainda não encontrei o produto que preciso comprar."
                        );
                    }

                    state.purchased = true;

                    addLog(
                        line,
                        "success",
                        "Comprei o suco de laranja."
                    );

                    break;

                case "return":
                    if (state.location !== "market") {
                        return fail(
                            line,
                            "logic-error",
                            "Já estou em casa."
                        );
                    }

                    state.location = "home";
                    state.found = false;

                    addLog(
                        line,
                        "success",
                        state.purchased
                            ? "Voltei para casa com o suco."
                            : "Voltei para casa sem o suco."
                    );

                    break;

                default:
                    return fail(
                        line,
                        "instruction-error",
                        "Esta ação ainda não está disponível."
                    );
            }
        }

        const success =
            state.purchased &&
            state.location === "home";

        if (success) {
            addLog(null, "success", "Objetivo alcançado.");
        } else {
            addLog(
                null,
                "incomplete",
                "A tarefa ainda não foi concluída. Revise suas instruções."
            );
        }

        return {
            success,
            logs,
            state
        };
    }


    function executeConditional(source, experiment) {
        const vocabulary = createVocabulary(experiment);
        const instructions = [];
        const logs = [];

        const lines = source.split(/\r?\n/);

        let pending = null;

        function invalid(line, message) {
            return {
                success: false,
                logs: [{
                    line,
                    type: "instruction-error",
                    message
                }],
                scenarios: []
            };
        }

        for (let index = 0; index < lines.length; index++) {
            const line = index + 1;
            const text = normalizeInstruction(lines[index]);

            if (!text) continue;

            let condition = null;
            let expression = text;

            const match = text.match(
                /^(se nao encontrar|se encontrar)\s*,?\s*(.*)$/
            );

            if (match) {
                if (pending) {
                    return invalid(
                        line,
                        "A condição anterior ainda precisa de uma ação."
                    );
                }

                condition = match[1] === "se encontrar";
                expression = match[2].trim();

                if (!expression) {
                    pending = { condition, line };
                    continue;
                }
            }

            if (pending) {
                condition = pending.condition;
                pending = null;
            }

            const action = vocabulary.get(expression);

            if (
                !action ||
                action === "if_found" ||
                action === "if_not_found"
            ) {
                return invalid(
                    line,
                    "Não compreendi esta instrução."
                );
            }

            instructions.push({
                line,
                action,
                condition
            });
        }

        if (pending) {
            return invalid(
                pending.line,
                "Explique o que deve acontecer nessa condição."
            );
        }

        function runScenario(scenario) {
            const state = {
                location: "home",
                found: null,
                product: null,
                purchased: null,
                visitedOther: false,
                finished: false
            };

            const entries = [];

            function log(line, type, message) {
                entries.push({ line, type, message });
            }

            function fail(line, message) {
                log(line, "logic-error", message);

                return {
                    id: scenario.id,
                    title: scenario.title,
                    success: false,
                    logs: entries
                };
            }

            for (const instruction of instructions) {
                const { line, action, condition } = instruction;

                if (state.finished) break;

                if (condition !== null) {
                    if (state.found === null) {
                        return fail(
                            line,
                            "Ainda não procurei nenhum produto."
                        );
                    }

                    if (state.found !== condition) {
                        continue;
                    }
                }

                switch (action) {
                    case "go":
                        if (state.location !== "home") {
                            return fail(
                                line,
                                "Já estou em um mercado."
                            );
                        }

                        state.location = "market";

                        log(line, "success", "Cheguei ao mercado.");
                        break;

                    case "go_other":
                        if (state.location !== "market") {
                            return fail(
                                line,
                                "Ainda não estou no primeiro mercado."
                            );
                        }

                        if (state.purchased) {
                            return fail(
                                line,
                                "Já comprei um produto."
                            );
                        }

                        state.location = "other_market";
                        state.visitedOther = true;
                        state.found = null;
                        state.product = null;

                        log(
                            line,
                            "success",
                            "Cheguei ao outro mercado."
                        );

                        break;

                    case "search_juice":
                    case "search_fruit": {
                        if (state.location === "home") {
                            return fail(
                                line,
                                "Ainda não estou no mercado."
                            );
                        }

                        if (state.purchased) {
                            return fail(
                                line,
                                "Já comprei um produto."
                            );
                        }

                        const product =
                            action === "search_juice"
                                ? "juice"
                                : "fruit";

                        const name =
                            product === "juice"
                                ? "suco de laranja Prats"
                                : "laranjas naturais";

                        state.product = product;
                        state.found =
                            scenario[state.location][product];

                        log(
                            line,
                            state.found ? "success" : "notice",
                            state.found
                                ? "Encontrei: " + name + "."
                                : "Não encontrei: " + name + "."
                        );

                        break;
                    }

                    case "buy_juice":
                    case "buy_fruit": {
                        const product =
                            action === "buy_juice"
                                ? "juice"
                                : "fruit";

                        if (
                            state.location === "home" ||
                            !state.found ||
                            state.product !== product
                        ) {
                            return fail(
                                line,
                                "Não encontrei o produto que preciso comprar."
                            );
                        }

                        if (state.purchased) {
                            return fail(
                                line,
                                "Já comprei um produto."
                            );
                        }

                        state.purchased = product;

                        log(
                            line,
                            "success",
                            product === "juice"
                                ? "Comprei o suco."
                                : "Comprei as laranjas."
                        );

                        break;
                    }

                    case "return":
                    case "return_empty":
                        if (state.location === "home") {
                            return fail(
                                line,
                                "Ainda não saí de casa."
                            );
                        }

                        if (
                            action === "return_empty" &&
                            state.purchased
                        ) {
                            return fail(
                                line,
                                "Já comprei um produto."
                            );
                        }

                        state.location = "home";
                        state.finished = true;

                        log(
                            line,
                            "success",
                            state.purchased
                                ? "Voltei para casa com a compra."
                                : "Voltei para casa sem comprar."
                        );

                        break;

                    default:
                        return fail(
                            line,
                            "Esta ação não está disponível."
                        );
                }
            }

            const purchased = state.purchased || "nothing";

            const requiresOther =
                scenario.id === "other-market" ||
                scenario.id === "nothing-available";

            const success =
                state.finished &&
                purchased === scenario.expected &&
                (!requiresOther || state.visitedOther);

            log(
                null,
                success ? "success" : "incomplete",
                success
                    ? "Objetivo alcançado."
                    : "Esta situação ainda precisa ser resolvida."
            );

            return {
                id: scenario.id,
                title: scenario.title,
                success,
                logs: entries
            };
        }

        const scenarios = experiment.scenarios.map(runScenario);

        for (const scenario of scenarios) {
            logs.push({
                line: null,
                type: "scenario",
                message: scenario.title
            });

            logs.push(...scenario.logs);
        }

        const passed = scenarios.filter(
            scenario => scenario.success
        ).length;

        const success = passed === scenarios.length;

        logs.push({
            line: null,
            type: success ? "success" : "incomplete",
            message:
                passed + " de " + scenarios.length +
                " situações resolvidas."
        });

        return {
            success,
            logs,
            scenarios
        };
    }


    function executeDependencies(source, experiment) {
        const vocabulary = createVocabulary(experiment);

        const actions = new Map(
            experiment.vocabulary.map(item => [
                item.action,
                item
            ])
        );

        const completed = new Set();
        const logs = [];

        function log(line, type, message) {
            logs.push({ line, type, message });
        }

        function result(success) {
            return {
                success,
                logs,
                state: {
                    completed: [...completed]
                }
            };
        }

        function fail(line, type, message) {
            log(line, type, message);
            return result(false);
        }

        const lines = source.split(/\r?\n/);

        for (let index = 0; index < lines.length; index++) {
            const line = index + 1;

            const instruction = normalizeInstruction(
                lines[index]
            );

            if (!instruction) continue;

            if (completed.has(experiment.goal)) {
                return fail(
                    line,
                    "logic-error",
                    "A tarefa já foi finalizada."
                );
            }

            const action = vocabulary.get(instruction);
            const definition = actions.get(action);

            if (!definition) {
                return fail(
                    line,
                    "instruction-error",
                    "Não compreendi esta instrução."
                );
            }

            if (completed.has(action)) {
                return fail(
                    line,
                    "logic-error",
                    "Esta ação já foi realizada."
                );
            }

            const missing = (definition.requires || [])
                .filter(required => !completed.has(required));

            if (missing.length > 0) {
                return fail(
                    line,
                    "logic-error",
                    "Ainda não consigo realizar esta ação. " +
                    "Verifique quais etapas precisam acontecer antes."
                );
            }

            completed.add(action);

            log(
                line,
                "success",
                definition.message
            );
        }

        const success = completed.has(experiment.goal);

        log(
            null,
            success ? "success" : "incomplete",
            success
                ? "Objetivo alcançado! O suco está pronto."
                : "A tarefa ainda não foi concluída."
        );

        return result(success);
    }

    function executeExperiment(source, experiment) {

        if (experiment.mode === "dependencies") {
            return executeDependencies(source, experiment);
        }

        if (experiment.mode === "conditional") {
            return executeConditional(source, experiment);
        }

        return execute(source, experiment);
    }

    const simulator = Object.freeze({
        execute: executeExperiment,
        normalizeInstruction
    });

    if (typeof module !== "undefined" && module.exports) {
        module.exports = simulator;
    } else {
        window.HurtipLogicSimulator = simulator;
    }
})();
