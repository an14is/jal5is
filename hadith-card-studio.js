(function () {
    'use strict';

    const THEMES = {
        obsidian: {
            name: 'أوبسيديان ومعمارية النور',
            background: '#080A0E',
            panel: 'rgba(15, 18, 21, 0.78)',
            border: '#D4AF62',
            narrator: '#E8C87A',
            text: '#FCF9F2',
            source: '#D6BD7A',
            dark: true
        },
        ivory: {
            name: 'العاج الملكي وظل القوس',
            background: '#F8F4EC',
            panel: 'rgba(255, 252, 245, 0.76)',
            border: '#B8924A',
            narrator: '#9C7633',
            text: '#1C1612',
            source: '#725629',
            dark: false
        },
        emerald: {
            name: 'الزمرد المقدّس والزجاج المصقول',
            background: '#0D3129',
            panel: 'rgba(5, 24, 20, 0.82)',
            border: '#D5B367',
            narrator: '#E8C87A',
            text: '#FAF5E8',
            source: '#E2C77E',
            dark: true
        }
    };
    const RATIOS = {
        '4:5': [1080, 1350],
        '9:16': [1080, 1920],
        '1:1': [1200, 1200],
        '16:9': [1920, 1080]
    };
    const FONTS = {
        Amiri: "'Amiri', serif",
        'Noto Naskh Arabic': "'Noto Naskh Arabic', 'Amiri', serif",
        Cairo: "'Cairo', sans-serif"
    };
    const state = {
        theme: 'obsidian',
        ratio: '4:5',
        font: 'Amiri',
        fontSize: 48,
        glass: true,
        showDetails: true,
        text: '',
        bookTitle: '',
        chapterTitle: '',
        pageNumber: ''
    };
    let modal;
    let canvas;
    let status;
    let renderTimer = 0;
    let returnFocus;

    function buildModal() {
        if (modal) return;
        const root = document.createElement('div');
        root.className = 'hcs-modal';
        root.innerHTML = `
            <div class="hcs-backdrop" data-close="true"></div>
            <section class="hcs-dialog" role="dialog" aria-modal="true" aria-labelledby="hcs-title">
                <header class="hcs-header">
                    <div>
                        <h2 class="hcs-heading" id="hcs-title">استوديو بطاقات الحديث</h2>
                        <p class="hcs-subheading">صياغة بصرية تليق بجلال النص</p>
                    </div>
                    <button class="hcs-close" type="button" data-close="true" aria-label="إغلاق">×</button>
                </header>
                <div class="hcs-layout">
                    <div class="hcs-preview-wrap">
                        <div class="hcs-canvas-frame">
                            <canvas class="hcs-canvas" aria-label="معاينة بطاقة الحديث"></canvas>
                        </div>
                    </div>
                    <div class="hcs-controls">
                        <div>
                            <span class="hcs-control-label">اختر الهوية البصرية</span>
                            <div class="hcs-theme-grid">
                                <button type="button" class="hcs-theme-card" data-theme="obsidian" aria-pressed="true">أوبسيديان ومعمارية النور</button>
                                <button type="button" class="hcs-theme-card" data-theme="ivory" aria-pressed="false">العاج الملكي وظل القوس</button>
                                <button type="button" class="hcs-theme-card" data-theme="emerald" aria-pressed="false">الزمرد المقدّس والزجاج المصقول</button>
                            </div>
                        </div>
                        <label>
                            <span class="hcs-control-label">أبعاد البطاقة</span>
                            <select class="hcs-select" data-control="ratio">
                                <option value="4:5">4:5 — منشور عمودي</option>
                                <option value="9:16">9:16 — قصة</option>
                                <option value="1:1">1:1 — مربع</option>
                                <option value="16:9">16:9 — أفقي</option>
                            </select>
                        </label>
                        <label>
                            <span class="hcs-control-label">الخط العربي</span>
                            <select class="hcs-select" data-control="font">
                                <option value="Amiri">Amiri — الأميري</option>
                                <option value="Noto Naskh Arabic">Noto Naskh Arabic — نسخ</option>
                                <option value="Cairo">Cairo — القاهرة</option>
                            </select>
                        </label>
                        <label>
                            <span class="hcs-control-label">حجم الخط <span class="hcs-range-value" data-font-value>48</span></span>
                            <input class="hcs-range" type="range" min="24" max="72" step="1" value="48" data-control="fontSize">
                        </label>
                        <div class="hcs-toggles">
                            <label class="hcs-toggle"><input type="checkbox" checked data-control="glass"> لوح زجاجي</label>
                            <label class="hcs-toggle"><input type="checkbox" checked data-control="details"> الباب والصفحة</label>
                        </div>
                        <details class="hcs-edit">
                            <summary>تحرير نص الحديث</summary>
                            <textarea class="hcs-textarea" dir="rtl" data-control="text" aria-label="تحرير نص الحديث"></textarea>
                        </details>
                        <div class="hcs-actions">
                            <button type="button" class="hcs-button hcs-button-primary" data-action="download">تنزيل البطاقة PNG</button>
                            <button type="button" class="hcs-button" data-action="share">مشاركة الصورة</button>
                            <button type="button" class="hcs-button" data-action="copy">نسخ النص والمصدر</button>
                        </div>
                        <p class="hcs-status" role="status" aria-live="polite"></p>
                    </div>
                </div>
            </section>`;
        document.body.appendChild(root);
        modal = root;
        canvas = root.querySelector('canvas');
        status = root.querySelector('.hcs-status');
        root.addEventListener('click', handleClick);
        root.addEventListener('change', handleControl);
        root.addEventListener('input', handleControl);
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && modal.classList.contains('is-open')) close();
        });
    }

    function setStatus(message) {
        if (status) status.textContent = message;
    }

    function handleClick(event) {
        const closeTarget = event.target.closest('[data-close="true"]');
        if (closeTarget) {
            close();
            return;
        }
        const themeButton = event.target.closest('[data-theme]');
        if (themeButton) {
            state.theme = themeButton.dataset.theme;
            modal.querySelectorAll('[data-theme]').forEach(button => {
                button.setAttribute('aria-pressed', String(button === themeButton));
            });
            scheduleRender();
            return;
        }
        const action = event.target.closest('[data-action]')?.dataset.action;
        if (action === 'download') downloadCard();
        else if (action === 'share') shareCard();
        else if (action === 'copy') copyWithSource();
    }

    function handleControl(event) {
        const control = event.target.dataset.control;
        if (!control) return;
        if (control === 'ratio') state.ratio = event.target.value;
        else if (control === 'font') state.font = event.target.value;
        else if (control === 'fontSize') {
            state.fontSize = Number(event.target.value) || 48;
            modal.querySelector('[data-font-value]').textContent = String(state.fontSize);
        } else if (control === 'glass') state.glass = event.target.checked;
        else if (control === 'details') state.showDetails = event.target.checked;
        else if (control === 'text') state.text = event.target.value;
        scheduleRender();
    }

    function scheduleRender() {
        clearTimeout(renderTimer);
        renderTimer = window.setTimeout(() => {
            renderCard().catch(error => {
                console.error('[HadithCardStudio] Render failed', error);
                setStatus('تعذّر رسم البطاقة. حاول مجدداً.');
            });
        }, 45);
    }

    function close() {
        if (!modal) return;
        modal.classList.remove('is-open');
        document.body.classList.remove('hcs-open');
        if (returnFocus?.isConnected) returnFocus.focus();
    }

    function open(data = {}) {
        buildModal();
        returnFocus = document.activeElement;
        state.text = String(data.text || '');
        state.bookTitle = String(data.bookTitle || 'مصدر الحديث');
        state.chapterTitle = String(data.chapterTitle || '');
        state.pageNumber = String(data.pageNumber || '');
        modal.querySelector('[data-control="text"]').value = state.text;
        setStatus('');
        modal.classList.add('is-open');
        document.body.classList.add('hcs-open');
        modal.querySelector('[data-control="ratio"]').value = state.ratio;
        modal.querySelector('[data-control="font"]').value = state.font;
        modal.querySelector('[data-control="fontSize"]').value = String(state.fontSize);
        modal.querySelector('[data-control="glass"]').checked = state.glass;
        modal.querySelector('[data-control="details"]').checked = state.showDetails;
        modal.querySelector('[data-font-value]').textContent = String(state.fontSize);
        modal.querySelectorAll('[data-theme]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.theme === state.theme));
        });
        modal.querySelector('.hcs-close').focus();
        renderCard().catch(error => {
            console.error('[HadithCardStudio] Render failed', error);
            setStatus('تعذّر رسم البطاقة. حاول مجدداً.');
        });
    }

    function roundedRect(ctx, x, y, width, height, radius) {
        const r = Math.min(radius, width / 2, height / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + width, y, x + width, y + height, r);
        ctx.arcTo(x + width, y + height, x, y + height, r);
        ctx.arcTo(x, y + height, x, y, r);
        ctx.arcTo(x, y, x + width, y, r);
        ctx.closePath();
    }

    function drawStar(ctx, x, y, radius, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 8);
        ctx.beginPath();
        for (let i = 0; i < 16; i += 1) {
            const r = i % 2 === 0 ? radius : radius * .43;
            const angle = (Math.PI * 2 * i) / 16 - Math.PI / 2;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.5, radius * .065);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, radius * .16, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    function drawArch(ctx, width, height, theme) {
        const color = theme.border;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = theme.dark ? .14 : .22;
        ctx.lineWidth = Math.max(1, width * .001);
        const center = width / 2;
        const base = height * .76;
        [width * .34, width * .4, width * .46].forEach((radius, index) => {
            ctx.beginPath();
            ctx.moveTo(center - radius, base);
            ctx.lineTo(center - radius, height * .36);
            ctx.quadraticCurveTo(center - radius, height * .18, center, height * .18);
            ctx.quadraticCurveTo(center + radius, height * .18, center + radius, height * .36);
            ctx.lineTo(center + radius, base);
            ctx.stroke();
            if (index === 0) {
                ctx.beginPath();
                ctx.moveTo(center - radius * .78, base);
                ctx.lineTo(center - radius * .78, height * .37);
                ctx.quadraticCurveTo(center, height * .05, center + radius * .78, height * .37);
                ctx.lineTo(center + radius * .78, base);
                ctx.stroke();
            }
        });
        ctx.restore();
    }

    function drawMandala(ctx, width, height, theme) {
        const x = width / 2;
        const y = height * .55;
        const radius = Math.min(width, height) * .21;
        ctx.save();
        ctx.translate(x, y);
        ctx.strokeStyle = theme.border;
        ctx.globalAlpha = .055;
        ctx.lineWidth = Math.max(1, width * .0012);
        for (let ring = 1; ring <= 3; ring += 1) {
            ctx.beginPath();
            ctx.arc(0, 0, radius * ring / 3, 0, Math.PI * 2);
            ctx.stroke();
        }
        for (let i = 0; i < 16; i += 1) {
            ctx.save();
            ctx.rotate((Math.PI * 2 * i) / 16);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(radius * .55, -radius * .13, 0, -radius);
            ctx.quadraticCurveTo(-radius * .55, -radius * .13, 0, 0);
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    function drawBackground(ctx, width, height, theme) {
        if (state.theme === 'emerald') {
            const gradient = ctx.createLinearGradient(0, 0, width * .8, height);
            gradient.addColorStop(0, '#0D3129');
            gradient.addColorStop(1, '#051411');
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = theme.background;
        }
        ctx.fillRect(0, 0, width, height);
        if (state.theme === 'obsidian') {
            const beam = ctx.createLinearGradient(0, height * .05, width, height * .6);
            beam.addColorStop(0, 'rgba(232, 200, 122, 0)');
            beam.addColorStop(.48, 'rgba(232, 200, 122, .065)');
            beam.addColorStop(.57, 'rgba(255, 234, 184, .13)');
            beam.addColorStop(.66, 'rgba(232, 200, 122, .035)');
            beam.addColorStop(1, 'rgba(232, 200, 122, 0)');
            ctx.save();
            ctx.translate(width * .08, 0);
            ctx.rotate(-.27);
            ctx.fillStyle = beam;
            ctx.fillRect(-width * .2, -height * .15, width * 1.4, height * 1.35);
            ctx.restore();
            drawArch(ctx, width, height, theme);
        } else if (state.theme === 'ivory') {
            const sun = ctx.createLinearGradient(0, 0, width, height);
            sun.addColorStop(0, 'rgba(255, 255, 255, .7)');
            sun.addColorStop(.38, 'rgba(223, 205, 167, .18)');
            sun.addColorStop(1, 'rgba(120, 93, 48, .05)');
            ctx.fillStyle = sun;
            ctx.fillRect(0, 0, width, height);
            ctx.save();
            ctx.translate(width * .7, height * .1);
            ctx.rotate(-.46);
            ctx.fillStyle = 'rgba(106, 83, 48, .075)';
            ctx.fillRect(-width * .12, 0, width * .25, height * 1.2);
            ctx.fillRect(width * .2, 0, width * .1, height * 1.2);
            ctx.restore();
            drawArch(ctx, width, height, theme);
            ctx.save();
            ctx.strokeStyle = theme.border;
            ctx.globalAlpha = .75;
            ctx.lineWidth = Math.max(1.2, width * .0012);
            ctx.strokeRect(width * .035, height * .025, width * .93, height * .95);
            ctx.globalAlpha = .44;
            ctx.strokeRect(width * .047, height * .037, width * .906, height * .926);
            ctx.restore();
        } else {
            drawMandala(ctx, width, height, theme);
            let seed = 7319;
            const random = () => {
                seed = (seed * 16807) % 2147483647;
                return (seed - 1) / 2147483646;
            };
            ctx.save();
            for (let i = 0; i < Math.floor(width * height / 40000); i += 1) {
                ctx.globalAlpha = .14 + random() * .42;
                ctx.fillStyle = theme.border;
                ctx.beginPath();
                ctx.arc(random() * width, random() * height, .8 + random() * 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        if (state.theme !== 'ivory') {
            ctx.save();
            ctx.strokeStyle = theme.border;
            ctx.globalAlpha = .3;
            ctx.lineWidth = Math.max(1.2, width * .0012);
            ctx.strokeRect(width * .035, height * .025, width * .93, height * .95);
            ctx.restore();
        }
    }

    function prepareText(text) {
        const normalized = String(text || '').replace(/\r\n?/g, '\n').trim();
        const firstColon = normalized.search(/[:：]/);
        if (firstColon > 0 && firstColon <= 100 && !normalized.slice(0, firstColon).includes('\n')) {
            return {
                narrator: normalized.slice(0, firstColon).trim(),
                body: normalized.slice(firstColon + 1).trim()
            };
        }
        return { narrator: '', body: normalized };
    }

    function wrapText(ctx, text, maxWidth) {
        const lines = [];
        String(text || '').split('\n').forEach(paragraph => {
            const words = paragraph.split(/\s+/).filter(Boolean);
            if (!words.length) {
                lines.push('');
                return;
            }
            let line = '';
            words.forEach(word => {
                const candidate = line ? `${line} ${word}` : word;
                if (line && ctx.measureText(candidate).width > maxWidth) {
                    lines.push(line);
                    line = word;
                } else if (!line && ctx.measureText(word).width > maxWidth) {
                    let fragment = '';
                    Array.from(word).forEach(char => {
                        const attempt = fragment + char;
                        if (fragment && ctx.measureText(attempt).width > maxWidth) {
                            lines.push(fragment);
                            fragment = char;
                        } else fragment = attempt;
                    });
                    line = fragment;
                } else {
                    line = candidate;
                }
            });
            if (line) lines.push(line);
        });
        return lines.length ? lines : [''];
    }

    function drawRules(ctx, x, y, width, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = .8;
        ctx.lineWidth = Math.max(1, width * .001);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + width, y);
        ctx.stroke();
        ctx.restore();
    }

    async function renderCard() {
        if (!canvas) return;
        if (document.fonts?.ready) await document.fonts.ready;
        const [width, height] = RATIOS[state.ratio] || RATIOS['4:5'];
        canvas.width = width;
        canvas.height = height;
        canvas.style.aspectRatio = `${width} / ${height}`;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');
        const theme = THEMES[state.theme] || THEMES.obsidian;
        ctx.clearRect(0, 0, width, height);
        drawBackground(ctx, width, height, theme);

        const margin = width * .105;
        const contentWidth = width - margin * 2;
        if (state.glass) {
            const panelX = width * .065;
            const panelY = height * .205;
            const panelWidth = width * .87;
            const panelHeight = height * .59;
            roundedRect(ctx, panelX, panelY, panelWidth, panelHeight, width * .035);
            ctx.save();
            ctx.shadowColor = `${theme.border}55`;
            ctx.shadowBlur = width * .03;
            ctx.fillStyle = theme.panel;
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = theme.border;
            ctx.globalAlpha = .8;
            ctx.lineWidth = Math.max(1.5, width * .002);
            ctx.stroke();
            ctx.globalAlpha = .42;
            ctx.lineWidth = Math.max(1, width * .0009);
            roundedRect(ctx, panelX + width * .008, panelY + height * .006, panelWidth - width * .016, panelHeight - height * .012, width * .029);
            ctx.stroke();
            ctx.restore();
        }

        const titleY = height * .115;
        drawStar(ctx, width / 2, height * .064, width * .021, theme.border);
        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.source;
        ctx.font = `600 ${Math.max(18, width * .021)}px ${FONTS[state.font]}`;
        ctx.fillText('خزانة علوم العترة', width / 2, titleY);
        drawRules(ctx, width * .35, height * .145, width * .3, theme.border);

        const { narrator, body } = prepareText(state.text);
        const narratorFont = Math.max(20, width * .026);
        const bodyTop = height * .285;
        const sourceY = height * .855;
        const availableHeight = Math.max(80, sourceY - bodyTop - height * .055);
        let bodyFontSize = Math.max(8, state.fontSize * width / 1080);
        let bodyLineHeight = bodyFontSize * 1.72;
        let narratorLines = [];
        let bodyLines = [];
        let narratorLineHeight = narratorFont * 1.6;
        let narratorHeight = 0;
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.font = `700 ${narratorFont}px ${FONTS[state.font]}`;
        narratorLines = narrator ? wrapText(ctx, narrator, contentWidth * .86) : [];
        narratorHeight = narratorLines.length ? narratorLines.length * narratorLineHeight + height * .025 : 0;
        for (let attempt = 0; attempt < 48; attempt += 1) {
            bodyLineHeight = Math.max(bodyFontSize * 1.5, .15);
            ctx.font = `400 ${bodyFontSize}px ${FONTS[state.font]}`;
            bodyLines = wrapText(ctx, body, contentWidth);
            const heightNeeded = bodyLines.length * bodyLineHeight + narratorHeight;
            if (heightNeeded <= availableHeight) break;
            if (bodyFontSize <= .1) {
                bodyLineHeight = Math.max(.08, (availableHeight - narratorHeight) / bodyLines.length);
                break;
            }
            bodyFontSize = Math.max(.1, bodyFontSize * Math.min(.88, availableHeight / heightNeeded * .94));
        }
        let currentY = bodyTop;
        if (narratorLines.length) {
            ctx.font = `700 ${narratorFont}px ${FONTS[state.font]}`;
            ctx.fillStyle = theme.narrator;
            const labelWidth = Math.min(contentWidth * .24, width * .13);
            const center = width / 2;
            const measured = Math.min(contentWidth * .65, Math.max(...narratorLines.map(line => ctx.measureText(line).width)));
            drawRules(ctx, margin, currentY, Math.max(0, center - measured / 2 - labelWidth * .65 - margin), theme.border);
            drawRules(ctx, center + measured / 2 + labelWidth * .65, currentY, Math.max(0, width - margin - (center + measured / 2 + labelWidth * .65)), theme.border);
            narratorLines.forEach(line => {
                ctx.fillText(line, center, currentY + narratorLineHeight * .5, contentWidth * .86);
                currentY += narratorLineHeight;
            });
            currentY += height * .025;
        }

        ctx.font = `400 ${bodyFontSize}px ${FONTS[state.font]}`;
        ctx.fillStyle = theme.text;
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.textBaseline = 'middle';
        for (const line of bodyLines) {
            if (currentY + bodyLineHeight > sourceY - height * .035) break;
            ctx.fillText(line, width - margin, currentY + bodyLineHeight / 2, contentWidth);
            currentY += bodyLineHeight;
        }

        if (state.showDetails) {
            const sourceParts = [state.bookTitle || 'مصدر الحديث'];
            if (state.chapterTitle) sourceParts.push(state.chapterTitle);
            if (state.pageNumber) sourceParts.push(`ص ${state.pageNumber}`);
            const source = sourceParts.join(' • ');
            const sourceFont = Math.max(13, width * .017);
            ctx.font = `600 ${sourceFont}px ${FONTS[state.font]}`;
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            const pillTextWidth = Math.min(contentWidth, ctx.measureText(source).width);
            const pillWidth = Math.min(width * .82, pillTextWidth + width * .08);
            const pillHeight = sourceFont * 2.5;
            const pillX = (width - pillWidth) / 2;
            const pillY = sourceY - pillHeight / 2;
            roundedRect(ctx, pillX, pillY, pillWidth, pillHeight, pillHeight / 2);
            ctx.strokeStyle = theme.border;
            ctx.lineWidth = Math.max(1, width * .0014);
            ctx.globalAlpha = .82;
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.fillStyle = theme.source;
            ctx.textBaseline = 'middle';
            ctx.fillText(source, width / 2, sourceY, pillWidth - width * .035);
        }

        ctx.save();
        ctx.direction = 'ltr';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.source;
        ctx.font = `500 ${Math.max(12, width * .014)}px ${FONTS.Cairo}`;
        ctx.globalAlpha = .83;
        ctx.fillText('pathElya | Jali4s', width / 2, height * .958);
        ctx.restore();
        setStatus('');
    }

    function copyText() {
        const citation = [state.text, '', `المصدر: ${state.bookTitle || 'مصدر الحديث'}`];
        if (state.chapterTitle) citation.push(`الباب: ${state.chapterTitle}`);
        if (state.pageNumber) citation.push(`الصفحة: ${state.pageNumber}`);
        return citation.join('\n');
    }

    async function copyWithSource() {
        const text = copyText();
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                const temporary = document.createElement('textarea');
                temporary.value = text;
                temporary.style.position = 'fixed';
                temporary.style.opacity = '0';
                document.body.appendChild(temporary);
                temporary.select();
                const copied = document.execCommand('copy');
                temporary.remove();
                if (!copied) throw new Error('Clipboard copy was rejected');
            }
            setStatus('نُسخ النص مع مصدره.');
        } catch (error) {
            console.error('[HadithCardStudio] Copy failed', error);
            setStatus('تعذّر النسخ. تحقق من صلاحية الحافظة.');
        }
    }

    function canvasBlob() {
        return new Promise((resolve, reject) => {
            if (typeof canvas.toBlob !== 'function') {
                try {
                    const dataUrl = canvas.toDataURL('image/png');
                    fetch(dataUrl).then(response => response.blob()).then(resolve, reject);
                } catch (error) {
                    reject(error);
                }
                return;
            }
            canvas.toBlob(blob => {
                if (blob) resolve(blob);
                else {
                    try {
                        const dataUrl = canvas.toDataURL('image/png');
                        fetch(dataUrl).then(response => response.blob()).then(resolve, reject);
                    } catch (error) {
                        reject(error);
                    }
                }
            }, 'image/png');
        });
    }

    async function downloadCard() {
        try {
            const blob = await canvasBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'hadith-card.png';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1500);
            setStatus('أصبحت البطاقة جاهزة للتنزيل.');
        } catch (error) {
            console.error('[HadithCardStudio] Download failed', error);
            setStatus('تعذّر تنزيل الصورة على هذا الجهاز.');
        }
    }

    async function shareCard() {
        if (typeof navigator.share !== 'function') {
            setStatus('مشاركة الصور غير متاحة في هذا المتصفح.');
            return;
        }
        try {
            const blob = await canvasBlob();
            const file = new File([blob], 'hadith-card.png', { type: 'image/png' });
            if (navigator.canShare && !navigator.canShare({ files: [file] })) {
                setStatus('مشاركة الصور غير مدعومة في هذا المتصفح.');
                return;
            }
            await navigator.share({ files: [file], title: 'بطاقة حديث', text: state.bookTitle });
            setStatus('تم فتح خيارات المشاركة.');
        } catch (error) {
            if (error.name === 'AbortError') return;
            console.error('[HadithCardStudio] Share failed', error);
            setStatus('تعذّرت مشاركة الصورة.');
        }
    }

    window.HadithCardStudio = Object.freeze({ open, close });
})();
