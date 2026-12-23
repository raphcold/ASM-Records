"use strict";

const playlists = document.querySelector(".asm-d700-playlists");
const playerArtworkUrl = new URL("images/player.svg?v=asm-helvetica-20261222", document.currentScript.src);

function extendArtworkForPlaylist(svg, embedHeight) {
    const addedScreenHeight = Math.max(0, embedHeight - 305);
    const playerHeight = 462 + addedScreenHeight;

    if (!addedScreenHeight) return;

    svg.setAttribute("viewBox", `0 0 560 ${playerHeight}`);
    svg.setAttribute("height", String(playerHeight));

    for (const element of svg.querySelectorAll("[y]")) {
        const y = Number(element.getAttribute("y"));
        if (y >= 373) element.setAttribute("y", String(y + addedScreenHeight));
    }

    // Le cadre et le biseau gagnent la hauteur de l'écran ; la façade de
    // commandes est déplacée vers le bas, sans déformer le D-700.
    const expand = [
        ['rect[x="6"][y="5"]', 452 + addedScreenHeight],
        ['rect[x="7"][y="42"]', 331 + addedScreenHeight],
        ['rect[x="19"][y="45"]', 324 + addedScreenHeight],
        ['rect[x="23"][y="48"]', 317 + addedScreenHeight]
    ];

    for (const [selector, height] of expand) {
        svg.querySelector(selector)?.setAttribute("height", String(height));
    }
}

async function injectD700Artwork() {
    const targets = playlists.querySelectorAll(".d700-art");
    if (!targets.length) return;

    const response = await fetch(playerArtworkUrl);
    if (!response.ok) throw new Error("player.svg indisponible");

    const documentSvg = new DOMParser().parseFromString(
        await response.text(),
        "image/svg+xml"
    );

    if (documentSvg.documentElement.localName !== "svg") {
        throw new Error("player.svg invalide");
    }

    for (const target of targets) {
        const artwork = document.importNode(documentSvg.documentElement, true);
        const embedHeight = Number(target.closest(".asm-d700")?.dataset.embedHeight) || 305;
        extendArtworkForPlaylist(artwork, embedHeight);
        target.replaceChildren(artwork);
    }
}

injectD700Artwork().catch(error => {
    console.error("Impossible de charger le décor D-700.", error);
});

function updateDiscNumbers() {
    for (const [index, root] of [...playlists.querySelectorAll(".asm-d700")].entries()) {
        root.querySelector(".playlist-number").textContent = String(index + 1).padStart(2, "0");
    }
}

// Recalcule les numéros après tout ajout, retrait ou déplacement de playlist.
updateDiscNumbers();
new MutationObserver(updateDiscNumbers).observe(playlists, { childList: true });

for (const root of playlists.querySelectorAll(".asm-d700")) {
    const player = root.querySelector(".d700-player");
    const button = root.querySelector(".eject");
    const slot = root.querySelector(".playlist-slot");
    const frame = root.querySelector("iframe");
    const embedUrl = frame.getAttribute("src");
    const title = root.querySelector(".playlist-name");
    const discNumber = root.querySelector(".playlist-number");
    const playlistName = root.dataset.playlistName;
    const platform = root.dataset.platform || "TIDAL";
    const embedHeight = Number(root.dataset.embedHeight) || 305;
    const maxTitleSize = 20 / .69;
    let unloadTimer = null;

    if (playlistName) {
        title.textContent = playlistName;
        player.setAttribute("aria-label", `Lecteur ASM D-700 : ${playlistName}`);
        frame.title = `Playlist ${platform} : ${playlistName}`;
    }

    function fitTitle() {
        // Mesures dans les coordonnées du SVG, indépendantes de la largeur de la page.
        title.style.fontSize = `${maxTitleSize}px`;
        // WebKit ignore letter-spacing dans getComputedTextLength().
        // getBBox() correspond à la largeur effectivement dessinée.
        const textWidth = title.getBBox().width;
        const size = maxTitleSize * Math.min(1, 138 / Math.max(1, textWidth));

        title.style.fontSize = `${size}px`;
        title.setAttribute("y", String(21 + size * .345));

        // Le numéro reprend exactement la taille et la ligne de base du titre.
        discNumber.style.fontSize = `${size}px`;
        discNumber.setAttribute("y", String(21 + size * .345));
    }

    function fitTitleAfterTechnologyLoads() {
        if (!document.fonts) return;

        document.fonts
            .load(`italic 400 ${maxTitleSize}px "Technology"`, title.textContent)
            .then(() => document.fonts.ready)
            .then(() => requestAnimationFrame(() => requestAnimationFrame(fitTitle)))
            .catch(fitTitle);
    }

    function resizeEmbed() {
        const scale = slot.clientWidth / 500;
        frame.style.height = `${embedHeight}px`;
        frame.style.transform = `scale(${scale})`;
    }

    fitTitle();
    fitTitleAfterTechnologyLoads();
    window.addEventListener("pageshow", fitTitle);

    const resizeObserver = new ResizeObserver(resizeEmbed);
    resizeObserver.observe(slot);
    resizeEmbed();

    button.addEventListener("click", () => {
        const off = player.classList.toggle("is-off");
        button.setAttribute("aria-pressed", String(!off));

        if (off) {
            // Le noir du boîtier apparaît d'abord ; l'iframe est déchargée
            // ensuite pour empêcher son fond blanc de traverser l'animation.
            unloadTimer = window.setTimeout(() => {
                if (player.classList.contains("is-off")) frame.src = "about:blank";
            }, 100);
        } else {
            window.clearTimeout(unloadTimer);
            // Réattribution volontaire de l'URL : le lecteur TIDAL repart
            // de zéro à chaque réouverture, comme POWER sur Qobuz.
            frame.src = embedUrl;
        }
    });
}
