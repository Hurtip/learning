(() => {
    "use strict";
    const STORAGE_KEY = "hurtip.learning.achievements.v1";
    const PROGRESS_KEY = "hurtip.learning.progress.v1";
    const INITIATIVE_THRESHOLD = 100;
    const SIDEBAR_MEDAL_LIMIT = 4;
    const ICONS = {
        puzzle: `
            <path d="M4 4h6v3a2 2 0 1 0 4 0V4h6v6h-3
                     a2 2 0 1 0 0 4h3v6h-6v-3
                     a2 2 0 1 0-4 0v3H4v-6h3
                     a2 2 0 1 0 0-4H4Z"/>
        `,
        bot: `
            <rect x="4" y="7" width="16" height="13" rx="3"/>
            <path d="M12 3v4M1 12v4M23 12v4"/>
            <circle cx="9" cy="12" r="1"/>
            <circle cx="15" cy="12" r="1"/>
            <path d="M9 16h6"/>
        `,
        bug: `
            <rect x="7" y="6" width="10" height="14" rx="5"/>
            <path d="M12 10v10M8 7 5 3M16 7l3-4"/>
            <path d="M7 10H3M17 10h4M7 15H3M17 15h4"/>
            <path d="M8 19l-4 3M16 19l4 3"/>
        `,
        terminal: `
            <rect x="2" y="4" width="20" height="16" rx="2"/>
            <path d="m6 8 4 4-4 4M13 16h5"/>
        `,
        graduation: `
            <path d="m2 9 10-5 10 5-10 5Z"/>
            <path d="M6 11v6c4 3 8 3 12 0v-6"/>
            <path d="M22 9v7"/>
        `,
        compass: `
            <circle cx="12" cy="12" r="10"/>
            <path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>
        `,
        footprints: `
            <path d="M4 16.5V14a3 3 0 0 1 6 0v2.5"/>
            <path d="M4 16.5v2a3 3 0 0 0 6 0v-2"/>
            <path d="M14 7.5V5a3 3 0 0 1 6 0v2.5"/>
            <path d="M14 7.5v2a3 3 0 0 0 6 0v-2"/>
            <path d="M4 16.5h6M14 7.5h6"/>
        `,
        brain: `
            <path d="M12 18V5"/>
            <path d="M12 5a3 3 0 1 0-6 0
                     4 4 0 0 0-3 6
                     4 4 0 0 0 1 7
                     4 4 0 0 0 8 0"/>
            <path d="M12 5a3 3 0 1 1 6 0
                     4 4 0 0 1 3 6
                     4 4 0 0 1-1 7
                     4 4 0 0 1-8 0"/>
            <path d="M6 9c0 2 2 3 3 3"/>
            <path d="M18 9c0 2-2 3-3 3"/>
        `,
        lightbulb: `
            <path d="M9 18h6"/>
            <path d="M10 22h4"/>
            <path d="M12 2a7 7 0 0 0-4 13
                     c1 1 1 2 1 3h6
                     c0-1 0-2 1-3A7 7 0 0 0 12 2Z"/>
        `,
        code: `
            <path d="m8 6-6 6 6 6"/>
            <path d="m16 6 6 6-6 6"/>
            <path d="m14 4-4 16"/>
        `,
        package: `
            <path d="m12 2 9 5v10l-9 5-9-5V7Z"/>
            <path d="m3 7 9 5 9-5"/>
            <path d="M12 12v10"/>
            <path d="m7.5 4.5 9 5"/>
        `,
        contribution: `
            <circle cx="6" cy="4" r="2"/>
            <circle cx="18" cy="20" r="2"/>
            <circle cx="6" cy="20" r="2"/>
            <path d="M6 6v12"/>
            <path d="M12 4h2a4 4 0 0 1 4 4v10"/>
            <path d="m15 7-3-3 3-3"/>
        `,
    };
    const ACHIEVEMENTS = [
        {
            id: "initiative",
            icon: "compass",
            color: "gold",
            name: "Iniciativa",
            description: "Começou a explorar",
            trigger: "scroll",
            message: "Toda jornada começa com curiosidade!",
        },
        {
            id: "first-step",
            icon: "footprints",
            color: "green",
            name: "Primeiro passo",
            description: "Primeiro capítulo",
            chapter: "01-problem-solving",
            message: "Você concluiu seu primeiro capítulo!",
        },
        {
            id: "investigator",
            icon: "brain",
            color: "purple",
            name: "Investigador",
            description: "Erros de lógica",
            chapter: "08-logical-errors",
            message: "Você aprendeu a investigar problemas!",
        },
        {
            id: "curious",
            icon: "lightbulb",
            color: "dark-blue",
            name: "Curioso",
            description: "Primeiro desafio",
            chapter: "09-challenges",
            message: "Você explorou os desafios de lógica!",
        },
        {
            id: "creator",
            icon: "code",
            color: "light-blue",
            name: "Criador",
            description: "Primeiro programa",
            chapter: "02-first-program",
            message: "Você chegou ao seu primeiro programa!",
        },
        {
            id: "builder",
            icon: "package",
            color: "light-blue",
            name: "Construtor",
            description: "Primeira biblioteca",
            chapter: "05-first-library",
            message: "Você explorou a criação de bibliotecas!",
        },
        {
            id: "contributor",
            icon: "contribution",
            color: "light-blue",
            name: "Colaborador",
            description: "Colaboração open source",
            chapter: "07-contributing",
            message: "Você chegou à etapa de colaboração!",
        },
        {
            id: "reasoning",
            icon: "puzzle",
            color: "indigo",
            name: "Raciocínio",
            description: "Primeiro desafio resolvido",
            trigger: "challenge",
            message: "Você encontrou sua primeira solução!",
        },
        {
            id: "thinker",
            icon: "brain",
            color: "purple",
            name: "Pensador",
            description: "8 desafios de lógica",
            trigger: "challenge",
            message: "Você desenvolveu seu raciocínio lógico!",
        },
        {
            id: "copilot",
            icon: "bot",
            color: "teal",
            name: "Copiloto",
            description: "Aprendizado assistido por IA",
            trigger: "challenge",
            message: "Aprenda com a IA sem deixar de pensar!",
        },
        {
            id: "debugger",
            icon: "bug",
            color: "orange",
            name: "Depurador",
            description: "2 desafios de erros",
            trigger: "challenge",
            message: "Você encontrou soluções investigando erros!",
        },
        {
            id: "programmer",
            icon: "terminal",
            color: "light-blue",
            name: "Programador",
            description: "4 desafios de introdução",
            trigger: "challenge",
            message: "Você avançou nos fundamentos da programação!",
        },
        {
            id: "autodidact",
            icon: "graduation",
            color: "platinum",
            name: "Autodidata",
            description: "Aprendizado independente",
            trigger: "journey",
            message: "Você construiu seu próprio caminho!",
        },
    ];
    const LOGIC_CHALLENGES = [
        "logic-algorithms-01",
        "logic-input-process-output-01",
        "logic-decisions-01",
        "logic-operators-01",
        "logic-repetition-01",
        "logic-decomposition-01",
        "logic-errors-01",
        "logic-to-code-01",
    ];

    const INTRODUCTION_CHALLENGES = [
        "intro-first-program-01",
        "intro-learning-with-ai-01",
        "intro-debugging-01",
        "intro-first-library-01",
    ];

    const REQUIRED_CHALLENGES = [
        ...LOGIC_CHALLENGES,
        ...INTRODUCTION_CHALLENGES,
    ];

    const REQUIRED_CHAPTERS = [
        "01-problem-solving",
        "02-algorithms",
        "03-input-process-output",
        "04-decisions",
        "05-logical-operators",
        "06-repetition",
        "07-decomposition",
        "08-logical-errors",
        "09-challenges",
        "10-from-logic-to-code",
        "00-before-starting",
        "01-getting-started",
        "02-first-program",
        "03-learning-with-ai",
        "04-debugging",
        "05-first-library",
        "06-publishing",
        "07-contributing",
    ];

    let unlocked = {};
    let notificationQueue = [];
    let notificationActive = false;
    let initialized = false;
    let previousProgress = null;
    let scrollStart = null;
    let scrollPath = null;
    let lastScrollInteraction = 0;
    function createIcon(name) {
        return `
            <svg xmlns="http://www.w3.org/2000/svg"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.8"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                ${ICONS[name] || ""}
            </svg>
        `;
    }
    function loadAchievements() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return;
            }
            const data = JSON.parse(raw);
            if (
                !data ||
                data.version !== 1 ||
                !data.achievements ||
                typeof data.achievements !== "object"
            ) {
                return;
            }
            for (const achievement of ACHIEVEMENTS) {
                const saved = data.achievements[achievement.id];
                if (saved && saved.unlocked === true) {
                    unlocked[achievement.id] = saved;
                }
            }
        } catch (error) {
            console.warn(
                "[Hurtip] Could not load achievements.",
                error
            );
        }
    }
    function saveAchievements() {
        try {
            // Preserve achievements earned in other tabs.
            loadAchievements();
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    version: 1,
                    achievements: unlocked,
                })
            );
        } catch (error) {
            console.warn(
                "[Hurtip] Could not save achievements.",
                error
            );
        }
    }
    function loadProgress() {
        try {
            const raw = localStorage.getItem(PROGRESS_KEY);
            if (!raw) {
                return new Set();
            }
            const data = JSON.parse(raw);
            if (Array.isArray(data)) {
                return new Set(data);
            }
            if (Array.isArray(data?.completed)) {
                return new Set(data.completed);
            }
            if (Array.isArray(data?.completedChapters)) {
                return new Set(data.completedChapters);
            }
        } catch (error) {
            console.warn(
                "[Hurtip] Could not read progress.",
                error
            );
        }
        return new Set();
    }
    function isUnlocked(id) {
        return unlocked[id]?.unlocked === true;
    }
    function unlockAchievement(achievement, notify = true) {
        if (isUnlocked(achievement.id)) {
            return false;
        }
        unlocked[achievement.id] = {
            unlocked: true,
            unlockedAt: new Date().toISOString(),
            source: {
                scroll: "learning-exploration",
                challenge: "challenge-completion",
                journey: "journey-completion",
            }[achievement.trigger] || "chapter-completion",
            verified: false,
        };
        if (notify) {
            notificationQueue.push(achievement);
        }
        return true;
    }
    function renderSidebarAchievements() {
        hideMedalTooltip();
        const nav = document.querySelector(
            ".md-sidebar--primary .md-nav--primary"
        );
        if (!nav) return;

        let showcase = nav.querySelector("[data-hurtip-sidebar-achievements]");
        const earned = ACHIEVEMENTS.filter(item => isUnlocked(item.id))
            .sort((a, b) => {
                const time = item => Date.parse(unlocked[item.id].unlockedAt) || 0;
                return time(b) - time(a);
            });

        if (!earned.length) {
            showcase?.remove();
            return;
        }

        if (!showcase) {
            showcase = document.createElement("div");
            showcase.className = "hurtip-sidebar-achievements";
            showcase.dataset.hurtipSidebarAchievements = "";
            showcase.setAttribute("role", "group");
            showcase.setAttribute("aria-label", "Medalhas desbloqueadas");
            nav.prepend(showcase);
        }

        const visible = earned.slice(0, SIDEBAR_MEDAL_LIMIT);
        const remaining = earned.slice(SIDEBAR_MEDAL_LIMIT);
        showcase.innerHTML = visible.map(item => `
            <span class="hurtip-sidebar-medal"
                  data-achievement-color="${item.color}"
                  data-achievement-id="${item.id}"
                  tabindex="0"
                  role="img"
                  aria-label="${item.name}">
                ${createIcon(item.icon)}
            </span>
        `).join("") + (remaining.length ? `
            <button type="button"
                    class="hurtip-sidebar-medal-more"
                    data-hurtip-open-achievements
                    aria-haspopup="dialog"
                    aria-label="Ver todas as medalhas"
                    title="Ver todas as medalhas">
                +${remaining.length}
            </button>
        ` : "");
    }

    function renderAchievements() {
        renderSidebarAchievements();
        const cards = document.querySelectorAll(
            "[data-hurtip-achievements]"
        );
        const count = ACHIEVEMENTS.filter(
            achievement => isUnlocked(achievement.id)
        ).length;
        for (const card of cards) {
            const grid = card.querySelector(
                "[data-hurtip-achievements-grid]"
            );
            const counter = card.querySelector(
                "[data-hurtip-achievements-count]"
            );
            if (!grid || !counter) {
                continue;
            }
            counter.textContent =
                `${count} de ${ACHIEVEMENTS.length}`;
            grid.innerHTML = ACHIEVEMENTS.map(achievement => {
                const earned = isUnlocked(achievement.id);
                return `
                    <div class="hurtip-achievement ${
                        earned ? "is-unlocked" : ""
                    }"
                         data-achievement-id="${achievement.id}"
                         data-achievement-color="${achievement.color}"
                         ${earned ? 'tabindex="0"' : `title="${achievement.description}"`}
                         aria-label="${achievement.name}: ${
                             earned ? "Conquistada" : "Bloqueada"
                         }">
                        <span class="hurtip-achievement-icon">
                            ${createIcon(achievement.icon)}
                        </span>
                        <span class="hurtip-achievement-name">
                            ${achievement.name}
                        </span>
                        <span class="hurtip-achievement-description">
                            ${achievement.description}
                        </span>
                    </div>
                `;
            }).join("");

            const step = 3;

            let visible = Number(
                card.dataset.visibleAchievements
            ) || step;

            let controls = card.querySelector(
                "[data-hurtip-achievements-controls]"
            );

            if (!controls) {
                controls = document.createElement("div");
                controls.className = "hurtip-achievements-controls";
                controls.dataset.hurtipAchievementsControls = "";

                controls.innerHTML = `
                    <button type="button"
                            class="hurtip-achievements-toggle"
                            data-achievements-less>
                        Mostrar menos
                    </button>
                    <button type="button"
                            class="hurtip-achievements-toggle"
                            data-achievements-more>
                        Mostrar mais
                    </button>
                `;

                grid.after(controls);
            }

            const more = controls.querySelector(
                "[data-achievements-more]"
            );

            const less = controls.querySelector(
                "[data-achievements-less]"
            );

            function updateVisibility() {
                visible = Math.min(
                    visible,
                    ACHIEVEMENTS.length
                );

                card.dataset.visibleAchievements = visible;

                Array.from(grid.children).forEach(
                    (medal, index) => {
                        medal.hidden = index >= visible;
                    }
                );

                more.hidden = visible >= ACHIEVEMENTS.length;
                less.hidden = visible <= step;
                controls.hidden = more.hidden && less.hidden;
            }

            more.onclick = () => {
                visible += step;
                updateVisibility();
            };

            less.onclick = () => {
                visible = step;
                updateVisibility();
            };

            updateVisibility();
        }
    }

    let medalTooltip = null;
    let activeMedal = null;

    function hideMedalTooltip() {
        activeMedal?.removeAttribute("aria-describedby");
        medalTooltip?.remove();

        medalTooltip = null;
        activeMedal = null;
    }

    function showMedalTooltip(target) {
        const achievement = ACHIEVEMENTS.find(
            item => item.id === target.dataset.achievementId
        );

        if (!achievement || !isUnlocked(achievement.id)) {
            return;
        }

        if (activeMedal === target && medalTooltip) {
            return;
        }

        hideMedalTooltip();

        const saved = unlocked[achievement.id];
        const date = new Date(saved.unlockedAt);

        const unlockedAt = Number.isNaN(date.getTime())
            ? "Data indisponível"
            : date.toLocaleDateString("pt-BR");

        const tooltip = document.createElement("div");

        tooltip.className = "hurtip-medal-tooltip";
        tooltip.id = "hurtip-medal-tooltip";
        tooltip.dataset.achievementColor = achievement.color;
        tooltip.setAttribute("role", "tooltip");

        tooltip.innerHTML = `
            <div class="hurtip-medal-tooltip-header">
                ${createIcon(achievement.icon)}
            </div>

            <div class="hurtip-medal-tooltip-body">
                <strong>${achievement.name}</strong>

                <p>${achievement.description}</p>

                <p>${achievement.message}</p>

                <div class="hurtip-medal-tooltip-date">
                    Desbloqueada em ${unlockedAt}
                </div>
            </div>
        `;

        const tooltipContainer =
            target.closest("dialog[open]") || document.body;

        tooltipContainer.appendChild(tooltip);

        const rect = target.getBoundingClientRect();
        const width = tooltip.offsetWidth;
        const height = tooltip.offsetHeight;

        const left = Math.max(
            12,
            Math.min(
                rect.left + rect.width / 2 - width / 2,
                window.innerWidth - width - 12
            )
        );

        const preferredTop = rect.top - height - 12;

        const top = preferredTop >= 12
            ? preferredTop
            : Math.max(
                12,
                Math.min(
                    rect.bottom + 12,
                    window.innerHeight - height - 12
                )
            );

        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;

        medalTooltip = tooltip;
        activeMedal = target;

        target.setAttribute(
            "aria-describedby",
            tooltip.id
        );
    }

    function findInteractiveMedal(target) {
        return target instanceof Element
            ? target.closest(
                ".hurtip-achievement.is-unlocked, " +
                ".hurtip-sidebar-medal"
            )
            : null;
    }

    document.addEventListener("pointerover", event => {
        if (event.pointerType === "touch") return;

        const medal = findInteractiveMedal(event.target);

        if (medal) {
            showMedalTooltip(medal);
        }
    });

    document.addEventListener("pointerout", event => {
        if (
            activeMedal &&
            !activeMedal.contains(event.relatedTarget) &&
            document.activeElement !== activeMedal
        ) {
            hideMedalTooltip();
        }
    });

    document.addEventListener("focusin", event => {
        const medal = findInteractiveMedal(event.target);

        if (medal) {
            showMedalTooltip(medal);
        }
    });

    document.addEventListener("focusout", event => {
        if (event.target === activeMedal) {
            hideMedalTooltip();
        }
    });

    document.addEventListener("click", event => {
        const medal = findInteractiveMedal(event.target);

        if (medal) {
            showMedalTooltip(medal);
        } else {
            hideMedalTooltip();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            hideMedalTooltip();
        }
    });

    window.addEventListener(
        "scroll",
        hideMedalTooltip,
        { passive: true, capture: true }
    );

    window.addEventListener(
        "resize",
        hideMedalTooltip
    );


    function openAchievementsModal() {
        if (document.querySelector(".hurtip-achievements-modal")) {
            return;
        }

        hideMedalTooltip();

        const count = ACHIEVEMENTS.filter(
            item => isUnlocked(item.id)
        ).length;

        const dialog = document.createElement("dialog");

        dialog.className = "hurtip-achievements-modal";

        dialog.setAttribute(
            "aria-labelledby",
            "hurtip-achievements-modal-title"
        );

        dialog.innerHTML = `
            <div class="hurtip-achievements-modal-header">
                <div>
                    <h2 id="hurtip-achievements-modal-title">
                        Suas conquistas
                    </h2>

                    <p>
                        ${count} de ${ACHIEVEMENTS.length}
                        medalhas desbloqueadas
                    </p>
                </div>

                <button type="button"
                        class="hurtip-achievements-modal-close"
                        aria-label="Fechar conquistas"
                        autofocus>
                    &times;
                </button>
            </div>

            <div class="hurtip-achievements-modal-grid">
                ${ACHIEVEMENTS.map(item => {
                    const earned = isUnlocked(item.id);

                    return `
                        <div class="hurtip-achievement ${
                            earned ? "is-unlocked" : ""
                        }"
                             data-achievement-id="${item.id}"
                             data-achievement-color="${item.color}"
                             ${earned ? 'tabindex="0"' : ""}
                             aria-label="${item.name}: ${
                                 earned ? "Conquistada" : "Bloqueada"
                             }">

                            <span class="hurtip-achievement-icon">
                                ${createIcon(item.icon)}
                            </span>

                            <span class="hurtip-achievement-name">
                                ${item.name}
                            </span>

                            <span class="hurtip-achievement-description">
                                ${item.description}
                            </span>
                        </div>
                    `;
                }).join("")}
            </div>
        `;

        document.body.appendChild(dialog);

        dialog.querySelector(
            ".hurtip-achievements-modal-close"
        ).addEventListener("click", () => dialog.close());

        dialog.addEventListener("click", event => {
            if (event.target === dialog) {
                const rect = dialog.getBoundingClientRect();

                if (
                    event.clientX < rect.left ||
                    event.clientX > rect.right ||
                    event.clientY < rect.top ||
                    event.clientY > rect.bottom
                ) {
                    dialog.close();
                }
            }
        });

        dialog.addEventListener("close", () => {
            hideMedalTooltip();
            dialog.remove();
        }, { once: true });

        dialog.showModal();
    }

    document.addEventListener("click", event => {
        if (
            event.target instanceof Element &&
            event.target.closest("[data-hurtip-open-achievements]")
        ) {
            openAchievementsModal();
        }
    });

    function showNextNotification() {
        if (
            notificationActive ||
            notificationQueue.length === 0 ||
            !document.body
        ) {
            return;
        }
        const achievement = notificationQueue[0];
        const toast = document.createElement("div");
        toast.className = "hurtip-achievement-toast";
        toast.dataset.achievementColor = achievement.color;
        toast.dataset.achievementId = achievement.id;
        toast.setAttribute("role", "status");
        toast.innerHTML = `
            <span class="hurtip-achievement-icon">
                ${createIcon(achievement.icon)}
            </span>
            <div class="hurtip-achievement-toast-content">
                <span class="hurtip-achievement-toast-label">
                    Medalha desbloqueada
                </span>
                <span class="hurtip-achievement-toast-name">
                    ${achievement.name}
                </span>
                <span class="hurtip-achievement-toast-description">
                    ${achievement.message}
                </span>
            </div>
            <button type="button"
                    class="hurtip-achievement-toast-close"
                    aria-label="Fechar notificação">
                \×
            </button>
        `;
        let timeout;
        let closed = false;

        function close() {
            if (closed) return;

            closed = true;

            window.clearTimeout(timeout);
            toast.remove();


            notificationActive = false;
            showNextNotification();
        }



        notificationActive = true;
        notificationQueue.shift();
        toast.querySelector(
            ".hurtip-achievement-toast-close"
        ).addEventListener("click", close);
        document.body.appendChild(toast);
        timeout = window.setTimeout(close, 5000);
    }
    function synchronizeChallengeAchievements(
        notify = false,
        completed = loadProgress()
    ) {
        const challenges = window.HurtipChallenges;

        if (
            !challenges ||
            typeof challenges.getSolvedIds !== "function"
        ) {
            return;
        }

        const solved = new Set(
            challenges.getSolvedIds()
        );

        const hasAll = identifiers =>
            identifiers.every(id => solved.has(id));

        const conditions = {
            reasoning: REQUIRED_CHALLENGES.some(
                id => solved.has(id)
            ),

            thinker: hasAll(LOGIC_CHALLENGES),

            copilot: solved.has(
                "intro-learning-with-ai-01"
            ),

            debugger: hasAll([
                "logic-errors-01",
                "intro-debugging-01",
            ]),

            programmer: hasAll(
                INTRODUCTION_CHALLENGES
            ),

            autodidact:
                hasAll(REQUIRED_CHALLENGES) &&
                REQUIRED_CHAPTERS.every(
                    chapter => completed.has(chapter)
                ),
        };

        loadAchievements();

        let changed = false;

        for (const achievement of ACHIEVEMENTS) {
            if (
                conditions[achievement.id] === true &&
                unlockAchievement(achievement, notify)
            ) {
                changed = true;
            }
        }

        if (changed) {
            saveAchievements();
        }

        renderAchievements();

        if (notify) {
            showNextNotification();
        }
    }

    function synchronizeAchievements(
        notify = false,
        completed = loadProgress()
    ) {
        loadAchievements();
        let changed = false;
        for (const achievement of ACHIEVEMENTS) {
            if (
                achievement.chapter &&
                completed.has(achievement.chapter)
            ) {
                const newlyCompleted =
                    previousProgress !== null &&
                    !previousProgress.has(achievement.chapter);
                if (
                    unlockAchievement(
                        achievement,
                        notify && newlyCompleted
                    )
                ) {
                    changed = true;
                }
            }
        }
        synchronizeChallengeAchievements(
            notify,
            completed
        );

        previousProgress = new Set(completed);
        if (changed) {
            saveAchievements();
        }
        renderAchievements();
        if (notify) {
            showNextNotification();
        }
    }
    function isLearningPage() {
        const pathname = window.location.pathname;
        return /\/beginners(?:\/|$)/.test(pathname);
    }
    function resetScrollTracking() {
        scrollStart = null;
        scrollPath = window.location.pathname;
        lastScrollInteraction = 0;
    }
    function registerScrollInteraction(event) {
        if (
            !event.isTrusted ||
            isUnlocked("initiative") ||
            !isLearningPage()
        ) {
            return;
        }
        if (scrollPath !== window.location.pathname) {
            resetScrollTracking();
        }
        if (
            scrollStart === null ||
            Date.now() - lastScrollInteraction > 1500
        ) {
            scrollStart = window.scrollY;
        }
        lastScrollInteraction = Date.now();
    }
    function handleScrollKey(event) {
        const keys = [
            "ArrowDown",
            "ArrowUp",
            "PageDown",
            "PageUp",
            "Home",
            "End",
            " ",
        ];
        if (!keys.includes(event.key)) {
            return;
        }
        if (
            event.target instanceof Element &&
            event.target.closest(
                "input, textarea, select, button, [contenteditable]"
            )
        ) {
            return;
        }
        registerScrollInteraction(event);
    }
    function checkInitiative() {
        if (
            isUnlocked("initiative") ||
            !isLearningPage() ||
            scrollStart === null ||
            scrollPath !== window.location.pathname
        ) {
            return;
        }
        // Ignore automatic scrolling without recent user input.
        if (Date.now() - lastScrollInteraction > 1500) {
            return;
        }
        const distance = Math.abs(
            window.scrollY - scrollStart
        );
        if (distance < INITIATIVE_THRESHOLD) {
            return;
        }
        loadAchievements();
        const achievement = ACHIEVEMENTS.find(
            item => item.id === "initiative"
        );
        if (
            achievement &&
            unlockAchievement(achievement, true)
        ) {
            saveAchievements();
            renderAchievements();
            showNextNotification();
        }
        resetScrollTracking();
    }
    function initialize() {
        loadAchievements();
        // Import existing progress without old notifications.
        synchronizeAchievements(false);
        resetScrollTracking();
        initialized = true;
    }
    document.addEventListener(
        "hurtip:progress-updated",
        event => {
            const completed = Array.isArray(
                event.detail?.completed
            )
                ? new Set(event.detail.completed)
                : loadProgress();
            synchronizeAchievements(
                initialized,
                completed
            );
        }
    );
    document.addEventListener(
        "hurtip:challenges-updated",
        event => {
            synchronizeChallengeAchievements(
                event.detail?.reason === "challenge-solved",
                previousProgress || loadProgress()
            );
        }
    );

    window.addEventListener(
        "wheel",
        registerScrollInteraction,
        { passive: true }
    );
    window.addEventListener(
        "touchmove",
        registerScrollInteraction,
        { passive: true }
    );
    window.addEventListener(
        "keydown",
        handleScrollKey
    );
    window.addEventListener(
        "scroll",
        checkInitiative,
        { passive: true }
    );
    window.addEventListener("storage", event => {
        if (
            event.key === PROGRESS_KEY ||
            event.key === STORAGE_KEY ||
            event.key === null
        ) {
            if (
                event.key === null ||
                (
                    event.key === STORAGE_KEY &&
                    event.newValue === null
                )
            ) {
                unlocked = {};
            }
            loadAchievements();
            synchronizeAchievements(false);
        }
    });
    if (typeof document$ !== "undefined") {
        document$.subscribe(() => renderSidebarAchievements());
    }

    window.addEventListener(
        "pageshow",
        initialize
    );
    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }

})();
