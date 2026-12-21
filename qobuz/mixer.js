(() => {
    async function initialiseMixer(root) {
        const art = root.querySelector('.art');
        const response = await fetch('mixer.svg');

        if (!response.ok) {
            throw new Error('mixer.svg indisponible');
        }

        const xml = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');

        if (xml.documentElement.localName !== 'svg') {
            throw new Error('SVG invalide');
        }

        const svg = document.importNode(xml.documentElement, true);
        const playlistName = root.dataset.playlistName;
        const modelLabel = svg.querySelector('#text231');

        if (modelLabel && playlistName) {
            modelLabel.textContent = playlistName;
            modelLabel.setAttribute('aria-label', playlistName);
            modelLabel.setAttribute('font-family', "'Helvetica Neue Italic', 'Helvetica Neue', Arial, Helvetica, 'Liberation Sans', sans-serif");
            modelLabel.setAttribute('font-style', 'italic');
            modelLabel.setAttribute('font-weight', '400');
            modelLabel.setAttribute('font-size', playlistName.length > 14 ? '15px' : '17px');
        }

        const warmthLabel = svg.querySelector('#tspan9');
        if (warmthLabel) warmthLabel.textContent = 'BLUE LIGHT';

        art.append(svg);

        const find = selector => root.querySelector(selector);
        const frame = find('iframe');
        const url = frame.src;
        const openPlaylist = find('[data-key="open"]');

        if (playlistName) {
            find('.console').setAttribute('aria-label', `Lecteur ASM-Mixer : ${playlistName}`);
            frame.title = `Playlist Qobuz : ${playlistName}`;
            openPlaylist.setAttribute('aria-label', `Ouvrir la playlist ${playlistName} dans un nouvel onglet`);
        }

        const [light, color, contrast] = root.querySelectorAll('input');
        const dials = [
            {
                control: color,
                rotor: find('#color-rotor'),
                center: { x: 442, y: 522 },
                radius: 32,
                renderedAngle: 0,
                targetAngle: 0,
                frame: null
            },
            {
                control: contrast,
                rotor: find('#contrast-rotor'),
                center: { x: 555, y: 522 },
                radius: 32,
                renderedAngle: 0,
                targetAngle: 0,
                frame: null
            }
        ];

        const resize = () => {
            const viewport = frame.parentElement.getBoundingClientRect();
            const scale = Math.min(viewport.width / 500, viewport.height / 290);

            /*
             * Qobuz adapte son interface à la taille réelle de son iframe.
             * On conserve donc son canevas 500 × 290 px, puis on le réduit
             * entièrement dans l'écran du mixer, quelle que soit la largeur.
             */
            frame.style.width = '500px';
            frame.style.height = '290px';
            frame.style.transform = `scale(${scale})`;
        };

        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(root);
        resizeObserver.observe(frame.parentElement);
        window.visualViewport?.addEventListener('resize', resize);
        window.addEventListener('orientationchange', resize);
        resize();

        function valueToAngle(control) {
            return 270 * (control.value - control.min) / (control.max - control.min) - 135;
        }

        function drawDial(dial, immediate = false) {
            dial.targetAngle = valueToAngle(dial.control);

            if (immediate) {
                dial.renderedAngle = dial.targetAngle;
                dial.rotor.setAttribute('transform', `rotate(${dial.renderedAngle} 34 34)`);
                return;
            }

            if (dial.frame) return;

            const animate = () => {
                const distance = dial.targetAngle - dial.renderedAngle;
                dial.renderedAngle += distance * 0.42;

                if (Math.abs(distance) < 0.08) {
                    dial.renderedAngle = dial.targetAngle;
                }

                dial.rotor.setAttribute('transform', `rotate(${dial.renderedAngle} 34 34)`);

                if (dial.renderedAngle === dial.targetAngle) {
                    dial.frame = null;
                } else {
                    dial.frame = requestAnimationFrame(animate);
                }
            };

            dial.frame = requestAnimationFrame(animate);
        }

        function update(immediate = false) {
            const y = 187 + 210 * (120 - Number(light.value)) / 80;
            find('#fader-handle').setAttribute('transform', `translate(48 ${y})`);
            light.style.top = `${y / 623 * 100}%`;

            for (const dial of dials) {
                drawDial(dial, immediate);
            }

            light.setAttribute('aria-valuetext', `${light.value} %`);
            color.setAttribute('aria-valuetext', `${color.value} % de désaturation`);
            contrast.setAttribute('aria-valuetext', `${contrast.value} % de filtre anti-lumière bleue`);

            const saturation = 100 - Number(color.value);
            const blueLightFilter = Number(contrast.value) / 100;
            const sepia = blueLightFilter * 100;
            const hueShift = blueLightFilter * 4;
            const blueLightSaturation = 100 + blueLightFilter * 20;
            const filteredBrightness = 100 + blueLightFilter * 10;
            frame.style.filter = `brightness(${light.value}%) sepia(${sepia}%) hue-rotate(${hueShift}deg) saturate(${blueLightSaturation}%) saturate(${saturation}%) brightness(${filteredBrightness}%)`;
        }

        light.addEventListener('input', update);
        let faderDrag = null;

        light.addEventListener('pointerdown', event => {
            if (!event.isPrimary || event.button !== 0) return;

            const box = root.getBoundingClientRect();
            const y = (event.clientY - box.top) * 623 / box.height;
            const handleTop = 187 + 210 * (120 - Number(light.value)) / 80;

            // Ne déclenche le réglage que depuis le rectangle du sélecteur.
            if (y < handleTop || y > handleTop + 60) return;

            event.preventDefault();
            light.focus({ preventScroll: true });
            light.setPointerCapture(event.pointerId);
            faderDrag = { y: event.clientY, value: Number(light.value), id: event.pointerId };
        });

        light.addEventListener('pointermove', event => {
            if (!faderDrag || faderDrag.id !== event.pointerId) return;

            const delta = (faderDrag.y - event.clientY) * 623 / root.getBoundingClientRect().height / 210;
            light.value = faderDrag.value + delta * (light.max - light.min);
            update();
        });

        light.addEventListener('lostpointercapture', () => { faderDrag = null; });

        function pointOnDial(dial, event) {
            const box = root.getBoundingClientRect();
            const scaleX = box.width / 650;
            const centerX = box.left + dial.center.x * scaleX;
            const centerY = box.top + dial.center.y * box.height / 623;
            const x = event.clientX - centerX;
            const y = event.clientY - centerY;
            const distance = Math.hypot(x, y);

            return {
                angle: distance > 5 * scaleX ? Math.atan2(y, x) * 180 / Math.PI : null,
                inside: distance <= dial.radius * scaleX
            };
        }

        function normalizeAngle(angle) {
            return ((angle + 180) % 360 + 360) % 360 - 180;
        }

        for (const dial of dials) {
            const { control } = dial;
            let drag = null;
            control.addEventListener('input', update);

            control.addEventListener('pointerdown', event => {
                if (!event.isPrimary || event.button !== 0) return;

                const point = pointOnDial(dial, event);
                if (!point.inside) return;

                event.preventDefault();
                control.focus({ preventScroll: true });
                control.setPointerCapture(event.pointerId);
                drag = { id: event.pointerId, lastAngle: point.angle };
                control.classList.add('is-turning');
            });

            control.addEventListener('pointermove', event => {
                if (!drag || drag.id !== event.pointerId) return;

                const point = pointOnDial(dial, event);
                if (!point.inside || point.angle === null) {
                    drag.lastAngle = null;
                    return;
                }

                if (drag.lastAngle !== null) {
                    const angularDelta = normalizeAngle(point.angle - drag.lastAngle);
                    const valueDelta = angularDelta / 270 * (control.max - control.min);
                    control.value = Number(control.value) + valueDelta;
                }

                drag.lastAngle = point.angle;
                update();
            });

            const endDialDrag = () => {
                drag = null;
                control.classList.remove('is-turning');
            };
            control.addEventListener('lostpointercapture', endDialDrag);
            control.addEventListener('pointercancel', endDialDrag);
        }

        const touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)');
        const setTouchControlAvailability = () => {
            light.disabled = touchOnly.matches;
            color.disabled = touchOnly.matches;
            contrast.disabled = touchOnly.matches;
        };
        touchOnly.addEventListener('change', setTouchControlAvailability);
        setTouchControlAvailability();

        find('[data-key="reset"]').addEventListener('click', () => {
            light.value = 100;
            color.value = contrast.value = 0;
            update();
        });

        find('[data-key="power"]').addEventListener('click', event => {
            const off = root.classList.toggle('off');
            event.currentTarget.setAttribute('aria-pressed', String(!off));
            frame.src = off ? 'about:blank' : url;
        });

        for (const key of root.querySelectorAll('[data-key]')) {
            const cap = find(`#${key.dataset.key}-cap`);
            let timer;
            let when = 0;
            const down = () => {
                clearTimeout(timer);
                when = performance.now();
                cap.classList.add('pressed');
            };
            const up = () => {
                clearTimeout(timer);
                timer = setTimeout(() => cap.classList.remove('pressed'), Math.max(0, 96 - performance.now() + when));
            };

            key.addEventListener('pointerdown', event => {
                if (event.button === 0) down();
            });
            key.addEventListener('keydown', event => {
                if (!event.repeat && (event.key === 'Enter' || (event.key === ' ' && key.tagName === 'BUTTON'))) down();
            });
            key.addEventListener('keyup', up);
            key.addEventListener('blur', up);
            for (const eventName of ['pointerup', 'pointercancel', 'blur']) {
                window.addEventListener(eventName, up, true);
            }
        }

        update(true);
    }

    for (const mixer of document.querySelectorAll('.asm-mixer')) {
        initialiseMixer(mixer).catch(error => {
            console.error('Impossible de charger le lecteur ASM-Mixer.', error);
        });
    }
})();
