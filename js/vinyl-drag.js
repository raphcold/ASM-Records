(() => {
    "use strict";

    const desktopMedia = window.matchMedia("(min-width: 720px)");
    const vinyl = document.querySelector(".vinyl-background");
    const rotator = document.querySelector("#vinyl-rotator");
    const playlistRow = document.querySelector(".streaming-platforms");
    const spacer2 = document.querySelector(".spacer2");
    const vinylContainer = vinyl?.closest(".support-contact");

    if (!vinyl || !rotator) {
        return;
    }

    const TAU = Math.PI * 2;
    const DEGREES_PER_RADIAN = 180 / Math.PI;
    const FRICTION_PER_FRAME = 0.95;
    const MINIMUM_VELOCITY = 0.002;
    const MAXIMUM_VELOCITY = 1.2;
    const LABEL_RADIUS = 191;
    const VINYL_RADIUS = 550;
    const SVG_VIEWBOX_SIZE = 1254;

    let dragging = false;
    let pointerId = null;
    let rotation = 0;
    let lastPointerAngle = 0;
    let lastTimestamp = 0;
    let velocity = 0;
    let inertiaFrame = null;

    const isInteractive = () => desktopMedia.matches;

    const positionVinylOnPlaylist = () => {
        if (!playlistRow || !vinylContainer || !desktopMedia.matches) {
            vinyl.style.removeProperty("--vinyl-playlist-center-y");
            vinyl.classList.remove("vinyl-background--positioned");
            return;
        }

        const playlistBounds = playlistRow.getBoundingClientRect();
        const containerBounds = vinylContainer.getBoundingClientRect();
        const playlistCenterY = playlistBounds.top + playlistBounds.height / 2;

        vinyl.style.setProperty(
            "--vinyl-playlist-center-y",
            `${playlistCenterY - containerBounds.top}px`
        );
        vinyl.classList.add("vinyl-background--positioned");
    };

    const render = () => {
        rotator.setAttribute("transform", `rotate(${rotation} 627 627)`);
    };

    const stopInertia = () => {
        if (inertiaFrame !== null) {
            cancelAnimationFrame(inertiaFrame);
            inertiaFrame = null;
        }
    };

    const updateInteractivity = () => {
        const enabled = isInteractive();

        vinyl.classList.toggle("vinyl-background--interactive", enabled);

        if (!enabled) {
            stopInertia();
            dragging = false;
            pointerId = null;
            vinyl.classList.remove("is-dragging");
        }
    };

    const pointerAngle = (event) => {
        const bounds = vinyl.getBoundingClientRect();
        const x = event.clientX - (bounds.left + bounds.width / 2);
        const y = event.clientY - (bounds.top + bounds.height / 2);

        return Math.atan2(y, x);
    };

    const isWithinVinyl = (event) => {
        const bounds = vinyl.getBoundingClientRect();
        const x = event.clientX - (bounds.left + bounds.width / 2);
        const y = event.clientY - (bounds.top + bounds.height / 2);
        const radiusX = (VINYL_RADIUS / SVG_VIEWBOX_SIZE) * bounds.width;
        const radiusY = (VINYL_RADIUS / SVG_VIEWBOX_SIZE) * bounds.height;

        return (x / radiusX) ** 2 + (y / radiusY) ** 2 <= 1;
    };

    const isWithinLabel = (event) => {
        const bounds = vinyl.getBoundingClientRect();
        const x = event.clientX - (bounds.left + bounds.width / 2);
        const y = event.clientY - (bounds.top + bounds.height / 2);
        const radius = (LABEL_RADIUS / SVG_VIEWBOX_SIZE) * bounds.width;

        return Math.hypot(x, y) <= radius;
    };

    const angleDelta = (next, previous) => {
        let delta = next - previous;

        if (delta > Math.PI) {
            delta -= TAU;
        } else if (delta < -Math.PI) {
            delta += TAU;
        }

        return delta;
    };

    const runInertia = (timestamp) => {
        const elapsed = Math.min(timestamp - lastTimestamp, 32);
        lastTimestamp = timestamp;

        rotation += velocity * elapsed;
        velocity *= Math.pow(FRICTION_PER_FRAME, elapsed / (1000 / 60));
        render();

        if (Math.abs(velocity) > MINIMUM_VELOCITY) {
            inertiaFrame = requestAnimationFrame(runInertia);
        } else {
            inertiaFrame = null;
        }
    };

    const endDrag = (event) => {
        if (!dragging || event.pointerId !== pointerId) {
            return;
        }

        if (vinyl.hasPointerCapture(event.pointerId)) {
            vinyl.releasePointerCapture(event.pointerId);
        }

        dragging = false;
        pointerId = null;
        vinyl.classList.remove("is-dragging");

        if (Math.abs(velocity) > MINIMUM_VELOCITY) {
            lastTimestamp = performance.now();
            inertiaFrame = requestAnimationFrame(runInertia);
        }
    };

    vinyl.addEventListener("pointerdown", (event) => {
        if (
            !isInteractive() ||
            event.button !== 0 ||
            !isWithinVinyl(event) ||
            isWithinLabel(event)
        ) {
            return;
        }

        event.preventDefault();
        stopInertia();
        vinyl.classList.add("is-manually-rotated");

        dragging = true;
        pointerId = event.pointerId;
        lastPointerAngle = pointerAngle(event);
        lastTimestamp = performance.now();
        velocity = 0;

        vinyl.setPointerCapture(pointerId);
        vinyl.classList.add("is-dragging");
    });

    vinyl.addEventListener("pointermove", (event) => {
        if (!dragging || event.pointerId !== pointerId) {
            return;
        }

        if (!isWithinVinyl(event)) {
            endDrag(event);
            return;
        }

        const nextAngle = pointerAngle(event);
        const delta = angleDelta(nextAngle, lastPointerAngle);
        const timestamp = performance.now();
        const elapsed = Math.max(timestamp - lastTimestamp, 1);
        const instantaneousVelocity = Math.max(
            -MAXIMUM_VELOCITY,
            Math.min(
                MAXIMUM_VELOCITY,
                (delta * DEGREES_PER_RADIAN) / elapsed
            )
        );

        rotation += delta * DEGREES_PER_RADIAN;
        velocity = velocity * 0.7 + instantaneousVelocity * 0.3;
        lastPointerAngle = nextAngle;
        lastTimestamp = timestamp;
        render();
    });

    vinyl.addEventListener("pointerup", endDrag);
    vinyl.addEventListener("pointercancel", endDrag);

    const layoutObserver = new ResizeObserver(positionVinylOnPlaylist);

    [playlistRow, spacer2, vinylContainer]
        .filter(Boolean)
        .forEach((element) => layoutObserver.observe(element));

    window.addEventListener("resize", positionVinylOnPlaylist);
    desktopMedia.addEventListener("change", () => {
        updateInteractivity();
        positionVinylOnPlaylist();
    });
    updateInteractivity();
    positionVinylOnPlaylist();
})();
