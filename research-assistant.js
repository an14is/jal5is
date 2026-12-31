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

    const { normalize, words } = AssistantLanguage;
    const engine = AssistantEngine;
    const stop = new Set(words(`
        أريد أود أبحث ابحث هات أعطني اعرض اذكر أخبرني أرني أرجو فضلا رجاء من فضلك لي
        أحاديث الأحاديث حديث الحديث رواية روايات الروايات الرواية نص نصوص النصوص أقوال
        ما ماذا معنى هو هي هل يوجد توجد ورد وردت جاء قيل قال يقول هناك أين كيف عن في حول بشأن
        على إلى هذا هذه التي الذي و أو كتاب كتب باب موضوع بخصوص عند لدى مكتبة المكتبة
        طيني انطيني جيبلي جيب شنو اكو شلون ممكن عدكم فقط مصادر المؤلف
    `));
    function authorOf(item) {
        return item.author || allBooksManifest[item.id]?.author_name || AUTHORS_BY_WORK.get(item.id.replace(/_\d+$/, ''));
    }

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
            const author = authorOf(item);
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
        let speaker = '';
        for (let i = 0; i < tokens.length; i++) {
            if (tokens[i] === 'عن') {
                const next = i + (tokens[i + 1] === 'الامام' ? 2 : 1);
                const who = { الصادق: 'sadiq', الباقر: 'baqir', علي: 'ali' }[tokens[next]];
                if (who) {
                    speaker = who;
                    i = next;
                    continue;
                }
            }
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
        return { items, filters, terms: [...new Set(terms)].map(engine.term), speaker, mode: 'auto' };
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

    function node(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function citation(hit) {
        const book = allBooksManifest[hit.item.id];
        const title = hit.item.title || hit.item.group;
        return [title, !title.includes(book.volume) && book.volume, `ص ${hit.page}`].filter(Boolean).join(' · ');
    }

    function readerURL(hit) {
        const url = new URL(location.pathname, location.origin);
        url.searchParams.set('book', hit.item.id);
        url.searchParams.set('page', hit.page);
        if (hit.repeated) url.searchParams.set('occ', hit.occurrence);
        return url;
    }

    function readerLink(hit, label = 'فتح الصفحة في الكتاب') {
        const link = node('a', '', label);
        const url = readerURL(hit);
        url.searchParams.set('quote', hit.excerpt.slice(0, 1200));
        link.href = url.href;
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openPassage(hit);
        });
        return link;
    }

    function action(text, callback) {
        const button = node('button', '', text);
        button.type = 'button';
        button.addEventListener('click', callback);
        return button;
    }

    function copyButton(label, getText) {
        const button = action(label, async () => {
            try {
                await navigator.clipboard.writeText(getText());
                button.textContent = 'تم النسخ';
            } catch {
                const field = node('textarea');
                field.value = getText();
                dialog.append(field);
                field.select();
                button.textContent = document.execCommand('copy') ? 'تم النسخ' : 'تعذّر النسخ';
                field.remove();
            }
            setTimeout(() => { button.textContent = label; }, 1800);
        });
        return button;
    }

    function quotation(hit) {
        const quote = node('blockquote');
        function segment(start, end, className) {
            const span = node('span', className);
            let offset = start;
            for (const mark of hit.marks) {
                if (mark.start < start || mark.start >= end) continue;
                span.append(hit.excerpt.slice(offset, mark.start),
                    node('mark', 'search-highlight match-' + mark.kind, hit.excerpt.slice(mark.start, mark.end)));
                offset = mark.end;
            }
            span.append(hit.excerpt.slice(offset, end));
            quote.append(span);
        }
        if (hit.boundary) segment(0, hit.boundary, 'research-isnad');
        segment(hit.boundary, hit.excerpt.length, 'research-matn');
        return quote;
    }

    function card({ hit, others }) {
        const article = node('article', 'research-card');
        const labels = node('div', 'research-labels');
        labels.append(node('span', 'research-tier', engine.badges[hit.tier]));
        if (hit.source) labels.append(node('span', 'research-speaker', 'عن ' + engine.speakers[hit.source].label + ' (ع)'));
        article.append(labels, quotation(hit));
        const footer = node('footer');
        footer.append(node('cite', '', citation(hit)), readerLink(hit),
            copyButton('نسخ مع المصدر', () => [hit.excerpt, citation(hit), readerURL(hit)].join('\n')));
        article.append(footer);
        if (others.length) {
            const details = node('details', 'research-duplicates');
            details.append(node('summary', '', `وردت أيضاً في ${others.length} مصادر أخرى`));
            for (const source of others) details.append(readerLink(source, citation(source)));
            article.append(details);
        }
        return article;
    }

    const sources = groups => groups.flatMap(group => [group.hit, ...group.others]);
    function uniqueSources(groups) {
        return [...new Map(sources(groups).map(hit => [readerURL(hit).href, hit])).values()];
    }
    function report(groups) {
        return uniqueSources(groups).map((hit, i) => `${i + 1}. ${citation(hit)}\n${readerURL(hit)}`).join('\n');
    }

    function counts(values, max = 3) {
        const map = new Map();
        for (const value of values) if (value) map.set(value, (map.get(value) || 0) + 1);
        return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, max)
            .map(([key, count]) => `${key} (${count})`).join('، ');
    }

    function statistics(groups) {
        const hits = sources(groups);
        const exact = hits.filter(x => x.tier === 3).length;
        const author = counts(hits.map(x => authorOf(x.item)), 1);
        return [`تطابق عباري (${exact})`, `مواضع مكررة (${hits.length - groups.length})`,
            counts(hits.map(x => x.item.group), 2), author].filter(Boolean).join(' · ');
    }

    function facts(container, entries) {
        for (const [label, value] of entries) {
            if (value) container.append(node('dt', '', label), node('dd', '', value));
        }
    }
    function extractive(groups) {
        const hits = sources(groups);
        const details = node('dl', 'research-summary');
        const shared = hits.flatMap(hit => [...new Set(words(hit.excerpt)
            .filter(w => w.length > 2 && !stop.has(w) && !['عليه','السلام','الله','عبد','محمد','ابي','فقال'].includes(w)))]);
        const frequencies = new Map();
        for (const word of shared) frequencies.set(word, (frequencies.get(word) || 0) + 1);
        facts(details, [
            ['الكتب', counts(hits.map(x => x.item.group), 10)],
            ['النسبة الواردة', counts(hits.map(x => engine.speakers[x.source]?.label))],
            ['الكلمات المشتركة', counts(shared.filter(w => frequencies.get(w) > 1), 8)],
            ['المطابقة', counts(hits.map(x => engine.badges[x.tier]))]
        ]);
        return details;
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

    const batchSize = 5;
    const noMatch = 'لم يُعثر على نص مطابق في كتب المكتبة الحالية. جرّب عبارة أوسع أو احذف اسم الكتاب.';
    let memory = null;

    function steps(view, request) {
        const details = view.reply.querySelector('.research-steps');
        details.hidden = false;
        const scope = [...request.filters, engine.speakers[request.speaker]?.label].filter(Boolean).join(' · ') || 'كل الكتب';
        const unique = values => [...new Set(values.filter(Boolean))].join('، ');
        facts(details.querySelector('dl'), [
            ['الكلمات', unique(request.terms.map(t => t.word))],
            ['الجذور المحتملة', unique(request.terms.map(t => t.family))],
            ['المعاني القريبة', request.mode !== 'literal' && unique(request.terms.flatMap(t => t.synonyms))],
            ['النطاق', scope],
            ['المطابقة', request.mode === 'literal' ? 'النص الحرفي' : request.mode === 'expanded' ? 'توسيع بالمعاني' : 'تلقائية']
        ]);
        view.status.textContent = 'تحديد الكتب المرشحة';
        view.stage.textContent = 'مطابقة الكلمات مع فهرس المكتبة';
        return scope;
    }

    function display(view, state, format = 'cards') {
        const { request, groups, offset, pending, corrected, failed } = state;
        const current = groups.slice(offset, offset + batchSize);
        const { results, status, reply } = view;
        const items = uniqueSources(current);
        results.replaceChildren();
        if (format === 'sources') {
            const list = node('ol', 'research-bibliography');
            for (const hit of items) {
                const li = node('li');
                li.append(readerLink(hit, citation(hit)));
                list.append(li);
            }
            results.append(list);
            status.textContent = `المصادر (${items.length})`;
        } else if (format === 'summary') {
            results.append(extractive(current));
            status.textContent = 'خلاصة النتائج المعروضة';
        } else {
            if (current.length) {
                status.textContent = `${view.scope} · النتائج ${offset + 1}–${offset + current.length}`;
                view.stats.textContent = statistics(current);
                results.append(...current.map(card));
            } else {
                status.textContent = failed ? 'تعذّر إكمال البحث.' : noMatch;
                view.stats.textContent = '';
            }
            if (failed) status.textContent += ` تعذّر فحص ${failed} من الكتب.`;
            if (corrected && current.length) {
                const notice = reply.querySelector('.research-correction');
                notice.textContent = 'بحثت أيضاً عن: ' + corrected;
                notice.hidden = false;
            }
        }
        if (items.length) {
            reply.querySelector('.research-tools').append(copyButton('تصدير النتائج كمراجع', () => report(current)));
        }
        const chips = [];
        if (offset + batchSize < groups.length || pending) chips.push('المزيد');
        if (items.length && format !== 'sources') chips.push('المصادر فقط');
        if (items.length && format !== 'summary') chips.push('لخّص النتائج');
        if (request.mode !== 'expanded') chips.push('وسّع بالمعاني');
        if (request.mode !== 'literal' && items.length) chips.push('بالنص الحرفي فقط');
        if (!request.filters.length) chips.push('في الكافي فقط');
        const speaker = items.find(hit => hit.source && hit.source !== request.speaker)?.source;
        if (speaker) chips.push('عن ' + engine.speakers[speaker].label + ' فقط');
        reply.querySelector('.research-followups').append(...chips.map(label => action(label, () => chat(label, state))));
        memory = state;
    }

    async function chat(question, previous = memory) {
        if (active || !question) return;
        stopVoice();
        const view = appendTurn(question);
        const { turn, reply, status, progress, results } = view;
        view.stage = reply.querySelector('.research-stage');
        view.stats = reply.querySelector('.research-stats');
        input.value = '';
        updateComposer();
        requestAnimationFrame(() => {
            if (turn === messages.lastElementChild) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
        if (!libraryManifestReady) {
            status.textContent = 'فهرس المكتبة غير جاهز. أعد المحاولة بعد تحميله.';
            return;
        }
        const intent = words(question).join(' ');
        const more = /^(المزيد|غيرها)$/.test(intent);
        const bibliography = intent === 'المصادر فقط';
        const summary = intent === 'لخص النتايج';
        const mode = intent === 'وسع بالمعاني' ? 'expanded' : intent === 'بالنص الحرفي فقط' ? 'literal' : '';
        if (!previous && (mode || more || summary || bibliography)) {
            status.textContent = 'ابدأ بسؤال عن موضوع في المكتبة.';
            return;
        }
        if (summary || bibliography) return display(view, previous, summary ? 'summary' : 'sources');
        let request = mode || more ? { ...previous.request } : parseQuestion(question);
        let pending;
        if (more) {
            const offset = previous.offset + batchSize;
            view.scope = steps(view, request);
            if (offset < previous.groups.length) {
                view.stage.textContent = 'الدفعة التالية من النتائج المرتبة';
                return display(view, { ...previous, offset });
            }
            if (!previous.pending) {
                status.textContent = 'لا توجد نتائج أخرى لهذا البحث.';
                return;
            }
            pending = previous.pending;
        } else {
            if (mode) {
                request.mode = mode;
                request.terms = request.terms.map(t => engine.term(t.word));
            }
            if (!request.terms.length && previous && (request.filters.length || request.speaker)) {
                request.terms = previous.request.terms.map(t => engine.term(t.word));
                request.mode = previous.request.mode;
                if (request.speaker && !request.filters.length) {
                    request.filters = previous.request.filters;
                    request.items = previous.request.items;
                    view.scope = steps(view, request);
                    view.stage.textContent = 'تصفية المواضع السابقة بحسب النسبة الواردة';
                    const hits = sources(previous.groups).filter(hit => hit.source === request.speaker);
                    return display(view, { request, groups: engine.rank(hits, !!request.filters.length), offset: 0 });
                }
            }
            if (!request.terms.length) {
                status.textContent = 'اكتب موضوعًا للبحث عنه في المكتبة.';
                input.focus();
                return;
            }
            view.scope = steps(view, request);
        }
        const controller = new AbortController();
        active = { controller, reply, status };
        reply.classList.add('is-searching');
        updateComposer();
        if (matchMedia('(pointer: coarse)').matches) input.blur();
        else input.focus({ preventScroll: true });
        progress.removeAttribute('value');
        let lastRender = 0;
        try {
            const outcome = await AssistantSearch.run(request, controller.signal, info => {
                if (controller.signal.aborted) return;
                const { done, total, hits, indexed } = info;
                progress.max = total || 1;
                progress.value = done;
                view.stage.textContent = indexed ? `فهرس المكتبة · ${total} من ${request.items.length} كتابًا` : 'فحص تدريجي دون الفهرس';
                status.textContent = `فحص الكتب · ${done} من ${total}`;
                if (!hits.length || performance.now() - lastRender < 450) return;
                lastRender = performance.now();
                const reveal = !results.childElementCount && thread.scrollHeight - thread.clientHeight - thread.scrollTop < 40;
                const groups = engine.rank(hits, !!request.filters.length).slice(0, batchSize);
                view.stats.textContent = statistics(groups);
                results.replaceChildren(...groups.map(card));
                if (reveal) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
            }, pending);
            if (controller.signal.aborted) return;
            const reveal = !results.childElementCount && thread.scrollHeight - thread.clientHeight - thread.scrollTop < 40;
            view.stage.textContent += ` · اكتمل ترتيب النتائج وتجميع المصادر بعد فحص ${outcome.processed} كتابًا`;
            display(view, { ...outcome, request, offset: 0 });
            if (reveal) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
        } catch (error) {
            if (!controller.signal.aborted) {
                controller.abort();
                console.error(error);
                status.textContent = 'تعذّر إكمال البحث. أعد المحاولة.';
            }
        } finally {
            if (active?.controller === controller) finish();
        }
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        chat(input.value.trim());
    });

    // Never allow a browser to fall back to a network speech recognizer.
    let voice;
    const mic = document.getElementById('researchMic');
    function stopVoice() {
        if (voice) voice.abort();
        voice = null;
        mic.setAttribute('aria-pressed', 'false');
    }
    async function enableLocalSpeech() {
        const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!Speech?.available || !('processLocally' in Speech.prototype)) return;
        for (const lang of ['ar-IQ', 'ar-SA']) {
            if (await Speech.available({ langs: [lang], processLocally: true }) !== 'available') continue;
            mic.hidden = false;
            mic.addEventListener('click', () => {
                if (voice) return stopVoice();
                const recognizer = new Speech();
                recognizer.processLocally = true;
                recognizer.lang = lang;
                recognizer.onresult = event => {
                    if (voice !== recognizer) return;
                    input.value = event.results[0][0].transcript.slice(0, input.maxLength);
                    updateComposer();
                    input.focus();
                };
                recognizer.onend = () => {
                    if (voice !== recognizer) return;
                    voice = null;
                    mic.setAttribute('aria-pressed', 'false');
                };
                voice = recognizer;
                mic.setAttribute('aria-pressed', 'true');
                try { recognizer.start(); } catch { stopVoice(); }
            });
            return;
        }
    }
    enableLocalSpeech().catch(() => { mic.hidden = true; });

    input.addEventListener('input', updateComposer);
    examples.addEventListener('click', event => {
        if (!event.target.matches('button')) return;
        input.value = event.target.textContent;
        updateComposer();
        input.focus();
    });
    document.getElementById('newResearchChat').addEventListener('click', () => {
        cancel();
        stopVoice();
        memory = null;
        messages.replaceChildren();
        welcome.hidden = false;
        thread.scrollTop = 0;
        input.value = '';
        updateComposer();
        focusChat();
    });
    stopButton.addEventListener('click', cancel);
    document.getElementById('closeResearchAssistant').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { cancel(); stopVoice(); });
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
