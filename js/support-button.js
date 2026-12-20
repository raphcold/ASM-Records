(() => {
    "use strict";

    const supportButton = document.querySelector(".support-button");

    if (!supportButton) {
        return;
    }

    let lightTimer;

    const press = () => {
        clearTimeout(lightTimer);
        supportButton.classList.add("is-pressed");
    };

    const release = () => {
        if (!supportButton.classList.contains("is-pressed")) {
            return;
        }

        supportButton.classList.remove("is-pressed");
    };

    supportButton.addEventListener("pointerdown", (event) => {
        if (event.button === 0) {
            press();
        }
    });

    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);

    supportButton.addEventListener("keydown", (event) => {
        if ((event.key === " " || event.key === "Enter") && !event.repeat) {
            if (event.key === " ") {
                event.preventDefault();
            }

            press();
        }
    });

    supportButton.addEventListener("keyup", (event) => {
        if (event.key !== " " && event.key !== "Enter") {
            return;
        }

        if (event.key === " ") {
            event.preventDefault();
            supportButton.click();
        }

        release();
    });

    supportButton.addEventListener("click", () => {
        supportButton.classList.add("is-lit");
        clearTimeout(lightTimer);

        lightTimer = window.setTimeout(() => {
            supportButton.classList.remove("is-lit");
        }, 900);
    });
})();
