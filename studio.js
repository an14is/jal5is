(() => {
    'use strict';

    const STORAGE_KEY = 'jal5is_studio_payload';
    const FAVORITE_KEY = 'jal5is_studio_favorite';
    const PRESETS_KEY = 'jal5is_studio_presets';
    const STYLE_KEY = 'jal5is_studio_style';
    const canvas = document.getElementById('artwork');
    const ctx = canvas.getContext('2d');
    const payload = readPayload();
    const sourceDefault = [payload.bookTitle, payload.chapterTitle, payload.pageNumber ? `ص ${payload.pageNumber}` : '']
        .filter(Boolean).join(' • ');
    const defaults = {
        theme: 'obsidian', light: true, grain: true, font: 'Amiri', fontSize: 64,
        lineHeight: 2.15, align: 'center', text: payload.text || 'قال أمير المؤمنين عليّ بن أبي طالب عليه السلام:\n«العِلْمُ وِرَاثَةٌ كَرِيمَةٌ، وَالأَدَبُ حُلَلٌ مُجَدَّدَةٌ، وَالفِكْرُ مِرْآةٌ صَافِيَةٌ».\n\nمن وصايا أمير المؤمنين عليه السلام في العلم والأدب.',
        glass: true, glassOpacity: 76, padding: 54, frame: 'geometric', ratio: 'portrait',
        quality: 1, emblem: true, source: true, sourceText: sourceDefault,
        honorifics: true, splitIsnad: true, carousel: true, layout: 'glass', slide: 0
    };
    let state = { ...defaults };
    let undoStack = [];
    let redoStack = [];
    let renderQueued = false;
    let diacriticsOriginalText = null;

    const themes = {
        obsidian: { bg: '#0A0C0F', accent: '#D6B46C', text: '#F3EBDD', muted: '#B7A989', glass: 'rgba(11,14,17,', edge: '#806638' },
        ivory: { bg: '#F4EFE6', accent: '#8F6F3E', text: '#332719', muted: '#806e58', glass: 'rgba(255,250,241,', edge: '#aa8958' },
        emerald: { bg: '#071F19', accent: '#D6B46C', text: '#F1EADB', muted: '#b8c5b9', glass: 'rgba(7,31,25,', edge: '#6a9b7e' },
        lapis: { bg: '#0C1930', accent: '#D9B968', text: '#F1EEE5', muted: '#b8c1d1', glass: 'rgba(10,23,45,', edge: '#687a9a' },
        burgundy: { bg: '#240B12', accent: '#D7B978', text: '#F4EBDD', muted: '#c9b99b', glass: 'rgba(36,11,18,', edge: '#9b6755' },
        najaf: { bg: '#091124', accent: '#DCC58A', text: '#F1EEE5', muted: '#c8c5bb', glass: 'rgba(9,17,36,', edge: '#71809b' },
        pearl: { bg: '#F5F4F0', accent: '#8D6945', text: '#30291f', muted: '#6f6252', glass: 'rgba(255,255,252,', edge: '#9b7957' },
        damascus: { bg: '#1A120C', accent: '#D6A66A', text: '#F3E7D2', muted: '#c5ad8c', glass: 'rgba(26,18,12,', edge: '#9a623d' },
        turquoise: { bg: '#07262B', accent: '#E5C878', text: '#F5F0E3', muted: '#c2d0c9', glass: 'rgba(7,38,43,', edge: '#5b9b91' },
        mushaf: { bg: '#0B1526', accent: '#D9B968', text: '#F2E8D3', muted: '#c6b994', glass: 'rgba(11,21,38,', edge: '#9a7841' },
        sand: { bg: '#EAE1D3', accent: '#8A5A14', text: '#332719', muted: '#6f5940', glass: 'rgba(255,250,241,', edge: '#8A5A14' },
        minimal: { bg: '#050506', accent: '#C8B98F', text: '#F7F7F5', muted: '#c4c0b4', glass: 'rgba(10,10,12,', edge: '#8c887b', hairline: true }
    };
    const dimensions = {
        portrait: { width: 1080, height: 1350, label: '4:5 • 1080×1350 px' },
        portraitHD: { width: 2000, height: 2500, label: '4:5 • 2000×2500 px' },
        story: { width: 1080, height: 1920, label: '9:16 • 1080×1920 px' },
        square: { width: 1080, height: 1080, label: '1:1 • 1080×1080 px' },
        wide: { width: 1920, height: 1080, label: '16:9 • 1920×1080 px' }
    };
    state = { ...state, ...readRememberedStyle() };

    function readRememberedStyle() {
        try {
            const value = JSON.parse(localStorage.getItem(STYLE_KEY) || 'null');
            if (!value || typeof value !== 'object') return {};
            const style = {};
            if (Object.hasOwn(themes, value.theme)) style.theme = value.theme;
            if (['glass', 'editorial', 'arch'].includes(value.layout)) style.layout = value.layout;
            if (['Amiri', 'Scheherazade New', 'Noto Naskh Arabic', 'Aref Ruqaa'].includes(value.font)) style.font = value.font;
            if (Number.isFinite(Number(value.fontSize))) style.fontSize = Math.max(24, Math.min(68, Number(value.fontSize)));
            if (Object.hasOwn(dimensions, value.ratio)) style.ratio = value.ratio;
            return style;
        } catch (error) {
            console.warn('تعذر قراءة النمط الأخير للاستوديو.', error);
            return {};
        }
    }

    function persistRememberedStyle() {
        const style = {
            theme: state.theme, layout: state.layout, font: state.font,
            fontSize: state.fontSize, ratio: state.ratio
        };
        try {
            localStorage.setItem(STYLE_KEY, JSON.stringify(style));
        } catch (error) {
            console.warn('تعذر حفظ النمط الأخير للاستوديو.', error);
        }
    }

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
        persistRememberedStyle();
        updateSlideControls();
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
            honorificToggle: 'honorifics', isnadToggle: 'splitIsnad', carouselToggle: 'carousel'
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
        document.querySelectorAll('[data-layout]').forEach(el => el.classList.toggle('selected', el.dataset.layout === state.layout));
        document.getElementById('fontSizeValue').textContent = state.fontSize;
        document.getElementById('lineHeightValue').textContent = Number(state.lineHeight).toFixed(2).replace(/0$/u, '');
        document.getElementById('glassOpacityValue').textContent = `${state.glassOpacity}%`;
        document.getElementById('paddingValue').textContent = state.padding;
        updateDimensionPill(dimensions[state.ratio]);
        document.querySelector('#downloadPng strong').textContent = `تنزيل PNG بدقة ${state.quality === 2 ? '2K' : 'HD'}`;
        updateSlideControls();
        persistRememberedStyle();
    }

    function updateDimensionPill(dimension, scale = 1) {
        const ratio = { portrait: '4:5', portraitHD: '4:5', story: '9:16', square: '1:1', wide: '16:9' }[state.ratio];
        document.getElementById('dimensionPill').textContent = window.matchMedia('(max-width: 500px)').matches
            ? ratio
            : `${dimension.width * scale}×${dimension.height * scale} px • ${ratio}`;
    }

    function slideTexts() {
        const text = state.carousel ? String(state.text || '').trim() : '';
        if (!text || text.length < 360) return [String(state.text || '')];
        const sentences = text.split(/(?<=[.!؟؛])\s+|\n{2,}/u).filter(Boolean);
        const units = [];
        sentences.forEach(sentence => {
            if (sentence.length <= 360) {
                units.push(sentence.trim());
                return;
            }
            let part = '';
            sentence.split(/\s+/u).forEach(word => {
                if (part && `${part} ${word}`.length > 360) {
                    units.push(part);
                    part = word;
                } else part = part ? `${part} ${word}` : word;
            });
            if (part) units.push(part);
        });
        const count = Math.max(2, Math.ceil(text.length / 360));
        const target = text.length / count;
        const slides = [];
        let current = '';
        units.forEach((unit, index) => {
            const remainingUnits = units.length - index;
            const remainingSlides = count - slides.length;
            if (current && slides.length < count - 1
                && current.length + unit.length > target
                && remainingUnits >= remainingSlides) {
                slides.push(current.trim());
                current = '';
            }
            current = current ? `${current} ${unit}` : unit;
        });
        if (current) slides.push(current.trim());
        return slides.length > 1 ? slides : [text];
    }

    function updateSlideControls() {
        const slides = slideTexts();
        state.slide = Math.max(0, Math.min(Number(state.slide) || 0, slides.length - 1));
        const switcher = document.getElementById('slideSwitcher');
        const selector = document.getElementById('slideSelect');
        switcher.hidden = slides.length < 2;
        document.getElementById('downloadSlides').hidden = slides.length < 2;
        selector.replaceChildren(...slides.map((_, index) => {
            const option = document.createElement('option');
            option.value = String(index);
            option.textContent = `${index + 1} / ${slides.length}`;
            option.selected = index === state.slide;
            return option;
        }));
        document.getElementById('previousSlide').disabled = state.slide === 0;
        document.getElementById('nextSlide').disabled = state.slide >= slides.length - 1;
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
        const stampY = height - Math.min(width, height) * .075;
        const sourceY = Math.min(height * .83, stampY - Math.min(width, height) * .14);
        const usableTop = height * .205;
        const usableBottom = height * .76;
        const maxPanelWidth = width - marginX * 2;
        const sidePadding = Math.min(state.padding, maxPanelWidth * .12)
            + (state.layout === 'arch' ? maxPanelWidth * .035 : 0);
        const textMaxWidth = Math.max(180, maxPanelWidth - sidePadding * 2);
        const slides = slideTexts();
        const selectedText = slides[state.slide] || state.text;
        const renderedText = state.honorifics ? expandHonorifics(selectedText) : selectedText;
        const { isnad, matn } = state.splitIsnad ? splitOpeningIsnad(renderedText) : { isnad: '', matn: renderedText };
        let fontSize = Number(state.fontSize);
        let isnadLines;
        let matnLines;
        let isnadFontSize;
        let isnadLineSpacing;
        let lineSpacing;
        let textGap;
        let panelHeight;
        let verticalPadding;
        const isContinuation = slides.length > 1 && state.slide < slides.length - 1;
        const continuationHeight = isContinuation ? 36 : 0;
        const availableHeight = usableBottom - usableTop;
        const minimumSize = 12;
        do {
            isnadFontSize = fontSize * .76;
            ctx.font = `${isnadFontSize}px "${state.font}", serif`;
            isnadLines = isnad ? wrappedLines(isnad, textMaxWidth, ctx.font) : [];
            ctx.font = `${fontSize}px "${state.font}", serif`;
            matnLines = wrapHighlightedLines(matn, textMaxWidth, ctx.font);
            lineSpacing = Math.max(fontSize * 1.8, fontSize * Number(state.lineHeight));
            isnadLineSpacing = isnadFontSize * 1.8;
            textGap = isnadLines.length ? fontSize * .42 : 0;
            verticalPadding = Math.max(62, sidePadding * 1.18, fontSize * .95)
                + (state.layout === 'arch' ? fontSize * .65 : 0);
            panelHeight = isnadLines.length * isnadLineSpacing + textGap + matnLines.length * lineSpacing
                + verticalPadding * 2 + continuationHeight;
            if (panelHeight <= availableHeight || fontSize <= minimumSize) break;
            fontSize -= 1;
        } while (fontSize > minimumSize);

        const panelWidth = maxPanelWidth;
        panelHeight = Math.min(panelHeight, availableHeight);
        const panelX = (width - panelWidth) / 2;
        const panelY = (usableTop + usableBottom - panelHeight) / 2;
        drawHeader(width, headerY, theme);
        if (state.layout === 'editorial') {
            drawShamsa(width / 2, panelY + panelHeight / 2, Math.min(width, panelHeight) * .3, theme, .085);
            drawEditorialAccent(panelX, panelY, panelWidth, panelHeight, theme);
        } else {
            drawGlass(panelX, panelY, panelWidth, panelHeight, theme);
            if (state.layout === 'arch') drawArch(panelX, panelY, panelWidth, panelHeight, theme);
        }
        drawFrame(width, height, theme);

        const textTop = panelY + verticalPadding + fontSize * .94;
        ctx.textBaseline = 'alphabetic';
        const editorial = state.layout === 'editorial';
        ctx.textAlign = editorial ? 'right' : state.align;
        ctx.direction = 'rtl';
        const textX = editorial || state.align === 'right' ? width - marginX - sidePadding : width / 2;
        if (isnadLines.length) {
            ctx.font = `${isnadFontSize}px "${state.font}", serif`;
            ctx.fillStyle = theme.accent;
            isnadLines.forEach((line, index) => {
                if (line) ctx.fillText(line, textX, textTop + index * isnadLineSpacing, textMaxWidth);
            });
        }
        ctx.font = `${fontSize}px "${state.font}", serif`;
        const matnTop = textTop + isnadLines.length * isnadLineSpacing + textGap;
        matnLines.forEach((line, index) => {
            if (line.length) drawHighlightedLine(line, textX, matnTop + index * lineSpacing, theme, editorial || state.align === 'right');
        });
        if (slides.length > 1) drawSlideMarkers(width, panelX, panelY, panelWidth, panelHeight, theme, slides.length, state.slide);
        drawSource(width, height, sourceY, theme);
        drawStamp(width, height, theme);
        updateDimensionPill(dimension, scale);
    }

    function expandHonorifics(text) {
        return String(text).replace(/\s*\(\s*(عج|ص|ع)\s*\)\s*/gu, (_, honorific) => {
            const expansions = {
                عج: 'عجل الله فرجه',
                ص: 'صلى الله عليه وآله',
                ع: 'عليه السلام'
            };
            return ` ${expansions[honorific]} `;
        }).replace(/[^\S\n]+/gu, ' ')
            .replace(/ *\n */gu, '\n')
            .replace(/\s+([،.:؛!؟»])/gu, '$1')
            .trim();
    }

    function wrapHighlightedLines(text, maxWidth, font) {
        ctx.font = font;
        const lines = [];
        let line = [];
        let lineText = '';
        const append = (value, gold) => {
            if (!value) return;
            const prior = line[line.length - 1];
            if (prior && prior.gold === gold) prior.text += value;
            else line.push({ text: value, gold });
            lineText += value;
        };
        const flush = () => {
            lines.push(line);
            line = [];
            lineText = '';
        };
        const tokens = String(text).split(/(\*\*[\s\S]+?\*\*|\n)/gu);
        tokens.forEach(token => {
            if (token === '\n') {
                flush();
                return;
            }
            const gold = token.startsWith('**') && token.endsWith('**');
            const value = gold ? token.slice(2, -2) : token;
            value.split(/(\s+)/u).forEach(part => {
                if (!part) return;
                if (/^\s+$/u.test(part)) {
                    if (lineText && !lineText.endsWith(' ')) append(' ', gold);
                    return;
                }
                const candidate = `${lineText}${lineText && !lineText.endsWith(' ') ? ' ' : ''}${part}`;
                if (lineText.trim() && ctx.measureText(candidate).width > maxWidth) {
                    while (line.length && line[line.length - 1].text.endsWith(' ')) {
                        line[line.length - 1].text = line[line.length - 1].text.slice(0, -1);
                        lineText = lineText.slice(0, -1);
                    }
                    flush();
                } else if (lineText && !lineText.endsWith(' ')) append(' ', gold);
                append(part, gold);
            });
        });
        if (line.length || !lines.length) flush();
        return lines;
    }

    function drawHighlightedLine(runs, anchorX, y, theme, rightAligned) {
        const width = runs.reduce((sum, run) => sum + ctx.measureText(run.text).width, 0);
        let x = rightAligned ? anchorX : anchorX + width / 2;
        ctx.textAlign = 'right';
        ctx.direction = 'rtl';
        ctx.fillStyle = theme.text;
        const lightTheme = ['ivory', 'pearl', 'sand'].includes(state.theme);
        runs.forEach(run => {
            ctx.fillStyle = run.gold ? (lightTheme ? '#704A0B' : '#F3D58E') : theme.text;
            ctx.shadowColor = run.gold && !lightTheme ? '#D6B46C88' : 'transparent';
            ctx.shadowBlur = run.gold && !lightTheme ? 9 : 0;
            ctx.fillText(run.text, x, y);
            x -= ctx.measureText(run.text).width;
        });
        ctx.shadowBlur = 0;
    }

    function splitOpeningIsnad(text) {
        const value = String(text || '').trim();
        const normalized = [];
        const originalPositions = [];
        for (let index = 0; index < value.length; index++) {
            if (/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/u.test(value[index])) continue;
            normalized.push(value[index]);
            originalPositions.push(index);
        }
        const matchText = normalized.join('');
        const qaal = /قال(?:\s*[:：])?/u.exec(matchText);
        if (qaal && qaal.index > 0 && /^(?:عن|حدثنا|أخبرنا|روي)/u.test(matchText)) {
            const end = originalPositions[qaal.index + qaal[0].length - 1] + 1;
            const isnad = value.slice(0, end).trim();
            const matn = value.slice(end).replace(/^[\s،؛:—-]+/, '').trim();
            if (matn) return { isnad, matn };
        }
        const honorific = /^(.*?\(ع\))\s*([\s\S]+)$/u.exec(value);
        if (honorific && /^(?:عَنْ|عن)/u.test(honorific[1])) {
            return { isnad: honorific[1].trim(), matn: honorific[2].trim() };
        }
        return { isnad: '', matn: value };
    }

    function paintAtmosphere(width, height, theme) {
        ctx.fillStyle = theme.bg;
        ctx.fillRect(0, 0, width, height);
        if (state.light) {
            ctx.save();
            if (state.theme === 'ivory' || state.theme === 'pearl' || state.theme === 'sand') {
                const archShade = ctx.createRadialGradient(width * .5, height * .08, width * .03, width * .5, height * .08, width * .58);
                const warmGlow = state.theme === 'sand' ? 'rgba(177,126,62,.10)'
                    : state.theme === 'ivory' ? 'rgba(115,84,43,.11)' : 'rgba(122,103,79,.075)';
                const softGlow = state.theme === 'sand' ? 'rgba(177,126,62,.035)'
                    : state.theme === 'ivory' ? 'rgba(115,84,43,.035)' : 'rgba(122,103,79,.025)';
                archShade.addColorStop(0, warmGlow);
                archShade.addColorStop(.52, softGlow);
                archShade.addColorStop(1, 'rgba(115,84,43,0)');
                ctx.save();
                ctx.filter = `blur(${width * .018}px)`;
                ctx.beginPath();
                ctx.moveTo(width * .2, height * .58);
                ctx.quadraticCurveTo(width * .21, height * .02, width * .5, height * .025);
                ctx.quadraticCurveTo(width * .79, height * .02, width * .8, height * .58);
                ctx.lineTo(width * .71, height * .58);
                ctx.quadraticCurveTo(width * .69, height * .12, width * .5, height * .12);
                ctx.quadraticCurveTo(width * .31, height * .12, width * .29, height * .58);
                ctx.closePath();
                ctx.fillStyle = archShade;
                ctx.fill();
                ctx.restore();
                if (state.theme === 'pearl') {
                    ctx.save();
                    ctx.globalAlpha = .10;
                    ctx.strokeStyle = '#90795d';
                    ctx.lineWidth = Math.max(1, width * .001);
                    ctx.filter = `blur(${width * .006}px)`;
                    [[.13, .28, .32, .42], [.78, .16, .61, .34], [.18, .76, .38, .65]].forEach(([sx, sy, ex, ey], index) => {
                        ctx.beginPath();
                        ctx.moveTo(width * sx, height * sy);
                        ctx.bezierCurveTo(width * (sx + .11), height * (sy + (index % 2 ? .12 : -.08)),
                            width * (ex - .08), height * (ey + .1), width * ex, height * ey);
                        ctx.stroke();
                    });
                    ctx.restore();
                }
            } else {
                const glow = {
                    obsidian: '214,180,108', emerald: '83,181,143', lapis: '217,185,104',
                    burgundy: '225,185,126', najaf: '199,185,135', damascus: '205,132,76',
                    turquoise: '229,200,120', mushaf: '217,185,104', minimal: '200,185,143'
                }[state.theme] || '214,180,108';
                [[.12, .12, .7, .14], [.86, .42, .58, .075], [.45, .84, .54, .045]].forEach(([cx, cy, radius, alpha]) => {
                    const glowWash = ctx.createRadialGradient(width * cx, height * cy, 0, width * cx, height * cy, width * radius);
                    glowWash.addColorStop(0, `rgba(${glow},${alpha})`);
                    glowWash.addColorStop(.42, `rgba(${glow},${alpha * .42})`);
                    glowWash.addColorStop(1, `rgba(${glow},0)`);
                    ctx.fillStyle = glowWash;
                    ctx.fillRect(0, 0, width, height);
                });
            }
            const vignette = ctx.createRadialGradient(width * .5, height * .45, Math.min(width, height) * .18,
                width * .5, height * .45, Math.max(width, height) * .76);
            vignette.addColorStop(0, 'rgba(0,0,0,0)');
            vignette.addColorStop(.62, 'rgba(0,0,0,.025)');
            vignette.addColorStop(1, ['ivory', 'pearl', 'sand'].includes(state.theme)
                ? 'rgba(74,52,28,.09)' : 'rgba(0,0,0,.22)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, width, height);
            ctx.restore();
        }
        if (state.theme === 'najaf') drawShamsa(width / 2, height * .52, Math.min(width, height) * .31, theme, .09);
        if (state.grain) {
            let seed = 73;
            ctx.save();
            ctx.globalAlpha = ['ivory', 'sand'].includes(state.theme) ? .11 : .07;
            ctx.fillStyle = ['ivory', 'sand'].includes(state.theme) ? '#563f24' : '#eee0bd';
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
        if (!state.glass && state.layout !== 'arch') return;
        ctx.save();
        const alpha = Math.max(.2, Math.min(.96, Number(state.glassOpacity) / 100));
        const frosted = ctx.createLinearGradient(x, y, x, y + height);
        frosted.addColorStop(0, `${theme.glass}${alpha * .78})`);
        frosted.addColorStop(.48, `${theme.glass}${alpha * .58})`);
        frosted.addColorStop(1, `${theme.glass}${alpha * .76})`);
        ctx.fillStyle = frosted;
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 48; ctx.shadowOffsetY = 22;
        roundRect(x, y, width, height, 26);
        ctx.fill();
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        const border = ctx.createLinearGradient(x, y, x + width, y + height);
        border.addColorStop(0, '#fff3d6cc');
        border.addColorStop(.16, `${theme.accent}bb`);
        border.addColorStop(.52, `${theme.edge}77`);
        border.addColorStop(1, `${theme.accent}66`);
        ctx.strokeStyle = border; ctx.lineWidth = 2; roundRect(x, y, width, height, 26); ctx.stroke();
        const gleam = ctx.createLinearGradient(x, y, x + width * .5, y + height);
        gleam.addColorStop(0, '#ffffff20'); gleam.addColorStop(.35, '#ffffff00'); gleam.addColorStop(1, '#ffffff05');
        ctx.fillStyle = gleam; roundRect(x, y, width, height, 26); ctx.fill();
        ctx.restore();
    }

    function drawShamsa(cx, cy, radius, theme, opacity) {
        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = Math.max(1, radius * .009);
        for (let ring = 1; ring <= 3; ring++) {
            const r = radius * (ring / 3);
            ctx.beginPath();
            for (let point = 0; point < 16; point++) {
                const angle = -Math.PI / 2 + point * Math.PI / 8;
                const pointRadius = r * (point % 2 === 0 ? 1 : .74);
                const x = cx + Math.cos(angle) * pointRadius;
                const y = cy + Math.sin(angle) * pointRadius;
                if (point === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawEditorialAccent(x, y, width, height, theme) {
        ctx.save();
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = .72;
        ctx.lineWidth = Math.max(2, width * .002);
        ctx.beginPath();
        ctx.moveTo(x + width - 4, y + height * .08);
        ctx.lineTo(x + width - 4, y + height * .92);
        ctx.stroke();
        ctx.restore();
    }

    function drawArch(x, y, width, height, theme) {
        ctx.save();
        ctx.strokeStyle = theme.accent;
        ctx.globalAlpha = .82;
        ctx.lineWidth = Math.max(1.4, Math.min(width, height) * .0017);
        ctx.beginPath();
        ctx.moveTo(x + width * .035, y + height * .9);
        ctx.lineTo(x + width * .035, y + height * .31);
        ctx.quadraticCurveTo(x + width * .05, y + height * .04, x + width * .5, y + height * .015);
        ctx.quadraticCurveTo(x + width * .95, y + height * .04, x + width * .965, y + height * .31);
        ctx.lineTo(x + width * .965, y + height * .9);
        ctx.stroke();
        ctx.restore();
    }

    function drawSlideMarkers(width, x, y, panelWidth, panelHeight, theme, total, current) {
        ctx.save();
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.max(22, width * .022)}px Cairo, sans-serif`;
        ctx.fillStyle = theme.accent;
        ctx.globalAlpha = .92;
        ctx.fillText(`${(current + 1).toLocaleString('ar')} / ${total.toLocaleString('ar')}`, x + 28, y + 30);
        if (current < total - 1) {
            ctx.direction = 'rtl';
            ctx.textAlign = 'center';
            ctx.font = `${Math.max(20, width * .02)}px "Noto Naskh Arabic", serif`;
            ctx.globalAlpha = .88;
            ctx.fillStyle = theme.muted;
            ctx.fillText('← تتمة الحديث', x + panelWidth / 2, y + panelHeight - 30);
        }
        ctx.restore();
    }

    function drawFrame(width, height, theme) {
        if (state.frame === 'none' && !theme.hairline) return;
        const frameStyle = theme.hairline ? 'thin' : state.frame;
        ctx.save();
        const scale = Math.min(width / 1080, height / 1080);
        const outerInset = 44 * scale;
        const innerInset = 58 * scale;
        const line = ctx.createLinearGradient(0, 0, width, height);
        line.addColorStop(0, '#f4d993');
        line.addColorStop(.42, theme.accent);
        line.addColorStop(1, `${theme.edge}cc`);
        ctx.strokeStyle = line;
        ctx.globalAlpha = frameStyle === 'thin' ? .62 : .82;
        ctx.lineWidth = frameStyle === 'thin' ? 1.4 * scale : 1.8 * scale;
        ctx.strokeRect(outerInset, outerInset, width - outerInset * 2, height - outerInset * 2);
        if (frameStyle === 'geometric') {
            ctx.globalAlpha = .56;
            ctx.lineWidth = .9 * scale;
            ctx.strokeRect(innerInset, innerInset, width - innerInset * 2, height - innerInset * 2);
            const ornamentSize = 8 * scale;
            [[outerInset, outerInset, 1, 1], [width - outerInset, outerInset, -1, 1],
                [outerInset, height - outerInset, 1, -1], [width - outerInset, height - outerInset, -1, -1]]
                .forEach(([cx, cy, dx, dy]) => {
                    ctx.beginPath();
                    for (let point = 0; point < 8; point++) {
                        const angle = -Math.PI / 2 + point * Math.PI / 4;
                        const radius = point % 2 === 0 ? ornamentSize : ornamentSize * .34;
                        const px = cx + dx * Math.cos(angle) * radius;
                        const py = cy + dy * Math.sin(angle) * radius;
                        if (point === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                    }
                    ctx.closePath(); ctx.stroke();
                });
        }
        ctx.restore();
    }

    function drawSource(width, height, y, theme) {
        if (!state.source || !state.sourceText.trim()) return;
        const text = state.honorifics ? expandHonorifics(state.sourceText) : state.sourceText.trim();
        const shortSide = Math.min(width, height);
        ctx.save();
        ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${shortSide * .025}px "Noto Naskh Arabic", serif`;
        const pillWidth = Math.min(width * .86, ctx.measureText(text).width + width * .08);
        const pillHeight = shortSide * .068, x = (width - pillWidth) / 2;
        ctx.fillStyle = `${theme.glass}${state.glass ? .72 : .32})`;
        roundRect(x, y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2); ctx.fill();
        ctx.strokeStyle = `${theme.accent}66`; ctx.lineWidth = Math.max(2, width * .001);
        roundRect(x, y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2); ctx.stroke();
        ctx.fillStyle = theme.muted;
        ctx.fillText(text, width / 2, y, pillWidth - width * .035);
        ctx.restore();
    }

    function drawStamp(width, height, theme) {
        ctx.save();
        const shortSide = Math.min(width, height);
        ctx.globalAlpha = .72;
        ctx.fillStyle = theme.muted;
        ctx.font = `${shortSide * .02}px Arial, sans-serif`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${shortSide * .0018}px`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.direction = 'ltr';
        ctx.fillText('pathElya | Jali4s', width / 2, height - shortSide * .075);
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
        document.querySelectorAll('[data-layout]').forEach(button => button.addEventListener('click', () => {
            remember(); state.layout = button.dataset.layout; syncControls(); queueRender();
        }));
        document.querySelectorAll('[data-preset-ratio]').forEach(button => button.addEventListener('click', () => {
            remember(); state.ratio = button.dataset.presetRatio; syncControls(); queueRender();
        }));
        const magicStyles = {
            dark: { theme: 'obsidian', layout: 'glass', ratio: 'portrait' },
            heritage: { theme: 'ivory', layout: 'editorial', ratio: 'portrait' },
            story: { theme: 'najaf', layout: 'arch', ratio: 'story' },
            turquoise: { theme: 'turquoise', layout: 'glass', ratio: 'portrait' }
        };
        document.querySelectorAll('[data-magic-style]').forEach(button => button.addEventListener('click', () => {
            const style = magicStyles[button.dataset.magicStyle];
            if (!style) return;
            remember();
            state = { ...state, ...style, slide: 0 };
            syncControls();
            queueRender();
        }));
        const bindings = {
            lightToggle: ['light', 'checkbox'], grainToggle: ['grain', 'checkbox'],
            fontFamily: ['font', 'value'], fontSize: ['fontSize', 'number'], lineHeight: ['lineHeight', 'number'],
            hadithEditor: ['text', 'value'], glassToggle: ['glass', 'checkbox'],
            glassOpacity: ['glassOpacity', 'number'], padding: ['padding', 'number'],
            frameStyle: ['frame', 'value'], aspectRatio: ['ratio', 'value'],
            emblemToggle: ['emblem', 'checkbox'], sourceToggle: ['source', 'checkbox'],
            sourceText: ['sourceText', 'value'], honorificToggle: ['honorifics', 'checkbox'],
            isnadToggle: ['splitIsnad', 'checkbox'], carouselToggle: ['carousel', 'checkbox']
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
                if (key === 'text' && diacriticsOriginalText !== null
                    && element.value !== removeDiacritics(diacriticsOriginalText)) {
                    diacriticsOriginalText = null;
                    document.getElementById('diacriticsToggle').textContent = 'إزالة التشكيل';
                }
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
        document.getElementById('downloadSlides').addEventListener('click', downloadSlides);
        document.getElementById('copyImage').addEventListener('click', copyImage);
        document.getElementById('shareDesign').addEventListener('click', shareDesign);
        document.getElementById('copyCitation').addEventListener('click', copyCitation);
        document.getElementById('saveFavorite').addEventListener('click', saveFavorite);
        document.getElementById('slideSelect').addEventListener('change', event => changeSlide(Number(event.target.value)));
        document.getElementById('previousSlide').addEventListener('click', () => changeSlide(state.slide - 1));
        document.getElementById('nextSlide').addEventListener('click', () => changeSlide(state.slide + 1));
        document.getElementById('artwork').addEventListener('click', focusTextEditor);
        document.getElementById('fullscreenPreview').addEventListener('click', toggleFullscreen);
        document.getElementById('diacriticsToggle').addEventListener('click', toggleDiacritics);
        document.getElementById('highlightSelection').addEventListener('click', highlightSelection);
        document.getElementById('quickFontDecrease').addEventListener('click', () => adjustFontSize(-4));
        document.getElementById('quickFontIncrease').addEventListener('click', () => adjustFontSize(4));
        document.getElementById('quickRandomTheme').addEventListener('click', cycleTheme);
        document.getElementById('quickDownload').addEventListener('click', downloadPng);
        document.getElementById('savePreset').addEventListener('click', saveCustomPreset);
        document.getElementById('customPresetSelect').addEventListener('change', loadCustomPreset);
        window.addEventListener('resize', queueRender);
    }

    function adjustFontSize(amount) {
        setValue('fontSize', Math.max(24, Math.min(68, Number(state.fontSize) + amount)));
        syncControls();
    }

    function cycleTheme() {
        const themeNames = Object.keys(themes);
        const currentIndex = themeNames.indexOf(state.theme);
        const nextTheme = themeNames[(currentIndex + 1) % themeNames.length];
        remember();
        state.theme = nextTheme;
        syncControls();
        queueRender();
    }

    function highlightSelection() {
        const editor = document.getElementById('hadithEditor');
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        if (start === end) return;
        const selected = editor.value.slice(start, end);
        remember();
        editor.value = `${editor.value.slice(0, start)}**${selected}**${editor.value.slice(end)}`;
        editor.setSelectionRange(start + 2, end + 2);
        diacriticsOriginalText = null;
        document.getElementById('diacriticsToggle').textContent = 'إزالة التشكيل';
        setValue('text', editor.value, false);
    }

    function updateOutputs() {
        document.getElementById('fontSizeValue').textContent = state.fontSize;
        document.getElementById('lineHeightValue').textContent = Number(state.lineHeight).toFixed(2).replace(/0$/u, '');
        document.getElementById('glassOpacityValue').textContent = `${state.glassOpacity}%`;
        document.getElementById('paddingValue').textContent = state.padding;
    }

    function removeDiacritics(text) {
        return String(text).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/gu, '');
    }

    function toggleDiacritics() {
        const editor = document.getElementById('hadithEditor');
        remember();
        if (diacriticsOriginalText === null) {
            diacriticsOriginalText = editor.value;
            editor.value = removeDiacritics(editor.value);
            document.getElementById('diacriticsToggle').textContent = 'إبقاء التشكيل';
        } else {
            editor.value = diacriticsOriginalText;
            diacriticsOriginalText = null;
            document.getElementById('diacriticsToggle').textContent = 'إزالة التشكيل';
        }
        setValue('text', editor.value, false);
    }

    function changeSlide(index) {
        const last = slideTexts().length - 1;
        const next = Math.max(0, Math.min(index, last));
        if (next === state.slide) return;
        remember();
        state.slide = next;
        syncControls();
        queueRender();
    }

    function focusTextEditor() {
        document.querySelector('[data-tab="type"]').click();
        const editor = document.getElementById('hadithEditor');
        editor.closest('details').open = true;
        editor.focus();
    }

    async function toggleFullscreen() {
        const stage = document.querySelector('.canvas-stage');
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await stage.requestFullscreen();
        } catch (error) {
            setStatus(error.message || 'تعذّر فتح المعاينة الكاملة.');
        }
    }

    function customPresetValues() {
        const keys = ['theme', 'light', 'grain', 'font', 'fontSize', 'lineHeight', 'align',
            'glass', 'glassOpacity', 'padding', 'frame', 'ratio', 'quality', 'emblem', 'source',
            'sourceText', 'honorifics', 'splitIsnad', 'carousel', 'layout'];
        return Object.fromEntries(keys.map(key => [key, state[key]]));
    }

    function readCustomPresets() {
        try {
            const value = JSON.parse(localStorage.getItem(PRESETS_KEY) || '[]');
            return Array.isArray(value) ? value.filter(item => item && typeof item.name === 'string').slice(-5) : [];
        } catch (error) {
            console.warn('تعذرت قراءة الإعدادات المحفوظة.', error);
            return [];
        }
    }

    function refreshCustomPresetSelect() {
        const select = document.getElementById('customPresetSelect');
        const presets = readCustomPresets();
        select.replaceChildren(new Option('إعداداتي المحفوظة', ''));
        presets.forEach((preset, index) => select.add(new Option(preset.name, String(index))));
    }

    function saveCustomPreset() {
        const name = window.prompt('اسم الإعداد المخصص:');
        if (!name || !name.trim()) return;
        try {
            const presets = readCustomPresets();
            presets.push({ name: name.trim().slice(0, 32), values: customPresetValues() });
            localStorage.setItem(PRESETS_KEY, JSON.stringify(presets.slice(-5)));
            refreshCustomPresetSelect();
            setStatus('تم حفظ الإعداد المخصص.');
        } catch (error) {
            window.alert('تعذر حفظ الإعداد المخصص في هذا المتصفح.');
        }
    }

    function loadCustomPreset(event) {
        const index = Number(event.target.value);
        if (!event.target.value || !Number.isInteger(index)) return;
        const preset = readCustomPresets()[index];
        if (!preset || !preset.values) return;
        remember();
        applyState({ ...state, ...preset.values, text: state.text, slide: 0 });
    }

    function autoBalance() {
        remember();
        const count = [...state.text].length;
        const ratioFactor = { portrait: 1, portraitHD: 1, story: .9, square: .85, wide: .82 }[state.ratio];
        state.fontSize = Math.max(24, Math.min(68, Math.round((64 - Math.max(0, count - 180) * .055) * ratioFactor)));
        state.lineHeight = count > 500 ? 2 : count > 260 ? 2.1 : 2.15;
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
            const { width, height } = canvas;
            const blob = await exportBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url; link.download = `hadith-card-${width}x${height}.png`;
            document.body.appendChild(link); link.click(); link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1500);
            setStatus('تم تنزيل البطاقة بدقة عالية.');
        } catch (error) {
            setStatus(error.message || 'تعذر تصدير الصورة.');
        } finally {
            button.disabled = false;
        }
    }

    async function downloadSlides() {
        const button = document.getElementById('downloadSlides');
        const slides = slideTexts();
        if (slides.length < 2) return;
        const originalSlide = state.slide;
        button.disabled = true;
        setStatus('جارٍ تجهيز شرائح الحديث…');
        try {
            for (let index = 0; index < slides.length; index++) {
                state.slide = index;
                renderArtwork();
                const blob = await exportBlob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `hadith-slide-${String(index + 1).padStart(2, '0')}.png`;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 2000);
                await new Promise(resolve => setTimeout(resolve, 180));
            }
            setStatus(`تم تنزيل ${slides.length} شرائح.`);
        } catch (error) {
            setStatus(error.message || 'تعذّر تنزيل الشرائح.');
        } finally {
            state.slide = originalSlide;
            syncControls();
            queueRender();
            button.disabled = false;
        }
    }

    async function copyImage() {
        try {
            if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
                throw new Error('نسخ الصور غير مدعوم في هذا المتصفح.');
            }
            const blob = await exportBlob();
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            setStatus('تم نسخ الصورة إلى الحافظة.');
        } catch (error) {
            setStatus(error.message || 'تعذّر نسخ الصورة إلى الحافظة.');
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
    refreshCustomPresetSelect();
    updateHistoryButtons();
    document.fonts.ready.then(queueRender).catch(error => {
        console.warn('تعذر تحميل بعض الخطوط العربية؛ سيُستخدم الخط البديل.', error);
        queueRender();
    });
})();
