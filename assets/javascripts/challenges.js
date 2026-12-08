(function () {
    "use strict";

    const STORAGE_KEY = "hurtip.learning.challenges.v1";
    const STORAGE_VERSION = 1;

    const SELECTOR = "[data-hurtip-challenge]";

    let catalog = new Map();
    let solved = new Map();

    let storageAvailable = true;
    let catalogPromise = null;
    let initializationId = 0;

    const rendered = new WeakSet();


    /* Storage */

    function readStorage() {
        const result = new Map();

        try {
            const raw = localStorage.getItem(STORAGE_KEY);

            if (!raw) {
                storageAvailable = true;
                return result;
            }

            const data = JSON.parse(raw);

            if (
                data.version !== STORAGE_VERSION ||
                !data.solved ||
                typeof data.solved !== "object"
            ) {
                return result;
            }

            for (const [id, record] of Object.entries(data.solved)) {
                if (
                    record &&
                    record.solved === true &&
                    typeof record.solvedAt === "string" &&
                    Number.isFinite(Date.parse(record.solvedAt))
                ) {
                    result.set(id, {
                        solved: true,
                        solvedAt: record.solvedAt
                    });
                }
            }

            storageAvailable = true;

            return result;

        } catch (error) {
            storageAvailable = false;

            return new Map(solved);
        }
    }


    function loadProgress() {
        solved = readStorage();
    }


    function saveProgress() {
        try {
            const existing = readStorage();

            for (const [id, record] of existing) {
                if (!solved.has(id)) {
                    solved.set(id, record);
                }
            }

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    version: STORAGE_VERSION,
                    solved: Object.fromEntries(solved)
                })
            );

            storageAvailable = true;

        } catch (error) {
            storageAvailable = false;
        }
    }


    /* Challenge catalog */

    function validateChallenge(challenge) {
        if (!challenge || typeof challenge !== "object") {
            return false;
        }

        const requiredFields = [
            "id",
            "module",
            "chapter",
            "question",
            "hint",
            "explanation",
            "objective"
        ];

        const validFields = requiredFields.every(
            field =>
                typeof challenge[field] === "string" &&
                challenge[field].trim().length > 0
        );

        return (
            validFields &&
            Array.isArray(challenge.options) &&
            challenge.options.length >= 2 &&
            challenge.options.every(
                option =>
                    typeof option === "string" &&
                    option.trim().length > 0
            ) &&
            Number.isInteger(challenge.correctAnswer) &&
            challenge.correctAnswer >= 0 &&
            challenge.correctAnswer < challenge.options.length
        );
    }


    function getCatalogUrl() {
        const scripts = Array.from(document.scripts);

        const script = scripts.find(element => {
            if (!element.src) {
                return false;
            }

            const url = new URL(
                element.src,
                document.baseURI
            );

            return url.pathname.endsWith(
                "/assets/javascripts/challenges.js"
            );
        });

        if (!script) {
            throw new Error(
                "Unable to locate challenges.js."
            );
        }

        return new URL(
            "../data/challenges.json",
            script.src
        );
    }


    async function loadCatalog() {
        if (catalogPromise) {
            return catalogPromise;
        }

        catalogPromise = (async function () {
            const response = await fetch(
                getCatalogUrl(),
                {
                    credentials: "same-origin"
                }
            );

            if (!response.ok) {
                throw new Error(
                    "Unable to load challenge catalog."
                );
            }

            const data = await response.json();

            if (
                data.version !== 1 ||
                !Array.isArray(data.challenges)
            ) {
                throw new Error(
                    "Invalid challenge catalog."
                );
            }

            const nextCatalog = new Map();

            for (const challenge of data.challenges) {
                if (!validateChallenge(challenge)) {
                    throw new Error(
                        "Invalid challenge definition."
                    );
                }

                if (nextCatalog.has(challenge.id)) {
                    throw new Error(
                        `Duplicate challenge: ${challenge.id}`
                    );
                }

                nextCatalog.set(
                    challenge.id,
                    challenge
                );
            }

            catalog = nextCatalog;

            return catalog;

        })();

        try {
            return await catalogPromise;

        } catch (error) {
            catalogPromise = null;

            throw error;
        }
    }


    /* DOM helpers */

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (typeof text === "string") {
            element.textContent = text;
        }

        return element;
    }


    function createIcon() {
        const namespace = "http://www.w3.org/2000/svg";

        const svg = document.createElementNS(
            namespace,
            "svg"
        );

        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.8");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");

        const paths = [
            "M9 18h6",
            "M10 22h4",
            "M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.3h6c0-1 .3-1.8 1-2.3A7 7 0 0 0 12 2Z"
        ];

        for (const value of paths) {
            const path = document.createElementNS(
                namespace,
                "path"
            );

            path.setAttribute("d", value);

            svg.appendChild(path);
        }

        return svg;
    }


    /* Challenge progress */

    function getSolvedIds() {
        return Array.from(solved.keys()).filter(
            id => catalog.has(id)
        );
    }


    function getProgress() {
        const solvedIds = getSolvedIds();

        const modules = {};

        for (const challenge of catalog.values()) {
            if (!modules[challenge.module]) {
                modules[challenge.module] = {
                    total: 0,
                    solved: 0
                };
            }

            modules[challenge.module].total++;

            if (solved.has(challenge.id)) {
                modules[challenge.module].solved++;
            }
        }

        return {
            solved: solvedIds,
            total: catalog.size,
            count: solvedIds.length,
            modules: modules
        };
    }


    function emitProgress(reason) {
        document.dispatchEvent(
            new CustomEvent(
                "hurtip:challenges-updated",
                {
                    detail: {
                        ...getProgress(),
                        reason: reason
                    }
                }
            )
        );
    }


    function solveChallenge(challenge) {
        if (solved.has(challenge.id)) {
            return false;
        }

        solved.set(
            challenge.id,
            {
                solved: true,
                solvedAt: new Date().toISOString()
            }
        );

        saveProgress();

        document.dispatchEvent(
            new CustomEvent(
                "hurtip:challenge-solved",
                {
                    detail: {
                        id: challenge.id,
                        module: challenge.module,
                        chapter: challenge.chapter,
                        solvedAt: solved.get(
                            challenge.id
                        ).solvedAt
                    }
                }
            )
        );

        emitProgress("challenge-solved");

        return true;
    }


    /* Feedback */

    function showHint(feedback, challenge) {
        feedback.replaceChildren();

        feedback.className =
            "hurtip-challenge-feedback is-incorrect";

        feedback.hidden = false;

        const title = createElement(
            "strong",
            "hurtip-challenge-feedback-title",
            "Vamos pensar novamente?"
        );

        const hint = createElement(
            "p",
            "hurtip-challenge-hint",
            challenge.hint
        );

        feedback.append(title, hint);
    }


    function showExplanation(feedback, challenge) {
        feedback.replaceChildren();

        feedback.className =
            "hurtip-challenge-feedback is-correct";

        feedback.hidden = false;

        const title = createElement(
            "strong",
            "hurtip-challenge-feedback-title",
            "Muito bem! Desafio resolvido."
        );

        const heading = createElement(
            "h4",
            "hurtip-challenge-explanation-title",
            "Por que isso é importante?"
        );

        const explanation = createElement(
            "p",
            "hurtip-challenge-explanation",
            challenge.explanation
        );

        const objectiveTitle = createElement(
            "strong",
            "hurtip-challenge-objective-title",
            "Objetivo de aprendizado"
        );

        const objective = createElement(
            "p",
            "hurtip-challenge-objective",
            challenge.objective
        );

        feedback.append(
            title,
            heading,
            explanation,
            objectiveTitle,
            objective
        );
    }


    /* Challenge interface */

    let instanceCounter = 0;


    function renderChallenge(container) {
        const id = container.dataset.hurtipChallenge;

        const challenge = catalog.get(id);

        if (!challenge) {
            container.hidden = true;
            return;
        }

        container.hidden = false;

        container.replaceChildren();

        container.classList.add(
            "hurtip-challenge-card"
        );

        const instanceId = ++instanceCounter;

        const header = createElement(
            "div",
            "hurtip-challenge-header"
        );

        const icon = createElement(
            "span",
            "hurtip-challenge-icon"
        );

        icon.appendChild(createIcon());

        const title = createElement(
            "span",
            "hurtip-challenge-title",
            "Ponto de descoberta"
        );

        const status = createElement(
            "span",
            "hurtip-challenge-status"
        );

        header.append(icon, title, status);

        const form = createElement(
            "form",
            "hurtip-challenge-form"
        );

        const fieldset = createElement(
            "fieldset",
            "hurtip-challenge-fieldset"
        );

        const question = createElement(
            "legend",
            "hurtip-challenge-question",
            challenge.question
        );

        fieldset.appendChild(question);

        if (typeof challenge.code === "string") {
            const pre = createElement(
                "pre",
                "hurtip-challenge-code"
            );

            const code = createElement(
                "code",
                "",
                challenge.code
            );

            pre.appendChild(code);
            fieldset.appendChild(pre);
        }

        const options = createElement(
            "div",
            "hurtip-challenge-options"
        );

        const inputs = [];

        challenge.options.forEach(
            function (option, index) {
                const label = createElement(
                    "label",
                    "hurtip-challenge-option"
                );

                const input = document.createElement(
                    "input"
                );

                input.type = "radio";
                input.name = `challenge-${instanceId}`;
                input.value = String(index);

                const text = createElement(
                    "span",
                    "hurtip-challenge-option-text",
                    option
                );

                label.append(input, text);

                options.appendChild(label);

                inputs.push(input);
            }
        );

        fieldset.appendChild(options);

        const button = createElement(
            "button",
            "hurtip-challenge-button",
            "Verificar resposta"
        );

        button.type = "submit";
        button.disabled = true;

        const feedback = createElement(
            "div",
            "hurtip-challenge-feedback"
        );

        feedback.hidden = true;

        feedback.setAttribute(
            "aria-live",
            "polite"
        );

        const warning = createElement(
            "p",
            "hurtip-challenge-storage-warning",
            "Não foi possível salvar seu progresso neste navegador."
        );

        warning.hidden = storageAvailable;

        form.append(
            fieldset,
            button,
            feedback,
            warning
        );

        container.append(header, form);


        function displaySolved() {
            container.classList.add("is-solved");

            status.textContent = "Resolvido";

            for (const input of inputs) {
                const correct =
                    Number(input.value) ===
                    challenge.correctAnswer;

                input.checked = correct;
                input.disabled = true;

                input.parentElement.classList.toggle(
                    "is-correct",
                    correct
                );

                input.parentElement.classList.remove(
                    "is-incorrect"
                );
            }

            button.hidden = true;

            showExplanation(
                feedback,
                challenge
            );

            warning.hidden = storageAvailable;
        }


        if (solved.has(challenge.id)) {
            displaySolved();
        }


        form.addEventListener(
            "change",
            function () {
                if (solved.has(challenge.id)) {
                    return;
                }

                button.disabled = false;

                feedback.hidden = true;

                for (const input of inputs) {
                    input.parentElement.classList.remove(
                        "is-incorrect"
                    );
                }
            }
        );


        form.addEventListener(
            "submit",
            function (event) {
                event.preventDefault();

                if (solved.has(challenge.id)) {
                    displaySolved();
                    return;
                }

                const selected = inputs.find(
                    input => input.checked
                );

                if (!selected) {
                    return;
                }

                const answer = Number(selected.value);

                if (answer === challenge.correctAnswer) {
                    solveChallenge(challenge);

                    displaySolved();

                } else {
                    selected.parentElement.classList.add(
                        "is-incorrect"
                    );

                    showHint(
                        feedback,
                        challenge
                    );

                    button.textContent =
                        "Tentar novamente";

                    button.disabled = true;
                }
            }
        );

        rendered.add(container);
    }


    /* Interface synchronization */

    function updateInterface(force = false) {
        document.querySelectorAll(SELECTOR).forEach(
            function (container) {
                if (
                    force ||
                    !rendered.has(container)
                ) {
                    renderChallenge(container);
                }
            }
        );
    }


    /* Initialization */

    async function initialize() {
        const currentId = ++initializationId;

        try {
            await loadCatalog();

            if (currentId !== initializationId) {
                return;
            }

            loadProgress();

            updateInterface(true);

            emitProgress("initialize");

        } catch (error) {
            console.error(
                "[Hurtip Learning]",
                error
            );

            document.querySelectorAll(SELECTOR).forEach(
                container => {
                    container.hidden = true;
                }
            );
        }
    }


    /* Synchronization between tabs */

    window.addEventListener(
        "storage",
        function (event) {
            if (
                event.key !== STORAGE_KEY &&
                event.key !== null
            ) {
                return;
            }

            if (catalog.size === 0) {
                return;
            }

            loadProgress();

            updateInterface(true);

            emitProgress("storage");
        }
    );


    /* Public integration */

    window.HurtipChallenges = Object.freeze({
        getProgress: getProgress,

        isSolved: function (id) {
            return catalog.has(id) && solved.has(id);
        },

        getSolvedIds: getSolvedIds
    });


    /* Navigation lifecycle */

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );

    } else {
        initialize();
    }

    window.addEventListener(
        "pageshow",
        initialize
    );

    if (typeof document$ !== "undefined") {
        document$.subscribe(initialize);
    }

})();
