(() => {
    "use strict";

    const STORAGE_KEY = "hurtip.learning.resume.v1";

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

    let activePage = null;
    let saveTimer = null;
    let restoring = false;

    function normalizePath(path) {
        return path
            .replace(/\\/g, "/")
            .replace(/\/index\.html$/, "")
            .replace(/\.html$/, "")
            .replace(/\/$/, "");
    }

    function getChapter(path) {
        const normalized = normalizePath(path);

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

            if (url.origin !== window.location.origin) {
                return null;
            }

            const chapter = getChapter(url.pathname);

            if (!chapter) {
                return null;
            }

            // Preserve compatibility with previously saved positions.
            return {
                ...saved,
                chapter: chapter.id,
                track: chapter.track
            };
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
            chapter: chapter.id,
            track: chapter.track,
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
        if (!saved || !activePage) {
            return;
        }

        const restoringPage = activePage;

        restoring = true;

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                // Prevent restoration after navigating to another page.
                if (
                    activePage !== restoringPage ||
                    window.location.pathname !== restoringPage
                ) {
                    restoring = false;
                    return;
                }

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

                const maxScroll = Math.max(
                    0,
                    document.documentElement.scrollHeight -
                    window.innerHeight
                );

                target = Math.max(
                    0,
                    Math.min(maxScroll, target)
                );

                window.scrollTo({
                    top: target,
                    behavior: "instant"
                });

                restoring = false;

                savePosition();
            });
        });
    }

    function getTrackName(track) {
        if (track === "logic") {
            return "Lógica de programação";
        }

        if (track === "introduction") {
            return "Introdução à programação";
        }

        return "";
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

            card.dataset.hurtipTrack = saved.track;

            const title = card.querySelector(
                "[data-hurtip-resume-title]"
            );

            const track = card.querySelector(
                "[data-hurtip-resume-track]"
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
                title.textContent =
                    saved.title || saved.chapter;
            }

            if (track) {
                track.textContent =
                    getTrackName(saved.track);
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
            restoring = false;

            updateResumeCard();

            return;
        }

        const url = new URL(window.location.href);

        const shouldResume =
            url.searchParams.get("resume") === "1";

        if (activePage === path && !shouldResume) {
            return;
        }

        const saved = loadPosition();

        activePage = path;
        restoring = false;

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
        if (
            event.key === STORAGE_KEY ||
            event.key === null
        ) {
            updateResumeCard();
        }
    });

    window.addEventListener("pageshow", () => {
        if (!getChapter(window.location.pathname)) {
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