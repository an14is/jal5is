(() => {
    'use strict';

    const STORAGE_KEY = 'jal5is_studio_payload';
    const FAVORITE_KEY = 'jal5is_studio_favorite';
    const canvas = document.getElementById('artwork');
    const ctx = canvas.getContext('2d');
    const payload = readPayload();
    const sourceDefault = [payload.bookTitle, payload.chapterTitle, payload.pageNumber ? `ص ${payload.pageNumber}` : '']
        .filter(Boolean).join(' • ');
    const defaults = {
        theme: 'obsidian', light: true, grain: true, font: 'Amiri', fontSize: 40,
        lineHeight: 1.8, align: 'center', text: payload.text || 'قال أمير المؤمنين عليّ بن أبي طالب عليه السلام:\n«العِلْمُ وِرَاثَةٌ كَرِيمَةٌ، وَالأَدَبُ حُلَلٌ مُجَدَّدَةٌ، وَالفِكْرُ مِرْآةٌ صَافِيَةٌ».\n\nمن وصايا أمير المؤمنين عليه السلام في العلم والأدب.',
        glass: true, glassOpacity: 76, padding: 54, frame: 'geometric', ratio: 'portrait',
        quality: 1, emblem: true, source: true, sourceText: sourceDefault, stamp: true, stampOpacity: 58
    };
    let state = { ...defaults };
    let undoStack = [];
    let redoStack = [];
    let renderQueued = false;

    const themes = {
        obsidian: { bg: '#0A0C0F', accent: '#D6B46C', text: '#F3EBDD', muted: '#B7A989', glass: 'rgba(11,14,17,', edge: '#806638' },
        ivory: { bg: '#F4EFE6', accent: '#8F6F3E', text: '#332719', muted: '#806e58', glass: 'rgba(255,250,241,', edge: '#aa8958' },
        emerald: { bg: '#0A241E', accent: '#D6B46C', text: '#F1EADB', muted: '#b8c5b9', glass: 'rgba(7,34,28,', edge: '#6a9b7e' },
        lapis: { bg: '#0C1930', accent: '#D9B968', text: '#F1EEE5', muted: '#b8c1d1', glass: 'rgba(10,23,45,', edge: '#687a9a' }
    };
    const dimensions = {
        portrait: { width: 1080, height: 1350, label: '4:5 • 1080×1350 px' },
        story: { width: 1080, height: 1920, label: '9:16 • 1080×1920 px' },
        square: { width: 1080, height: 1080, label: '1:1 • 1080×1080 px' },
        wide: { width: 1920, height: 1080, label: '16:9 • 1920×1080 px' }
    };

    function readPayload() {
        try {
            const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            return value && typeof value === 'object' ? value : {};
        } catch (error) {
            console.warn('تعذر قراءة نص الحديث المحفوظ للاستوديو.', error);
            return {};
        }
    }

    function clone(value) { return JSON.parse(JSON.stringify(value)); }

    function remember() {
        pushSnapshot(clone(state));
    }

    function pushSnapshot(snapshot) {
        undoStack.push(snapshot);
        if (undoStack.length > 50) undoStack.shift();
        redoStack = [];
        updateHistoryButtons();
    }

    function updateHistoryButtons() {
        document.getElementById('undoButton').disabled = undoStack.length === 0;
        document.getElementById('redoButton').disabled = redoStack.length === 0;
    }

    function setValue(key, value, record = true) {
        if (state[key] === value) return;
        if (record) remember();
        state[key] = value;
        queueRender();
    }

    function applyState(next) {
        state = clone(next);
        syncControls();
        queueRender();
    }

    function queueRender() {
        if (renderQueued) return;
        renderQueued = true;
        requestAnimationFrame(() => {
            renderQueued = false;
            renderArtwork();
        });
    }

    function syncControls() {
        const mappings = {
            lightToggle: 'light', grainToggle: 'grain', fontFamily: 'font', fontSize: 'fontSize',
            lineHeight: 'lineHeight', hadithEditor: 'text', glassToggle: 'glass',
            glassOpacity: 'glassOpacity', padding: 'padding', frameStyle: 'frame', aspectRatio: 'ratio',
            emblemToggle: 'emblem', sourceToggle: 'source', sourceText: 'sourceText',
            stampToggle: 'stamp', stampOpacity: 'stampOpacity'
        };
        Object.entries(mappings).forEach(([id, key]) => {
            const el = document.getElementById(id);
            if (!el) return;
            if (el.type === 'checkbox') el.checked = !!state[key];
            else el.value = state[key];
        });
        document.querySelectorAll('[data-theme]').forEach(el => el.classList.toggle('selected', el.dataset.theme === state.theme));
        document.querySelectorAll('[data-align]').forEach(el => el.classList.toggle('selected', el.dataset.align === state.align));
        document.querySelectorAll('[data-quality]').forEach(el => el.classList.toggle('selected', Number(el.dataset.quality) === state.quality));
        document.getElementById('fontSizeValue').textContent = state.fontSize;
        document.getElementById('lineHeightValue').textContent = Number(state.lineHeight).toFixed(1);
        document.getElementById('glassOpacityValue').textContent = `${state.glassOpacity}%`;
        document.getElementById('paddingValue').textContent = state.padding;
        document.getElementById('stampOpacityValue').textContent = `${state.stampOpacity}%`;
        document.getElementById('dimensionPill').textContent = dimensions[state.ratio].label;
        document.querySelector('#downloadPng strong').textContent = `تنزيل PNG بدقة ${state.quality === 2 ? '2K' : 'HD'}`;
    }

    function wrappedLines(text, maxWidth, font) {
        ctx.font = font;
        const result = [];
        String(text).split(/\n/).forEach((paragraph, paragraphIndex) => {
            if (!paragraph.trim()) {
                result.push('');
                return;
            }
            let line = '';
            paragraph.trim().split(/\s+/).forEach(word => {
                const candidate = line ? `${line} ${word}` : word;
                if (line && ctx.measureText(candidate).width > maxWidth) {
                    result.push(line);
                    line = word;
                } else {
                    line = candidate;
                }
            });
            if (line) result.push(line);
            if (paragraphIndex < String(text).split(/\n/).length - 1) result.push('');
        });
        while (result[0] === '') result.shift();
        while (result[result.length - 1] === '') result.pop();
        return result;
    }

    function renderArtwork() {
        const dimension = dimensions[state.ratio];
        const scale = state.quality;
        const width = dimension.width, height = dimension.height;
        canvas.width = width * scale;
        canvas.height = height * scale;
        const theme = themes[state.theme] || themes.obsidian;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, width, height);
        paintAtmosphere(width, height, theme);

        const marginX = width * (state.ratio === 'wide' ? .12 : .09);
        const headerY = height * .09;
        const sourceY = height * .91;
        const usableTop = height * .22;
        const usableBottom = height * .78;
        const maxPanelWidth = width - marginX * 2;
        const sidePadding = Math.min(state.padding, maxPanelWidth * .12);
        const textMaxWidth = Math.max(180, maxPanelWidth - sidePadding * 2);
        let fontSize = Number(state.fontSize);
        let lines;
        let lineSpacing;
        let panelHeight;
        const availableHeight = usableBottom - usableTop;
        const minimumSize = 12;
        do {
            ctx.font = `${fontSize}px "${state.font}", serif`;
            lines = wrappedLines(state.text, textMaxWidth, ctx.font);
            lineSpacing = Math.max(fontSize * 1.25, fontSize * Number(state.lineHeight));
            panelHeight = lines.length * lineSpacing + sidePadding * 2;
            if (panelHeight <= availableHeight || fontSize <= minimumSize) break;
            fontSize -= 1;
        } while (fontSize > minimumSize);

        const panelWidth = maxPanelWidth;
        if (panelHeight > availableHeight) {
            lineSpacing = Math.min(lineSpacing, (availableHeight - sidePadding * 2) / lines.length);
            fontSize = Math.min(fontSize, lineSpacing / Number(state.lineHeight));
            ctx.font = `${fontSize}px "${state.font}", serif`;
            panelHeight = availableHeight;
        }
        const panelX = (width - panelWidth) / 2;
        const panelY = (usableTop + usableBottom - panelHeight) / 2;
        drawHeader(width, headerY, theme);
        drawGlass(panelX, panelY, panelWidth, panelHeight, theme);
        drawFrame(panelX, panelY, panelWidth, panelHeight, theme);

        const fullTextHeight = lines.length * lineSpacing;
        const textTop = panelY + (panelHeight - fullTextHeight) / 2 + fontSize * .82;
        ctx.font = `${fontSize}px "${state.font}", serif`;
        ctx.fillStyle = theme.text;
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = state.align;
        ctx.direction = 'rtl';
        const textX = state.align === 'right' ? width - marginX - sidePadding : width / 2;
        lines.forEach((line, index) => {
            if (line) ctx.fillText(line, textX, textTop + index * lineSpacing, textMaxWidth);
        });
        drawSource(width, sourceY, theme);
        drawStamp(width, height, theme);
        document.getElementById('dimensionPill').textContent = `${width * scale}×${height * scale} px • ${state.ratio === 'portrait' ? '4:5' : state.ratio === 'story' ? '9:16' : state.ratio === 'square' ? '1:1' : '16:9'}`;
    }

    function paintAtmosphere(width, height, theme) {
        const gradient = ctx.createLinearGradient(width * .1, 0, width * .85, height);
        gradient.addColorStop(0, theme.bg);
        gradient.addColorStop(.5, state.theme === 'ivory' ? '#eee5d7' : theme.bg);
        gradient.addColorStop(1, state.theme === 'obsidian' ? '#11151a' : theme.bg);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        if (state.light) {
            ctx.save();
            if (state.theme === 'ivory') {
                ctx.fillStyle = 'rgba(146,111,58,.075)';
                ctx.beginPath();
                ctx.moveTo(width * .42, 0); ctx.lineTo(width * .64, 0);
                ctx.lineTo(width * .94, height); ctx.lineTo(width * .68, height);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = 'rgba(143,111,62,.10)';
                ctx.lineWidth = width * .006;
                ctx.beginPath();
                ctx.moveTo(width * .35, height * .08); ctx.quadraticCurveTo(width * .5, -height * .06, width * .65, height * .08);
                ctx.lineTo(width * .65, height * .62); ctx.stroke();
            } else {
                const beam = ctx.createLinearGradient(width * .68, 0, width * .25, height);
                beam.addColorStop(0, state.theme === 'emerald' ? 'rgba(83,181,143,.15)' : 'rgba(218,185,112,.18)');
                beam.addColorStop(.55, state.theme === 'emerald' ? 'rgba(54,145,110,.04)' : 'rgba(218,185,112,.04)');
                beam.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = beam;
                ctx.beginPath(); ctx.moveTo(width * .54, 0); ctx.lineTo(width * .76, 0);
                ctx.lineTo(width * .42, height); ctx.lineTo(width * .08, height); ctx.closePath(); ctx.fill();
                if (state.theme === 'lapis') {
                    const glow = ctx.createRadialGradient(width / 2, height * .15, 2, width / 2, height * .15, width * .45);
                    glow.addColorStop(0, 'rgba(217,185,104,.16)'); glow.addColorStop(1, 'rgba(217,185,104,0)');
                    ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height * .65);
                }
            }
            ctx.restore();
        }
        if (state.grain) {
            let seed = 73;
            ctx.save();
            ctx.globalAlpha = state.theme === 'ivory' ? .11 : .07;
            ctx.fillStyle = state.theme === 'ivory' ? '#563f24' : '#eee0bd';
            const count = Math.min(1800, Math.floor(width * height / 1800));
            for (let i = 0; i < count; i++) {
                seed = (seed * 16807) % 2147483647;
                const x = seed / 2147483647 * width;
                seed = (seed * 16807) % 2147483647;
                const y = seed / 2147483647 * height;
                ctx.fillRect(x, y, 2, 2);
            }
            ctx.restore();
        }
    }

    function drawHeader(width, y, theme) {
        if (state.emblem) {
            const cx = width / 2, cy = y;
            ctx.save();
            ctx.strokeStyle = theme.accent;
            ctx.globalAlpha = .92;
            ctx.lineWidth = Math.max(2, width / 500);
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
                const angle = -Math.PI / 2 + i * Math.PI / 8;
                const radius = i % 2 === 0 ? width * .027 : width * .012;
                const x = cx + Math.cos(angle) * radius, yy = cy + Math.sin(angle) * radius;
                if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
            }
            ctx.closePath(); ctx.stroke();
            ctx.fillStyle = theme.accent; ctx.font = `${width * .018}px Amiri,serif`;
            ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
            ctx.fillText('ع', cx, cy + width * .001);
            ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = theme.accent;
        ctx.font = `700 ${width * .025}px "Amiri", serif`;
        ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
        ctx.fillText('خزانة علوم العترة', width / 2, y + width * .052);
        ctx.restore();
    }

    function drawGlass(x, y, width, height, theme) {
        if (!state.glass) return;
        ctx.save();
        const alpha = Math.max(.2, Math.min(.96, Number(state.glassOpacity) / 100));
        ctx.fillStyle = `${theme.glass}${alpha})`;
        ctx.shadowColor = '#0005'; ctx.shadowBlur = width * .025; ctx.shadowOffsetY = width * .012;
        roundRect(x, y, width, height, width * .018);
        ctx.fill();
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.strokeStyle = `${theme.edge}66`; ctx.lineWidth = Math.max(2, width * .0012); ctx.stroke();
        const gleam = ctx.createLinearGradient(x, y, x + width, y + height);
        gleam.addColorStop(0, '#ffffff16'); gleam.addColorStop(.4, '#ffffff00'); gleam.addColorStop(1, '#ffffff08');
        ctx.fillStyle = gleam; roundRect(x, y, width, height, width * .018); ctx.fill();
        ctx.restore();
    }

    function drawFrame(x, y, width, height, theme) {
        if (state.frame === 'none') return;
        ctx.save();
        const inset = width * .025;
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = state.frame === 'thin' ? .66 : .76;
        ctx.lineWidth = Math.max(2, width * .0014);
        ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
        if (state.frame === 'geometric') {
            ctx.globalAlpha = .95;
            ctx.lineWidth = Math.max(2, width * .002);
            const length = width * .055, offset = inset * 1.5;
            [[x + offset, y + offset, 1, 1], [x + width - offset, y + offset, -1, 1],
                [x + offset, y + height - offset, 1, -1], [x + width - offset, y + height - offset, -1, -1]]
                .forEach(([cx, cy, dx, dy]) => {
                    ctx.beginPath(); ctx.moveTo(cx + dx * length, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * length); ctx.stroke();
                    ctx.beginPath(); ctx.moveTo(cx + dx * length * .5, cy); ctx.lineTo(cx, cy + dy * length * .5); ctx.stroke();
                });
        }
        ctx.restore();
    }

    function drawSource(width, y, theme) {
        if (!state.source || !state.sourceText.trim()) return;
        const text = state.sourceText.trim();
        ctx.save();
        ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${width * .021}px "Noto Naskh Arabic", serif`;
        const pillWidth = Math.min(width * .8, ctx.measureText(text).width + width * .08);
        const pillHeight = width * .055, x = (width - pillWidth) / 2;
        ctx.fillStyle = `${theme.glass}${state.glass ? .72 : .32})`;
        roundRect(x, y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2); ctx.fill();
        ctx.strokeStyle = `${theme.accent}66`; ctx.lineWidth = Math.max(2, width * .001);
        roundRect(x, y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2); ctx.stroke();
        ctx.fillStyle = theme.muted;
        ctx.fillText(text, width / 2, y, pillWidth - width * .035);
        ctx.restore();
    }

    function drawStamp(width, height, theme) {
        if (!state.stamp) return;
        ctx.save();
        ctx.globalAlpha = Number(state.stampOpacity) / 100;
        ctx.fillStyle = theme.muted;
        ctx.font = `${width * .016}px Arial, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.direction = 'ltr';
        ctx.fillText('pathElya | Jali4s', width / 2, height * .965);
        ctx.restore();
    }

    function roundRect(x, y, width, height, radius) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, width, height, radius);
            return;
        }
        const r = Math.min(radius, width / 2, height / 2);
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + width, y, x + width, y + height, r);
        ctx.arcTo(x + width, y + height, x, y + height, r);
        ctx.arcTo(x, y + height, x, y, r);
        ctx.arcTo(x, y, x + width, y, r);
        ctx.closePath();
    }

    function attachControls() {
        document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
            document.querySelectorAll('[data-tab]').forEach(item => item.classList.toggle('active', item === button));
            document.querySelectorAll('[data-panel]').forEach(panel => panel.classList.toggle('active', panel.dataset.panel === button.dataset.tab));
        }));
        document.querySelectorAll('[data-theme]').forEach(button => button.addEventListener('click', () => {
            remember(); state.theme = button.dataset.theme; syncControls(); queueRender();
        }));
        document.querySelectorAll('[data-align]').forEach(button => button.addEventListener('click', () => {
            remember(); state.align = button.dataset.align; syncControls(); queueRender();
        }));
        document.querySelectorAll('[data-quality]').forEach(button => button.addEventListener('click', () => {
            remember(); state.quality = Number(button.dataset.quality); syncControls(); queueRender();
        }));
        const bindings = {
            lightToggle: ['light', 'checkbox'], grainToggle: ['grain', 'checkbox'],
            fontFamily: ['font', 'value'], fontSize: ['fontSize', 'number'], lineHeight: ['lineHeight', 'number'],
            hadithEditor: ['text', 'value'], glassToggle: ['glass', 'checkbox'],
            glassOpacity: ['glassOpacity', 'number'], padding: ['padding', 'number'],
            frameStyle: ['frame', 'value'], aspectRatio: ['ratio', 'value'],
            emblemToggle: ['emblem', 'checkbox'], sourceToggle: ['source', 'checkbox'],
            sourceText: ['sourceText', 'value'], stampToggle: ['stamp', 'checkbox'],
            stampOpacity: ['stampOpacity', 'number']
        };
        Object.entries(bindings).forEach(([id, [key, type]]) => {
            const element = document.getElementById(id);
            const eventName = element.type === 'range' || element.tagName === 'TEXTAREA' ? 'input' : 'change';
            let rangeStart = null;
            let editStart = null;
            if (element.type === 'range') {
                const beginRangeChange = () => { rangeStart = clone(state); };
                element.addEventListener('pointerdown', beginRangeChange);
                element.addEventListener('keydown', beginRangeChange);
            } else if (eventName === 'input') {
                element.addEventListener('focus', () => { editStart = clone(state); });
                element.addEventListener('change', () => {
                    if (editStart && editStart[key] !== state[key]) pushSnapshot(editStart);
                    editStart = null;
                });
            }
            element.addEventListener(eventName, () => {
                const next = type === 'checkbox' ? element.checked : type === 'number' ? Number(element.value) : element.value;
                if (eventName === 'change') remember();
                setValue(key, next, false);
                updateOutputs();
            });
            if (element.type === 'range') {
                element.addEventListener('change', () => {
                    if (rangeStart && rangeStart[key] !== state[key]) {
                        pushSnapshot(rangeStart);
                    }
                    rangeStart = null;
                });
            }
        });
        document.getElementById('undoButton').addEventListener('click', () => {
            if (!undoStack.length) return;
            redoStack.push(clone(state)); applyState(undoStack.pop()); updateHistoryButtons();
        });
        document.getElementById('redoButton').addEventListener('click', () => {
            if (!redoStack.length) return;
            undoStack.push(clone(state)); applyState(redoStack.pop()); updateHistoryButtons();
        });
        document.getElementById('resetButton').addEventListener('click', () => {
            remember(); applyState({ ...defaults });
        });
        document.getElementById('autoBalance').addEventListener('click', autoBalance);
        document.getElementById('backButton').addEventListener('click', returnToReader);
        document.getElementById('openExport').addEventListener('click', () => document.getElementById('exportSheet').showModal());
        document.getElementById('downloadPng').addEventListener('click', downloadPng);
        document.getElementById('shareDesign').addEventListener('click', shareDesign);
        document.getElementById('copyCitation').addEventListener('click', copyCitation);
        document.getElementById('saveFavorite').addEventListener('click', saveFavorite);
        window.addEventListener('resize', queueRender);
    }

    function updateOutputs() {
        document.getElementById('fontSizeValue').textContent = state.fontSize;
        document.getElementById('lineHeightValue').textContent = Number(state.lineHeight).toFixed(1);
        document.getElementById('glassOpacityValue').textContent = `${state.glassOpacity}%`;
        document.getElementById('paddingValue').textContent = state.padding;
        document.getElementById('stampOpacityValue').textContent = `${state.stampOpacity}%`;
    }

    function autoBalance() {
        remember();
        const count = [...state.text].length;
        const ratioFactor = { portrait: 1, story: .9, square: .85, wide: .82 }[state.ratio];
        state.fontSize = Math.max(24, Math.min(58, Math.round((58 - Math.max(0, count - 120) * .075) * ratioFactor)));
        state.lineHeight = count > 500 ? 1.62 : count > 260 ? 1.7 : 1.8;
        state.padding = count > 500 ? 38 : count > 250 ? 46 : 56;
        syncControls(); queueRender();
    }

    function returnToReader() {
        if (payload.returnUrl) {
            try {
                const target = new URL(payload.returnUrl, window.location.href);
                if (target.origin === window.location.origin) {
                    window.location.href = target.href;
                    return;
                }
            } catch (error) {
                console.warn('رابط العودة إلى القارئ غير صالح.', error);
            }
        }
        if (window.history.length > 1) window.history.back();
        else window.location.href = './index.html';
    }

    function exportBlob() {
        return new Promise((resolve, reject) => {
            canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('تعذر إنشاء ملف الصورة.')), 'image/png');
        });
    }

    async function downloadPng() {
        const button = document.getElementById('downloadPng');
        button.disabled = true;
        setStatus('جارٍ تجهيز ملف PNG…');
        try {
            const blob = await exportBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url; link.download = 'hadith-card-2k.png';
            document.body.appendChild(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            setStatus('تم تنزيل البطاقة بدقة عالية.');
        } catch (error) {
            setStatus(error.message || 'تعذر تصدير الصورة.');
        } finally {
            button.disabled = false;
        }
    }

    async function shareDesign() {
        try {
            const blob = await exportBlob();
            const file = new File([blob], 'hadith-card.png', { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: 'بطاقة حديث من استوديو العترة' });
            } else if (navigator.share) {
                await navigator.share({ title: 'بطاقة حديث من استوديو العترة', text: citationText() });
            } else {
                await downloadPng();
                setStatus('المشاركة غير مدعومة هنا؛ تم تنزيل الصورة بدلاً منها.');
                return;
            }
            setStatus('تم فتح خيارات المشاركة.');
        } catch (error) {
            if (error.name !== 'AbortError') setStatus(error.message || 'تعذرت مشاركة البطاقة.');
        }
    }

    function citationText() {
        const source = state.sourceText ? `\n\n📖 ${state.sourceText}` : '';
        return `${state.text}${source}\n\n✦ خزانة علوم العترة | pathElya | Jali4s`;
    }

    async function copyCitation() {
        try {
            await navigator.clipboard.writeText(citationText());
            setStatus('تم نسخ نص الحديث والتوثيق.');
        } catch (error) {
            setStatus('تعذر النسخ. تحقق من صلاحية الحافظة في المتصفح.');
        }
    }

    function setStatus(message) {
        document.getElementById('exportStatus').textContent = message;
    }

    function saveFavorite() {
        try {
            localStorage.setItem(FAVORITE_KEY, JSON.stringify(state));
            const button = document.getElementById('saveFavorite');
            button.innerHTML = '<i class="fa-solid fa-star"></i> تم حفظ النمط المفضل';
        } catch (error) {
            window.alert('تعذر حفظ النمط المفضل في هذا المتصفح.');
        }
    }

    syncControls();
    attachControls();
    updateHistoryButtons();
    document.fonts.ready.then(queueRender).catch(error => {
        console.warn('تعذر تحميل بعض الخطوط العربية؛ سيُستخدم الخط البديل.', error);
        queueRender();
    });
})();
