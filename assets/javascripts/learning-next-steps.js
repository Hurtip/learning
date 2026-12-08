(() => {
    "use strict";

    const SCRIPT_URL = document.currentScript?.src;

    const CATALOG_URL = SCRIPT_URL
        ? new URL("../data/next-steps.json", SCRIPT_URL)
        : null;

    const STORAGE_KEY = "hurtip.learning.progress.v1";

    const SELECTOR = "[data-hurtip-next-steps]";

    const ICONS = Object.freeze({
        cpu: "⚙",
        gamepad: "♟",
        shield: "⛨",
        workflow: "↗",
        flask: "∑",
        music: "♫",
        terminal: ">_",
        lightbulb: "✧"
    });

    let catalogPromise = null;
    let completed = new Set();

    const initialized = new WeakSet();

    function loadProgress() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            completed = new Set(
                Array.isArray(saved) ? saved : []
            );
        } catch {
            // Preserve the current in-memory progress.
        }
    }

    function hasCompletedLearning(section) {
        const required = (
            section.dataset.requiredChapters || ""
        ).split(",").filter(Boolean);

        return required.length > 0 &&
            required.every(id => completed.has(id));
    }

    function loadCatalog() {
        if (!catalogPromise) {
            catalogPromise = (async () => {
                if (!CATALOG_URL) {
                    throw new Error("Catalog URL unavailable");
                }

                const response = await fetch(CATALOG_URL);

                if (!response.ok) {
                    throw new Error("Unable to load catalog");
                }

                const catalog = await response.json();

                if (
                    catalog.version !== 1 ||
                    !Array.isArray(catalog.areas) ||
                    catalog.areas.length === 0
                ) {
                    throw new Error("Invalid next steps catalog");
                }

                const ids = new Set();

                for (const area of catalog.areas) {
                    if (
                        typeof area.id !== "string" ||
                        ids.has(area.id) ||
                        typeof area.name !== "string" ||
                        typeof area.description !== "string" ||
                        !Array.isArray(area.ideas) ||
                        !area.ideas.every(
                            idea => typeof idea === "string"
                        )
                    ) {
                        throw new Error("Invalid interest area");
                    }

                    ids.add(area.id);
                }

                return catalog;
            })().catch(error => {
                catalogPromise = null;
                throw error;
            });
        }

        return catalogPromise;
    }

    function createAreaButton(area) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "hurtip-next-area";
        button.dataset.area = area.id;
        button.setAttribute("aria-pressed", "false");

        const icon = document.createElement("span");

        icon.className = "hurtip-next-area-icon";
        icon.setAttribute("aria-hidden", "true");

        icon.textContent = Object.hasOwn(ICONS, area.icon)
            ? ICONS[area.icon]
            : "✧";

        const name = document.createElement("span");

        name.className = "hurtip-next-area-name";
        name.textContent = area.name;

        button.append(icon, name);

        return button;
    }

    function showIdeas(section, area) {
        const panel = section.querySelector(
            "[data-next-ideas]"
        );

        if (!panel) {
            return;
        }

        const title = document.createElement("h3");

        title.textContent = area.name;

        const description = document.createElement("p");

        description.textContent = area.description;

        const list = document.createElement("ul");

        for (const idea of area.ideas) {
            const item = document.createElement("li");

            item.textContent = idea;

            list.appendChild(item);
        }

        const note = document.createElement("p");

        note.className = "hurtip-next-note";

        note.textContent =
            "Algumas ideias podem exigir recursos que ainda " +
            "não estão disponíveis na Hurtip.";

        panel.replaceChildren(
            title,
            description,
            list,
            note
        );

        panel.hidden = false;

        section.querySelectorAll(
            "[data-area]"
        ).forEach(button => {
            const selected =
                button.dataset.area === area.id;

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );
        });
    }

    async function initializeAreas(section) {
        if (initialized.has(section)) {
            return;
        }

        const grid = section.querySelector(
            "[data-next-areas]"
        );

        if (!grid) {
            return;
        }

        initialized.add(section);

        grid.setAttribute("aria-busy", "true");

        try {
            const catalog = await loadCatalog();

            const fragment =
                document.createDocumentFragment();

            for (const area of catalog.areas) {
                const button = createAreaButton(area);

                button.addEventListener("click", () => {
                    showIdeas(section, area);
                });

                fragment.appendChild(button);
            }

            grid.replaceChildren(fragment);
        } catch {
            initialized.delete(section);

            const message = document.createElement("p");

            message.textContent =
                "Não foi possível carregar as sugestões.";

            const retry = document.createElement("button");

            retry.type = "button";
            retry.className = "hurtip-next-area";
            retry.textContent = "Tentar novamente";

            retry.addEventListener("click", () => {
                initializeAreas(section);
            });

            grid.replaceChildren(message, retry);
        } finally {
            grid.removeAttribute("aria-busy");
        }
    }

    function updateInterface() {
        document.querySelectorAll(
            SELECTOR
        ).forEach(section => {
            const visible = hasCompletedLearning(section);

            section.hidden = !visible;

            if (visible) {
                initializeAreas(section);
            }
        });
    }

    function initialize() {
        loadProgress();
        updateInterface();
    }

    document.addEventListener(
        "hurtip:progress-updated",
        event => {
            if (!Array.isArray(event.detail?.completed)) {
                return;
            }

            completed = new Set(event.detail.completed);

            updateInterface();
        }
    );

    window.addEventListener("storage", event => {
        if (
            event.key === STORAGE_KEY ||
            event.key === null
        ) {
            initialize();
        }
    });

    window.addEventListener("pageshow", initialize);

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );
    } else {
        initialize();
    }

    if (typeof document$ !== "undefined") {
        document$.subscribe(initialize);
    }
})();
