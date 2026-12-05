(() => {
    "use strict";

    const STORAGE_KEY = "hurtip.learning.progress.v1";

    const CHAPTERS = [
        "00-before-starting",
        "01-getting-started",
        "02-first-program",
        "03-learning-with-ai",
        "04-debugging",
        "05-first-library",
        "06-publishing",
        "07-contributing"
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
        } catch {
            completed = new Set();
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
            "Deseja reiniciar seu progresso de aprendizado?"
        )) {
            return;
        }

        completed.clear();

        saveProgress();
        updateInterface();
    }


    function updateNavigation() {
        document.querySelectorAll(
            ".md-nav a[href]"
        ).forEach(link => {
            let chapter;

            try {
                const url = new URL(
                    link.href,
                    window.location.href
                );

                if (url.origin !== window.location.origin) {
                    return;
                }

                const pathname = url.pathname
                    .replace(/\\/g, "/")
                    .replace(/\/index\.html$/, "")
                    .replace(/\/$/, "")
                    .replace(/\.html$/, "");

                chapter = CHAPTERS.find(id =>
                    pathname.endsWith(`/beginners/${id}`)
                );
            } catch {
                return;
            }

            if (!chapter) {
                return;
            }

            const isCompleted = completed.has(chapter);

            link.classList.toggle(
                "hurtip-nav-completed",
                isCompleted
            );

            if (isCompleted) {
                link.dataset.hurtipCompleted = "true";
            } else {
                delete link.dataset.hurtipCompleted;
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
    }

    document.addEventListener("click", event => {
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

    window.addEventListener("pageshow", initialize);

    if (typeof document$ !== "undefined") {
        document$.subscribe(initialize);
    }
})();
