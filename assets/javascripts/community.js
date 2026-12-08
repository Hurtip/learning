(() => {
    "use strict";

    const ICONS = {
        github: '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.2-1.5 6.2-6.8A5.3 5.3 0 0 0 19 5a4.9 4.9 0 0 0-.1-3.7S17.7 1 15 2.7a13.4 13.4 0 0 0-7 0C5.3 1 4.1 1.3 4.1 1.3A4.9 4.9 0 0 0 4 5a5.3 5.3 0 0 0-1.4 3.7c0 5.3 3.2 6.5 6.2 6.8A3.4 3.4 0 0 0 8 18v4"/>',
        code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
        book: '<path d="M12 7v14M3 4h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3z"/>',
        bug: '<rect x="7" y="7" width="10" height="14" rx="5"/><path d="m9 7-2-4m8 4 2-4M3 9l4 2m10 0 4-2M3 15h4m10 0h4M3 21l5-3m8 0 5 3M12 11v10"/>',
        idea: '<path d="M9 18h6m-5 4h4M8 14a7 7 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2z"/>',
        heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
        arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
        close: '<path d="m6 6 12 12M18 6 6 18"/>'
    };

    const OPTIONS = [
        {
            icon: "code",
            color: "blue",
            title: "Contribuir com código",
            description: "Ajude a desenvolver a linguagem.",
            url: "https://github.com/Hurtip/Hurtip"
        },
        {
            icon: "book",
            color: "purple",
            title: "Melhorar o material",
            description: "Ajude outras pessoas a aprender.",
            url: "https://github.com/Hurtip/Hurtip/tree/main/docs/beginners"
        },
        {
            icon: "bug",
            color: "orange",
            title: "Relatar um problema",
            description: "Encontrou algo que não funciona?",
            url: "https://github.com/Hurtip/learning/issues"
        },
        {
            icon: "idea",
            color: "yellow",
            title: "Compartilhar uma ideia",
            description: "Sugira algo novo para o projeto.",
            url: "https://github.com/orgs/Hurtip/discussions"
        },
        {
            icon: "heart",
            color: "green",
            title: "Apoiar o projeto",
            description: "Incentive o desenvolvimento independente.",
            url: "https://github.com/sponsors/joao01020"
        }
    ];

    function icon(name) {
        return `<svg viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true">${ICONS[name]}</svg>`;
    }

    function openCommunityModal() {
        if (document.querySelector(".hurtip-community-modal")) {
            return;
        }

        const dialog = document.createElement("dialog");

        dialog.className = "hurtip-community-modal";
        dialog.setAttribute(
            "aria-labelledby",
            "hurtip-community-title"
        );

        dialog.innerHTML = `
            <header class="hurtip-community-header">
                <div class="hurtip-community-heading">
                    ${icon("github")}
                    <h2 id="hurtip-community-title">
                        Faça parte da Hurtip
                    </h2>
                </div>

                <button type="button"
                        class="hurtip-community-close"
                        aria-label="Fechar"
                        autofocus>
                    ${icon("close")}
                </button>
            </header>

            <p class="hurtip-community-intro">
                Você não precisa ser um programador
                experiente para colaborar.
                Escolha como deseja participar.
            </p>

            <div class="hurtip-community-options">
                ${OPTIONS.map(item => `
                    <a class="hurtip-community-option"
                       href="${item.url}"
                       target="_blank"
                       rel="noopener noreferrer">

                        <span class="hurtip-community-icon"
                              data-color="${item.color}">
                            ${icon(item.icon)}
                        </span>

                        <span class="hurtip-community-text">
                            <strong>${item.title}</strong>
                            <small>${item.description}</small>
                        </span>

                        <span class="hurtip-community-arrow">
                            ${icon("arrow")}
                        </span>
                    </a>
                `).join("")}
            </div>

            <footer class="hurtip-community-footer">
                A Hurtip é do povo.
                De pessoas, para pessoas.
            </footer>
        `;

        document.body.appendChild(dialog);

        dialog.querySelector(
            ".hurtip-community-close"
        ).addEventListener("click", () => dialog.close());

        dialog.addEventListener("click", event => {
            if (event.target !== dialog) return;

            const rect = dialog.getBoundingClientRect();

            if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            ) {
                dialog.close();
            }
        });

        dialog.addEventListener("close", () => {
            dialog.remove();
        }, { once: true });

        dialog.showModal();
    }

    function renderCommunityButton() {
        const nav = document.querySelector(
            ".md-sidebar--primary .md-nav--primary"
        );

        if (!nav) return;

        if (nav.querySelector("[data-hurtip-community]")) {
            return;
        }

        const container = document.createElement("div");

        container.className = "hurtip-community-sidebar";
        container.dataset.hurtipCommunity = "";

        container.innerHTML = `
            <button type="button"
                    class="hurtip-community-trigger"
                    aria-haspopup="dialog">

                ${icon("github")}

                <span class="hurtip-community-text">
                    <strong>Faça parte da Hurtip</strong>
                    <small>Contribua com o projeto</small>
                </span>

                <span class="hurtip-community-arrow">
                    ${icon("arrow")}
                </span>
            </button>
        `;

        container.querySelector("button")
            .addEventListener("click", openCommunityModal);

        nav.append(container);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            renderCommunityButton
        );
    } else {
        renderCommunityButton();
    }

    if (
        typeof document$ !== "undefined" &&
        document$.subscribe
    ) {
        document$.subscribe(renderCommunityButton);
    }
})();
