(() => {
    "use strict";

    const STORAGE_KEY = "hurtip.learning.progress.v1";

    const LOGIC_CHAPTERS = [
        "01-problem-solving",
        "02-algorithms",
        "03-input-process-output",
        "04-decisions",
        "05-logical-operators",
        "06-repetition",
        "07-decomposition",
        "08-logical-errors",
        "09-challenges",
        "10-from-logic-to-code"
    ];

    const INTRODUCTION_CHAPTERS = [
        "00-before-starting",
        "01-getting-started",
        "02-first-program",
        "03-learning-with-ai",
        "04-debugging",
        "05-first-library",
        "06-publishing",
        "07-contributing"
    ];

    // Complete learning journey.
    // Logic comes before practical programming.
    const CHAPTERS = [
        ...LOGIC_CHAPTERS,
        ...INTRODUCTION_CHAPTERS
    ];

    let completed = new Set();
    let storageAvailable = true;

    function loadProgress() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            completed = new Set(
                Array.isArray(saved)
                    ? saved.filter(id => CHAPTERS.includes(id))
                    : []
            );

            storageAvailable = true;
        } catch {
            storageAvailable = false;
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify([...completed])
            );

            storageAvailable = true;
        } catch {
            storageAvailable = false;
        }
    }

    function getProgress() {
        return Math.round(
            completed.size / CHAPTERS.length * 100
        );
    }

    function toggleChapter(chapter) {
        if (!CHAPTERS.includes(chapter)) {
            return;
        }

        if (completed.has(chapter)) {
            completed.delete(chapter);
        } else {
            completed.add(chapter);
        }

        saveProgress();
        updateInterface();
    }

    function resetProgress() {
        if (!window.confirm(
            "Deseja reiniciar o progresso de toda a sua jornada de aprendizado?"
        )) {
            return;
        }

        completed.clear();

        saveProgress();
        updateInterface();
    }

    function normalizePath(pathname) {
        return pathname
            .replace(/\\/g, "/")
            .replace(/\/index\.html$/, "")
            .replace(/\/$/, "")
            .replace(/\.html$/, "");
    }

    function identifyChapter(pathname) {
        const normalized = normalizePath(pathname);

        const logic = LOGIC_CHAPTERS.find(id =>
            normalized.endsWith(`/beginners/logic/${id}`)
        );

        if (logic) {
            return {
                id: logic,
                track: "logic"
            };
        }

        const introduction = INTRODUCTION_CHAPTERS.find(id =>
            normalized.endsWith(`/beginners/${id}`)
        );

        if (introduction) {
            return {
                id: introduction,
                track: "introduction"
            };
        }

        return null;
    }

    function updateNavigation() {
        const currentPath = normalizePath(
            window.location.pathname
        );

        document.querySelectorAll(
            ".md-nav--primary .md-nav__item > a.md-nav__link[href]"
        ).forEach(link => {
            let chapter;
            let pathname;

            try {
                const url = new URL(
                    link.href,
                    window.location.href
                );

                if (url.origin !== window.location.origin) {
                    return;
                }

                if (url.hash) {
                    return;
                }

                pathname = normalizePath(url.pathname);
                chapter = identifyChapter(pathname);
            } catch {
                return;
            }

            if (!chapter) {
                return;
            }

            const item = link.closest(".md-nav__item");

            if (!item) {
                return;
            }

            const isCompleted = completed.has(chapter.id);
            const isCurrent = pathname === currentPath;

            // Timeline identification.
            link.classList.add(
                "hurtip-timeline-link"
            );

            item.classList.add(
                "hurtip-timeline-item"
            );

            // Learning stage identification.
            link.dataset.hurtipTrack = chapter.track;
            item.dataset.hurtipTrack = chapter.track;

            link.dataset.hurtipChapterId = chapter.id;
            item.dataset.hurtipChapterId = chapter.id;

            // Completion state.
            link.classList.toggle(
                "hurtip-nav-completed",
                isCompleted
            );

            item.classList.toggle(
                "hurtip-timeline-completed",
                isCompleted
            );

            // Current chapter state.
            link.classList.toggle(
                "hurtip-timeline-current",
                isCurrent
            );

            item.classList.toggle(
                "hurtip-timeline-current",
                isCurrent
            );

            if (isCurrent) {
                link.setAttribute(
                    "aria-current",
                    "page"
                );
            } else if (
                link.getAttribute("aria-current") === "page"
            ) {
                link.removeAttribute("aria-current");
            }

            if (isCompleted) {
                link.dataset.hurtipCompleted = "true";
                item.dataset.hurtipCompleted = "true";
            } else {
                delete link.dataset.hurtipCompleted;
                delete item.dataset.hurtipCompleted;
            }
        });
    }

    function updateInterface() {
        updateNavigation();

        const percentage = getProgress();

        document.querySelectorAll(
            "[data-hurtip-progress]"
        ).forEach(element => {
            element.textContent = `${percentage}%`;
        });

        document.querySelectorAll(
            "[data-hurtip-progress-count]"
        ).forEach(element => {
            element.textContent =
                `${completed.size} de ${CHAPTERS.length} etapas concluídas`;
        });

        document.querySelectorAll(
            "[data-hurtip-progress-bar]"
        ).forEach(element => {
            element.value = percentage;
        });

        document.querySelectorAll(
            "[data-hurtip-chapter]"
        ).forEach(button => {
            const chapter = button.dataset.hurtipChapter;

            if (!CHAPTERS.includes(chapter)) {
                return;
            }

            const isCompleted = completed.has(chapter);

            button.classList.toggle(
                "hurtip-completed",
                isCompleted
            );

            button.setAttribute(
                "aria-pressed",
                String(isCompleted)
            );

            button.textContent = isCompleted
                ? "✓ Concluído — desmarcar"
                : "Marcar como concluído";
        });

        document.querySelectorAll(
            "[data-hurtip-progress-warning]"
        ).forEach(element => {
            element.hidden = storageAvailable;
        });

        // Notify other learning modules about progress changes.
        document.dispatchEvent(
            new CustomEvent("hurtip:progress-updated", {
                detail: {
                    completed: [...completed],
                    total: CHAPTERS.length,
                    percentage: percentage
                }
            })
        );
    }

    document.addEventListener("click", event => {
        if (!(event.target instanceof Element)) {
            return;
        }

        const chapterButton = event.target.closest(
            "[data-hurtip-chapter]"
        );

        if (chapterButton) {
            toggleChapter(
                chapterButton.dataset.hurtipChapter
            );

            return;
        }

        const resetButton = event.target.closest(
            "[data-hurtip-progress-reset]"
        );

        if (resetButton) {
            resetProgress();
        }
    });

    window.addEventListener("storage", event => {
        if (
            event.key === STORAGE_KEY ||
            event.key === null
        ) {
            loadProgress();
            updateInterface();
        }
    });

    function initialize() {
        loadProgress();
        updateInterface();
    }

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