(() => {
    "use strict";

    const SCRIPT_URL = document.currentScript?.src;

    const CATALOG_URL = SCRIPT_URL
        ? new URL("../data/next-steps.json", SCRIPT_URL)
        : null;

    const STORAGE_KEY = "hurtip.learning.progress.v1";

    const SELECTOR = "[data-hurtip-next-steps]";

    const COMPLETION_KEY =
        "hurtip.learning.completion-seen.v1";

    let completionSeen = false;
    let receivedProgress = false;

    function hasSeenCompletion() {
        try {
            return completionSeen ||
                localStorage.getItem(COMPLETION_KEY) === "true";
        } catch {
            return completionSeen;
        }
    }

    function markCompletionSeen() {
        completionSeen = true;

        try {
            localStorage.setItem(COMPLETION_KEY, "true");
        } catch {
            // Preserve the state in memory.
        }
    }

    function closeDialogs(section) {
        section.querySelectorAll("dialog[open]")
            .forEach(dialog => dialog.close());
    }

    function openDialog(section, selector) {
        if (!hasCompletedLearning(section)) {
            return false;
        }

        const dialog = section.querySelector(selector);

        if (!dialog || typeof dialog.showModal !== "function") {
            return false;
        }

        if (!dialog.open) {
            closeDialogs(section);
            dialog.showModal();
            dialog.scrollTop = 0;
        }

        return true;
    }

    function openCompletion(section) {
        if (openDialog(section, "[data-next-completion]")) {
            markCompletionSeen();
        }
    }

    function openDiscovery(section) {
        if (openDialog(section, "[data-next-discovery]")) {
            initializeAreas(section);
        }
    }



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

        const icon = document.createElement("img");

        icon.className = "hurtip-next-area-icon";
        icon.alt = "";
        icon.width = 42;
        icon.height = 42;
        icon.setAttribute("aria-hidden", "true");

        if (SCRIPT_URL && /^[a-z0-9-]+$/.test(area.id)) {
            icon.src = new URL(
                "../images/explore/" + area.id + ".svg",
                SCRIPT_URL
            ).href;
        }

        const name = document.createElement("span");

        name.className = "hurtip-next-area-name";
        name.textContent = area.name;

        button.append(icon, name);

        return button;
    }

    function openArea(section, area) {
        if (!SCRIPT_URL || !hasCompletedLearning(section)) {
            return;
        }

        if (!/^[a-z0-9-]+$/.test(area.id)) {
            return;
        }

        const destination = new URL(
            "../../explore/" + area.id + "/",
            SCRIPT_URL
        );

        closeDialogs(section);
        window.location.assign(destination.href);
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
                    openArea(section, area);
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
        let automaticOpened = false;

        document.querySelectorAll(SELECTOR)
            .forEach(section => {
                const visible =
                    hasCompletedLearning(section);

                if (!visible) {
                    closeDialogs(section);
                    section.hidden = true;
                    return;
                }

                section.hidden = false;

                if (!automaticOpened && !hasSeenCompletion()) {
                    openCompletion(section);
                    automaticOpened = hasSeenCompletion();
                }
            });
    }

    function initialize() {
        if (!receivedProgress) {
            loadProgress();
        }

        updateInterface();
    }

    document.addEventListener("click", event => {
        if (!(event.target instanceof Element)) {
            return;
        }

        const control = event.target.closest(
            "[data-next-open], " +
            "[data-next-close], " +
            "[data-next-recognize], " +
            "[data-next-discover], " +
            "[data-next-back]"
        );

        if (!control) {
            return;
        }

        const section = control.closest(SELECTOR);

        if (!section) {
            return;
        }

        if (control.hasAttribute("data-next-close")) {
            closeDialogs(section);
            return;
        }

        if (!hasCompletedLearning(section)) {
            return;
        }

        if (
            control.hasAttribute("data-next-open")
        ) {
            openCompletion(section);
            return;
        }

        if (control.hasAttribute("data-next-back")) {
            openDialog(section, "[data-next-recognition]");
            return;
        }

        if (control.hasAttribute("data-next-recognize")) {
            openDialog(section, "[data-next-recognition]");
            return;
        }

        if (control.hasAttribute("data-next-discover")) {
            openDiscovery(section);
        }
    });

    document.addEventListener(
        "hurtip:progress-updated",
        event => {
            if (!Array.isArray(event.detail?.completed)) {
                return;
            }

            receivedProgress = true;
            completed = new Set(event.detail.completed);

            updateInterface();
        }
    );

    window.addEventListener("storage", event => {
        if (
            event.key === STORAGE_KEY ||
            event.key === null
        ) {
            if (!receivedProgress) {
                loadProgress();
            }

            updateInterface();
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
