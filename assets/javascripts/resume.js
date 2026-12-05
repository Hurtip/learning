(() => {
    "use strict";

    const STORAGE_KEY = "hurtip.learning.resume.v1";

    const CHAPTER_PATTERN =
        /\/beginners\/(\d{2}-[^/]+)\/?$/;

    let activePage = null;
    let saveTimer = null;
    let restoring = false;

    function normalizePath(path) {
        return path
            .replace(/\/index\.html$/, "/")
            .replace(/\.html$/, "");
    }

    function getChapter(path) {
        const match = normalizePath(path)
            .match(CHAPTER_PATTERN);

        return match ? match[1] : null;
    }

    function loadPosition() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "null"
            );

            if (!saved || typeof saved.path !== "string") {
                return null;
            }

            const url = new URL(
                saved.path,
                window.location.origin
            );

            if (
                url.origin !== window.location.origin ||
                !getChapter(url.pathname)
            ) {
                return null;
            }

            return saved;
        } catch {
            return null;
        }
    }

    function getReadingPercentage() {
        const height =
            document.documentElement.scrollHeight -
            window.innerHeight;

        if (height <= 0) {
            return 0;
        }

        return Math.max(
            0,
            Math.min(
                100,
                Math.round(window.scrollY / height * 100)
            )
        );
    }

    function getCurrentSection() {
        const headings = document.querySelectorAll(
            ".md-content h2[id], " +
            ".md-content h3[id], " +
            ".md-content h4[id]"
        );

        let current = null;

        headings.forEach(heading => {
            if (heading.getBoundingClientRect().top <= 120) {
                current = heading;
            }
        });

        return current;
    }

    function savePosition() {
        if (!activePage || restoring) {
            return;
        }

        if (activePage !== window.location.pathname) {
            return;
        }

        const chapter = getChapter(activePage);

        if (!chapter) {
            return;
        }

        const heading = document.querySelector(
            ".md-content h1"
        );

        const section = getCurrentSection();

        const position = {
            chapter: chapter,
            path: activePage,
            title: heading
                ? heading.textContent.trim()
                : document.title,

            scrollY: window.scrollY,
            percentage: getReadingPercentage(),

            section: section ? section.id : null,

            sectionOffset: section
                ? -section.getBoundingClientRect().top
                : null,

            updatedAt: new Date().toISOString()
        };

        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(position)
            );
        } catch {
            // Reading remains available without storage.
        }
    }

    function scheduleSave() {
        if (!activePage || restoring) {
            return;
        }

        clearTimeout(saveTimer);

        saveTimer = setTimeout(savePosition, 150);
    }

    function restorePosition(saved) {
        if (!saved) {
            return;
        }

        restoring = true;

        const restore = () => {
            let target = Number(saved.scrollY) || 0;

            if (saved.section) {
                const section = document.getElementById(
                    saved.section
                );

                if (section) {
                    target =
                        section.getBoundingClientRect().top +
                        window.scrollY +
                        (Number(saved.sectionOffset) || 0);
                }
            }

            window.scrollTo({
                top: Math.max(0, target),
                behavior: "instant"
            });
        };

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                restore();

                restoring = false;

                savePosition();
            });
        });
    }

    function updateResumeCard() {
        const saved = loadPosition();

        document.querySelectorAll(
            "[data-hurtip-resume-card]"
        ).forEach(card => {
            card.hidden = !saved;

            if (!saved) {
                return;
            }

            const title = card.querySelector(
                "[data-hurtip-resume-title]"
            );

            const percentage = card.querySelector(
                "[data-hurtip-resume-percentage]"
            );

            const progress = card.querySelector(
                "[data-hurtip-resume-progress]"
            );

            const link = card.querySelector(
                "[data-hurtip-resume-link]"
            );

            const value = Math.max(
                0,
                Math.min(100, Number(saved.percentage) || 0)
            );

            if (title) {
                title.textContent = saved.title;
            }

            if (percentage) {
                percentage.textContent = `${value}%`;
            }

            if (progress) {
                progress.value = value;
            }

            if (link) {
                const url = new URL(
                    saved.path,
                    window.location.origin
                );

                url.searchParams.set("resume", "1");

                link.href = url.href;
            }
        });
    }

    function initialize() {
        clearTimeout(saveTimer);

        const path = window.location.pathname;
        const chapter = getChapter(path);

        if (!chapter) {
            activePage = null;
            updateResumeCard();
            return;
        }

        if (activePage === path) {
            return;
        }

        const saved = loadPosition();

        const url = new URL(window.location.href);

        const shouldResume =
            url.searchParams.get("resume") === "1";

        activePage = path;

        const sameChapter = saved &&
            normalizePath(saved.path) === normalizePath(path);

        if (
            sameChapter &&
            (shouldResume || !url.hash)
        ) {
            restorePosition(saved);
        } else {
            savePosition();
        }

        if (shouldResume) {
            url.searchParams.delete("resume");

            history.replaceState(
                history.state,
                "",
                url.href
            );
        }
    }

    window.addEventListener(
        "scroll",
        scheduleSave,
        { passive: true }
    );

    window.addEventListener("pagehide", () => {
        clearTimeout(saveTimer);
        savePosition();
    });

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
            clearTimeout(saveTimer);
            savePosition();
        }
    });

    window.addEventListener("storage", event => {
        if (event.key === STORAGE_KEY) {
            updateResumeCard();
        }
    });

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
