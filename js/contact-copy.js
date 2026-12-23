(() => {
    "use strict";

    const EMAIL_ADDRESS = "contact@asm-records.com";
    const contact = document.querySelector(".contact");
    const emailCopyTargets = document.querySelectorAll(
        ".contact__email-svg, .contact__email-mobile-svg, .contact__email-hit-area"
    );

    if (!contact || emailCopyTargets.length === 0) {
        return;
    }

    let feedbackTimeout = null;

    const fallbackCopy = () => {
        const input = document.createElement("textarea");

        input.value = EMAIL_ADDRESS;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";

        document.body.append(input);
        input.select();

        const copied = document.execCommand("copy");
        input.remove();

        return copied;
    };

    const showCopiedFeedback = () => {
        contact.classList.add("is-copied");
        clearTimeout(feedbackTimeout);

        feedbackTimeout = window.setTimeout(() => {
            contact.classList.remove("is-copied");
        }, 900);
    };

    const copyEmail = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(EMAIL_ADDRESS);
            } else if (!fallbackCopy()) {
                return;
            }
        } catch {
            if (!fallbackCopy()) {
                return;
            }
        }

        showCopiedFeedback();
    };

    emailCopyTargets.forEach((emailCopyTarget) => {
        emailCopyTarget.addEventListener("click", copyEmail);
    });
})();
