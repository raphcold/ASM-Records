(() => {
    "use strict";

    const desktopMedia = window.matchMedia("(min-width: 720px)");
    const logo = document.querySelector("#logo");

    if (!logo) {
        return;
    }

    const replayAnimation = () => {
        if (!desktopMedia.matches) {
            return;
        }

        const logoUrl = new URL(logo.data, window.location.href);

        logoUrl.searchParams.set("replay", Date.now().toString());
        logo.data = logoUrl.href;
    };

    const prepareLogoDocument = () => {
        const svg = logo.contentDocument?.documentElement;

        if (!svg) {
            return;
        }

        svg.addEventListener("click", replayAnimation);
    };

    const updateInteractivity = () => {
        logo.tabIndex = desktopMedia.matches ? 0 : -1;
    };

    logo.addEventListener("load", prepareLogoDocument);
    logo.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            replayAnimation();
        }
    });
    desktopMedia.addEventListener("change", updateInteractivity);

    updateInteractivity();
    prepareLogoDocument();
})();
