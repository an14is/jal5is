// Local retrieval only. Keep assistant state separate from the scientific search controls.
(() => {
    'use strict';

    // Same exact work IDs as generate-seo.mjs. The manifests omit author credits.
    const AUTHORS_BY_WORK = new Map([
      ['الشيخ الكليني', ['kafi', 'rwdh']],
      ['الشيخ الصدوق', [
        'yhdrh', 'mqna_saduq', 'thwab', 'alkhsal', 'kmal_aldyn_w_tmam_alnamh',
        'all_alshraya', 'aywn_akhbar_alrda_alyh_alslam', 'maany_alakhbar',
        'sfat_alshyah', 'fdayl_alashhr_althlathh', 'msadqh_alikhwan',
      ]],
      ['الشيخ المفيد', ['mqna', 'amli', 'jml', 'mzr_bk', 'ifsah', 'kafyh', 'msayl', 'tfdyl']],
      ['الشيخ الطوسي', ['thdhyb_alahkam', 'alastbsar_fyma_akhtlf_mn_alakhbar', 'alghybh', 'mtehjd']],
      ['الشيخ النعماني', ['ghybh']],
      ['العلامة المجلسي', [
        'bhr', 'zad', 'mrah_alaqwl_fy_shrh_akhbar_al_alrswl', 'mrah_alaqwl_fy_shrh_akhbar_al_alrswl_w',
        'mrah_alaqwl_fy_shrh_akhbar_al_alrswl_w_ashrwn', 'mrah_alaqwl_fy_shrh_akhbar_al_alrswl_alhady_w',
      ]],
      ['الحر العاملي', ['wsl']],
      ['السيد ابن طاووس', ['iqbal', 'mhj', 'mlahm', 'fth', 'mjtna', 'drwa', 'aman', 'jmal', 'sad_alsawd_llnfws']],
      ['الشريف الرضي', ['dywan_alshryf_alrdy']],
      ['الفضل بن الحسن الطبرسي', ['tfsyr_jwama_aljama', 'taj_almwalyd']],
      ['الحسن بن الفضل الطبرسي', ['mkarm_alakhlaq']],
      ['أحمد بن علي الطبرسي', ['ihtjaj']],
      ['علي بن الحسن الطبرسي', ['mshkah_alanwar_fy_ghrr_alakhbar']],
      ['السيد هاشم البحراني', [
        'brh', 'ghayh_almram_whjh_alkhsam', 'mdynh_maajz_alaymh_alithny_ashr_w_dlayl_alhjj_ala_albshr',
        'bhjh_alnzr_fy_ithbat_alwsayh_w_alimamh_llaymh_alathny_ashr',
      ]],
      ['الشيخ يوسف البحراني', ['hdyq']],
      ['الشيخ عباس القمي', [
        'mnazl', 'sfynh_albhar',
        'nfs_almhmwm_fy_msybh_sydna_alhsyn_almzlwm_w_ylyh_nfthh_almsdwr_fyma_ytjdd_bh_hzn_alaashwr',
      ]],
      ['محمد بن محمد رضا القمي المشهدي', ['knz']],
      ['محمد بن الحسن الصفار', ['bsayr']],
      ['الفيض الكاشاني', ['alwafy', 'alwafy_alhady_w', 'alwafy_w', 'tfsyr_alsafy']],
      ['الشيخ الكفعمي', ['bld', 'msb_kfc', 'mqam', 'mhasbh_alnfs']],
      ['الشهيد الأول', ['mzr_shd']],
      ['قطب الدين الراوندي', ['slwh', 'alkhrayj_w_aljrayh']],
      ['ابن قولويه القمي', ['kaml_alzyarat']],
      ['محمد بن مسعود العياشي', ['ayashy']],
      ['فرات بن إبراهيم الكوفي', ['frat']],
      ['عبد علي الحويزي', ['nwr']],
      ['الحسين بن الحكم الحبري', ['hbry']],
      ['الحسن الديلمي', ['irshad', 'aalam_aldyn_fy_sfat_almwmnyn']],
      ['ابن شعبة الحراني', ['thf_alaqwl']],
      ['إبراهيم بن محمد الثقفي', ['algharat_aw_alastnfar_walgharat']],
      ['عبد الله بن جعفر الحميري', ['qrb_alisnad_t_alhdythh']],
      ['نصر بن مزاحم المنقري', ['wqah_sfyn']],
      ['عبد الواحد الآمدي', ['ghrr_alhkm_wdrr_alklm']],
      ['ابن شهرآشوب', ['almnaqb_labn_shhrashwb', 'mthalb_alnwasb_aw_alswalb_alqwasb_fy_mtaan_alnwasb']],
      ['الشيخ البهائي', ['alkshkwl']],
      ['العلامة الأميني', ['alghdyr']],
      ['السيد جواد شبر', ['adb_altf_aw_shara_alhsyn_alyh_alslam']],
      ['الشيخ فخر الدين الطريحي', ['mjma_albhryn']],
      ['السيد نعمة الله الجزائري', ['alnwr_almbyn_fy_qss_alanbya_walmrslyn']],
      ['الحسين بن سعيد الأهوازي', ['alzhd']],
      ['أبو الفرج الأصفهاني', ['mqatl_altalbyyn']],
      ['الشيخ عبد الله المامقاني', ['mrah_alkmal']],
      ['الشيخ حسين النوري الطبرسي', ['alnjm_althaqb_fy_ahwal_alimam_alhjh_alghayb_aj', 'fsl_alkhtab_fy_thryf_ktab_rb_alarbab_1']],
      ['الشيخ علي النمازي الشاهرودي', ['mstdrk_sfynh_albhar']],
      ['سليمان القندوزي', ['ynabya_almwdh_ldhw_alqrba']],
      ['الشيخ علي اليزدي الحائري', ['ilzam']],
      ['محمد بن سليمان الكوفي', ['mnaqb_alimam_amyr_almwmnyn_aly_bn_aby_talba_llkwfy']],
      ['الشيخ إسماعيل الأنصاري الزنجاني', [
        'almwswah_alkbra_an_fatmh_alzhraa', 'lmwswah_alkbra_an_fatmh_alzhraa',
        'almwswah_alkbra_an_fatmh_alzhraa_alhady_w', 'almwswah_alkbra_an_fatmh_alzhraa_w',
      ]],
    ].flatMap(([author, works]) => works.map(work => [work, author])));

    const normalize = value => normalizeArabicText(toWesternDigits(value)).replace(/[\u0610-\u061a\u06d6-\u06ed]/g, '');
    const words = text => normalize(text).match(/[\p{L}\p{N}]+/gu) || [];
    const stop = new Set(words(`
        أريد أود أبحث ابحث هات أعطني اعرض اذكر أخبرني أرني أرجو فضلا رجاء من فضلك لي
        أحاديث الأحاديث حديث الحديث رواية روايات الروايات الرواية نص نصوص النصوص أقوال
        ما ماذا معنى هو هي هل يوجد توجد ورد وردت جاء قيل قال يقول هناك أين كيف عن في حول بشأن
        على إلى هذا هذه التي الذي و أو كتاب كتب باب موضوع بخصوص عند لدى مكتبة المكتبة
    `));
    const synonyms = [
        'بر إحسان', 'والدين والدان أبوين أبوان', 'حقوق حق', 'جار جيران',
        'فضل فضائل فضايل ثواب أجر', 'صدقة صدقات تصدق إنفاق', 'دعاء أدعية',
        'صوم صيام', 'صلاة صلوات', 'ذنب ذنوب معصية معاصي', 'رزق أرزاق',
        'أخلاق خلق', 'رحم أرحام', 'زيارة زيارات', 'زكاة زكوة'
    ].map(words);

    function parseQuestion(question) {
        const tokens = words(question);
        const catalog = searchIndex.filter(item => !item.pdf);
        const names = new Map();
        function addName(name, item) {
            const key = words(name).join(' ');
            if (!key) return;
            if (!names.has(key)) names.set(key, { label: cleanBookTitle(name), books: new Set() });
            names.get(key).books.add(item);
        }
        for (const item of catalog) {
            const book = allBooksManifest[item.id];
            const author = item.author || book.author_name || AUTHORS_BY_WORK.get(item.id.replace(/_\d+$/, ''));
            for (const title of [item.group, book.series, item.title, getBookDisplayTitle(book)]) {
                addName(title, item);
            }
            if (item.group === 'الكافي الشريف') addName('الكافي', item);
            if (author) {
                addName(author, item);
                addName(String(author).replace(/^(الشيخ|العلامة|السيد) /, ''), item);
            }
        }

        // Resolve the longest name before removing words such as في and من in titles.
        let items = catalog;
        const filters = [];
        const terms = [];
        for (let i = 0; i < tokens.length; i++) {
            let found = false;
            for (let end = tokens.length; end > i; end--) {
                const name = tokens.slice(i, end).join(' ').replace(/^لل/, 'ال').replace(/^لابن /, 'ابن ');
                const scope = names.get(name);
                if (!scope) continue;
                // A one-word topic like الزهد is also a title. Require a scope cue.
                if (end === i + 1 && !/^(الكافي|الصدوق|الكليني|المجلسي|الطوسي|المفيد)$/.test(name)
                    && !/^(في|من|كتاب|كتب|عند|لدي)$/.test(tokens[i - 1]) && !tokens[i].startsWith('لل')) continue;
                items = items.filter(item => scope.books.has(item));
                filters.push(scope.label);
                i = end - 1;
                found = true;
                break;
            }
            if (!found && tokens[i].length > 1 && !stop.has(tokens[i])) terms.push(tokens[i]);
        }
        return { items, filters, terms };
    }

    // Keep the complete word alongside conservative clitic and inflection variants.
    function forms(word) {
        const result = new Set([word]);
        const bare = /^والد/.test(word) ? word : word.replace(/^(?:[وف]?(?:[بكل]?ال|لل)|[وف]?[بكل]|[وف])(?=.{3}|بر$|حق$)/u, '');
        result.add(bare);
        for (const form of [word, bare]) {
            const noun = form.replace(/(هما|كما|هم|هن|ها|كم|كن|نا|ه|ي|ك)$/, '');
            if (noun.length >= 3 || noun === 'حق' || noun === 'بر') result.add(noun);
        }
        for (const noun of [...result]) {
            const singular = noun.replace(/(ات|ين|ون|ان)$/, '');
            if (singular.length >= 3) result.add(singular);
        }
        return result;
    }

    function compileQuery(terms) {
        const lookup = new Map();
        terms.forEach((term, index) => {
            const keys = forms(term);
            for (const group of synonyms) {
                if (group.some(key => keys.has(key))) group.forEach(key => keys.add(key));
            }
            keys.forEach(key => lookup.set(key, index));
        });
        terms.forEach((term, index) => lookup.set(term, index));
        // Skip irrelevant pages without allocating a normalized copy of every book.
        // Keys contain only letters and digits from words(), never raw user regex.
        const variants = { ا: '[اأإآٱ]', ه: '[هة]', ي: '[يىئی]', و: '[وؤ]', ك: '[كک]' };
        const marks = '[ـ\\u0610-\\u061a\\u064b-\\u065f\\u0670\\u06d6-\\u06ed]*';
        const probes = terms.map((_, index) => {
            const patterns = [...lookup].filter(([, term]) => term === index).map(([key]) =>
                [...key].map(c => variants[c] || c).join(marks));
            return patterns.length ? new RegExp(patterns.join('|'), 'i') : null;
        }).filter(Boolean);
        function possible(text, minimum = 1) {
            let count = 0;
            for (const probe of probes) {
                if (probe.test(text) && ++count >= minimum) return true;
            }
            return false;
        }
        function matches(text) {
            if (!possible(text)) return [];
            const hits = [];
            for (const match of text.matchAll(/[\p{L}\p{M}\p{N}ـ]+/gu)) {
                if (!possible(match[0])) continue;
                const word = normalize(match[0]);
                for (const key of forms(word)) {
                    if (!lookup.has(key)) continue;
                    const term = lookup.get(key);
                    hits.push({ start: match.index, end: match.index + match[0].length, term, exact: terms[term] === word });
                    break;
                }
            }
            return hits;
        }
        return { possible, matches, terms };
    }

    // Choose a single contiguous window. Never combine separate quotations.
    function passage(text, query, headingMatch) {
        const hits = query.matches(text);
        if (!hits.length) return null;
        let best = null;
        for (let i = 0; i < hits.length; i++) {
            const start = hits[i].start;
            const seen = new Set();
            let phrase = true;
            for (let j = i; j < hits.length && hits[j].end - start <= 180; j++) {
                const hit = hits[j];
                seen.add(hit.term);
                phrase = phrase && hit.exact && hit.term === j - i
                    && (i === j || !text.slice(hits[j - 1].end, hit.start).trim());
                const exact = phrase && seen.size === query.terms.length;
                const tier = exact ? 4 : seen.size > 1 ? 3 : headingMatch ? 2 : 1;
                const score = tier * 100000 + seen.size * 500 + (headingMatch ? 250 : 0)
                    + (hit.exact ? 25 : 0) - (hit.end - start);
                if (!best || score > best.score) best = { score, start, end: hit.end, tier };
            }
        }
        if (!best) return null;
        const left = Math.max(0, best.start - 100);
        const right = Math.min(text.length, best.end + 150);
        const start = left ? Math.max(left - 30, text.lastIndexOf(' ', left) + 1) : 0;
        const end = text.indexOf(' ', right);
        const excerpt = text.slice(Math.max(0, start), end < 0 || end > right + 30 ? right : end);
        // Within a relevance tier, favor substantive passages over index entries.
        const score = best.score + (text.length > 75 ? 300 : 0);
        return { score, tier: best.tier, excerpt, hits: query.matches(excerpt) };
    }

    // Parse in an inert template (no image loads, scripts or event handlers).
    // Preserve the source's inline text and use block boundaries to delimit passages.
    const template = document.createElement('template');
    function bestOnPage(html, query, headingMatch, minimum) {
        if (!html || (!query.possible(html, minimum) && !html.includes('&#'))) return null;
        template.innerHTML = html;
        let best = null;
        let text = '';
        function flush(footnote = false) {
            if (text.trim() && !/t\.me\/jali4s/i.test(text)) {
                const match = passage(text.trim(), query, headingMatch);
                if (match && footnote) match.score -= 400;
                if (match && (!best || match.score > best.score)) best = match;
            }
            text = '';
        }
        function visit(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                text += node.data;
                return;
            }
            if (node.nodeType !== Node.ELEMENT_NODE ||
                node.matches('script, style, noscript, [hidden], [aria-hidden="true"], .pagen') ||
                node.style.display === 'none') return;
            const block = node.matches('p, div, br, h1, h2, h3, h4, h5, h6, li, section, blockquote, td');
            if (block) flush();
            node.childNodes.forEach(visit);
            if (block) flush(node.matches('.fnote, .footnote, .hawamish, .note'));
        }
        template.content.childNodes.forEach(visit);
        flush();
        template.content.replaceChildren();
        return best;
    }

    const limit = 10;
    async function scan(items, query, signal, update) {
        const best = [];
        let failed = 0;
        let processed = 0;
        let lastYield = performance.now();
        // Inspect likely books first, but still rank across the entire selected catalog.
        const queue = [];
        for (const item of items) {
            if (performance.now() - lastYield > 16) {
                await new Promise(resolve => setTimeout(resolve, 0));
                lastYield = performance.now();
                if (signal.aborted) return;
            }
            const titleMatch = query.matches(item.title).length > 0;
            let priority = Number(titleMatch);
            const chapters = item.toc.map(entry => {
                const count = new Set(query.matches(entry.title || '').map(hit => hit.term)).size;
                if (count) priority += count === query.terms.length ? 100 : 1;
                return { page: printedPageNumber(entry), match: count > 0 };
            }).sort((a, b) => a.page - b.page);
            queue.push({ item, titleMatch, chapters, priority });
        }
        queue.sort((a, b) => b.priority - a.priority);

        async function worker() {
            while (queue.length && !signal.aborted) {
                const { item, titleMatch, chapters } = queue.shift();
                let data;
                try {
                    data = await fetchBookData(item.id, { forSearch: true, signal });
                } catch {
                    if (signal.aborted) return;
                    failed++;
                    update(++processed, failed, best);
                    continue;
                }
                if (signal.aborted) return;
                const pages = sortedBookPages(data.pages);
                let chapter = -1;
                let occurrence = 0;
                for (let i = 0; i < pages.length; i++) {
                    if (performance.now() - lastYield > 16) {
                        lastYield = performance.now();
                        await new Promise(resolve => setTimeout(resolve, 0));
                    }
                    if (signal.aborted) return;
                    const page = printedPageNumber(pages[i]);
                    if (!Number.isFinite(page)) continue;
                    occurrence = i && printedPageNumber(pages[i - 1]) === page ? occurrence + 1 : 1;
                    while (chapters[chapter + 1]?.page <= page) chapter++;
                    // Once all ten slots have multi-term matches, single hits cannot rank.
                    const minimum = best.length === limit && best.at(-1).tier >= 3 && query.terms.length > 1 ? 2 : 1;
                    const match = bestOnPage(pages[i].content, query, titleMatch || chapters[chapter]?.match, minimum);
                    if (!match || (best.length === limit && match.score < best.at(-1).score)) continue;
                    const repeated = occurrence > 1 || (i + 1 < pages.length && printedPageNumber(pages[i + 1]) === page);
                    best.push({ ...match, item, page, index: i + 1, occurrence, repeated });
                    best.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id) || a.index - b.index);
                    if (best.length > limit) best.pop();
                }
                update(++processed, failed, best);
            }
        }
        await Promise.all([worker(), worker(), worker()]);
    }

    const trigger = document.getElementById('openResearchAssistant');
    const dialog = document.getElementById('researchAssistant');
    const input = document.getElementById('researchQuestion');
    const form = document.getElementById('researchForm');
    const ask = document.getElementById('askLibrary');
    const stopButton = document.getElementById('stopResearch');
    const examples = document.getElementById('researchExamples');
    const welcome = document.getElementById('researchWelcome');
    const thread = document.getElementById('researchThread');
    const messages = document.getElementById('researchMessages');
    const turnTemplate = document.getElementById('researchTurn');
    let active = null;

    async function openPassage(hit) {
        const { item, page, index, occurrence, excerpt } = hit;
        dialog.close();
        cancel();
        await loadAndOpenBook(item.id, item.title, item.toc, null, page, '', index, occurrence);
        // The reader renders on the next frame. Locate the literal excerpt in its
        // text nodes, so inline formatting and scientific search modes cannot affect it.
        requestAnimationFrame(() => {
            if (currentBookId !== item.id || currentPageIndex !== index) return;
            const content = document.getElementById('pageContent');
            const map = getPageTextMap(content);
            const start = map.text.indexOf(normalizeHighlightText(excerpt));
            if (start < 0) return;
            wrapHighlightOccurrence(map, start, excerpt, 'search-highlight');
            content.querySelector('.search-highlight')?.scrollIntoView({ block: 'center' });
        });
    }

    function card(hit) {
        const { item, page, excerpt, hits, occurrence, repeated } = hit;
        const book = allBooksManifest[item.id];
        const article = document.createElement('article');
        article.className = 'research-card';
        const quote = document.createElement('blockquote');
        let offset = 0;
        for (const { start, end } of hits) {
            const mark = document.createElement('mark');
            mark.className = 'search-highlight';
            mark.textContent = excerpt.slice(start, end);
            quote.append(excerpt.slice(offset, start), mark);
            offset = end;
        }
        quote.append(excerpt.slice(offset));
        const citation = document.createElement('cite');
        const title = item.title || item.group;
        citation.textContent = [title, !title.includes(book.volume) && book.volume, `ص ${page}`].filter(Boolean).join(' · ');
        const link = document.createElement('a');
        const url = new URL(location.pathname, location.origin);
        url.searchParams.set('book', item.id);
        url.searchParams.set('page', page);
        if (repeated) url.searchParams.set('occ', occurrence);
        url.searchParams.set('quote', excerpt);
        link.href = url.href;
        link.textContent = 'فتح الصفحة في الكتاب';
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openPassage(hit);
        });
        const footer = document.createElement('footer');
        footer.append(citation, link);
        article.append(quote, footer);
        return article;
    }

    function appendTurn(question) {
        const turn = turnTemplate.content.firstElementChild.cloneNode(true);
        turn.querySelector('.research-user').textContent = question;
        welcome.hidden = true;
        messages.append(turn);
        return {
            turn,
            reply: turn.querySelector('.research-reply'),
            status: turn.querySelector('.research-status'),
            progress: turn.querySelector('progress'),
            results: turn.querySelector('.research-results')
        };
    }

    function updateComposer() {
        ask.disabled = !input.value.trim();
        ask.hidden = !!active;
        stopButton.hidden = !active;
    }

    function finish() {
        active.reply.classList.remove('is-searching');
        active = null;
        updateComposer();
    }

    function cancel() {
        if (!active) return;
        active.controller.abort();
        active.status.textContent = 'توقّف البحث.';
        finish();
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const question = input.value.trim();
        if (active || !question) return;
        const { turn, reply, status, progress, results } = appendTurn(question);
        input.value = '';
        updateComposer();
        // Scroll after the initial response (including validation errors) has a height.
        requestAnimationFrame(() => {
            if (turn === messages.lastElementChild) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
        if (!libraryManifestReady) {
            status.textContent = 'فهرس المكتبة غير جاهز. أعد المحاولة بعد تحميله.';
            return;
        }
        const { items, filters, terms } = parseQuestion(question);
        if (!terms.length) {
            status.textContent = 'اكتب موضوعًا للبحث عنه في المكتبة.';
            input.focus();
            return;
        }
        const scope = filters.length ? filters.join(' · ') : 'كل الكتب';
        const noMatch = 'لم يُعثر على نص مطابق في كتب المكتبة الحالية. جرّب عبارة أوسع أو احذف اسم الكتاب.';
        if (!items.length) {
            status.textContent = noMatch;
            return;
        }
        const controller = new AbortController();
        active = { controller, reply, status };
        reply.classList.add('is-searching');
        updateComposer();
        if (matchMedia('(pointer: coarse)').matches) input.blur();
        else input.focus({ preventScroll: true });
        progress.max = items.length;
        progress.value = 0;
        status.textContent = `جارٍ البحث في ${scope}`;
        let lastRender = 0;
        let displayed = [];
        try {
            await scan(items, compileQuery(terms), controller.signal, (count, failed, best) => {
                if (controller.signal.aborted) return;
                progress.value = count;
                const done = count === items.length;
                if (!done && lastRender && performance.now() - lastRender < 500) return;
                lastRender = performance.now();
                // Reveal the first result without interrupting someone reading older messages.
                const reveal = !displayed.length && thread.scrollHeight - thread.clientHeight - thread.scrollTop < 20;
                if (best.some((hit, index) => displayed[index] !== hit)) {
                    results.replaceChildren(...best.map(card));
                    displayed = best.slice();
                }
                if (done) {
                    status.textContent = best.length ? `${scope} · أقرب النصوص (${best.length})` : failed ? '' : noMatch;
                    if (failed) status.textContent += ` تعذّر فحص ${failed} من ${items.length} من الكتب. أعد المحاولة لإكمال البحث.`;
                } else {
                    status.textContent = `${scope} · فُحص ${count} من ${items.length}`;
                }
                if (reveal) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
            });
        } catch (error) {
            if (!controller.signal.aborted) {
                controller.abort();
                console.error(error);
                status.textContent = 'تعذّر إكمال البحث. أعد المحاولة.';
            }
        } finally {
            if (active?.controller === controller) finish();
        }
    });

    input.addEventListener('input', updateComposer);
    examples.addEventListener('click', event => {
        if (!event.target.matches('button')) return;
        input.value = event.target.textContent;
        updateComposer();
        input.focus();
    });
    document.getElementById('newResearchChat').addEventListener('click', () => {
        cancel();
        messages.replaceChildren();
        welcome.hidden = false;
        thread.scrollTop = 0;
        input.value = '';
        updateComposer();
        focusChat();
    });
    stopButton.addEventListener('click', cancel);
    document.getElementById('closeResearchAssistant').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', cancel);
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });

    // The floating button can be moved away from reading and library controls.
    let drag = null;
    trigger.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        const { left, top } = trigger.getBoundingClientRect();
        drag = { x: event.clientX, y: event.clientY, left, top, moved: false };
        trigger.setPointerCapture(event.pointerId);
    });
    trigger.addEventListener('pointermove', event => {
        if (!drag || !trigger.hasPointerCapture(event.pointerId)) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
        drag.moved = true;
        trigger.style.left = Math.max(4, Math.min(drag.left + dx, innerWidth - trigger.offsetWidth - 4)) + 'px';
        trigger.style.top = Math.max(4, Math.min(drag.top + dy, innerHeight - trigger.offsetHeight - 4)) + 'px';
        trigger.style.right = trigger.style.bottom = 'auto';
    });
    window.addEventListener('resize', () => trigger.removeAttribute('style'));
    // Mobile keyboards can shrink only the visual viewport, leaving 100dvh unchanged.
    function sizeChat() {
        if (!dialog.open || !window.visualViewport) return;
        dialog.style.height = window.visualViewport.height + 'px';
        dialog.style.top = window.visualViewport.offsetTop + 'px';
    }
    window.visualViewport?.addEventListener('resize', sizeChat);
    window.visualViewport?.addEventListener('scroll', sizeChat);

    function focusChat() {
        const target = matchMedia('(pointer: coarse)').matches ? thread : input;
        target.focus({ preventScroll: true });
    }

    trigger.addEventListener('click', event => {
        if (event.detail && drag?.moved) return;
        dialog.showModal();
        sizeChat();
        focusChat();
    });
})();
