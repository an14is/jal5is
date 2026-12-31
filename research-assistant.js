// Standalone chat. Keep the engine, book metadata and index off the welcome screen.
(() => {
    'use strict';

    const scripts = ['library-data', 'assistant-language', 'assistant-engine', 'assistant-library',
        'assistant-index', 'assistant-search'];
    let loaded = 0;
    let loading;

    // Classic scripts share lexical bindings. Resume at the first failed download
    // and reuse any in-flight load if the user stops and immediately tries again.
    async function loadEngine() {
        while (loaded < scripts.length) {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = scripts[loaded] + '.js?v=9';
                script.onload = resolve;
                script.onerror = () => {
                    script.remove();
                    reject(Error('Could not load ' + script.src));
                };
                document.head.append(script);
            });
            loaded++;
        }
    }

    const page = document.getElementById('researchAssistant');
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

    function node(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function citation(hit) {
        const book = hit.item;
        const title = book.title || book.group;
        return [title, !title.includes(book.volume) && book.volume, `ص ${hit.page}`].filter(Boolean).join(' · ');
    }

    function readerURL(hit) {
        const url = new URL('index.html', document.baseURI);
        url.searchParams.set('book', hit.item.id);
        url.searchParams.set('page', hit.page);
        if (hit.repeated) url.searchParams.set('occ', hit.occurrence);
        return url;
    }

    function readerLink(hit, label = 'فتح الصفحة في الكتاب') {
        const link = node('a', '', label);
        const url = readerURL(hit);
        // Keep the URL short even for a long narration, with the match inside the quote.
        const start = Math.max(0, hit.anchor - 60);
        url.searchParams.set('quote', hit.excerpt.slice(start, start + 240));
        link.href = url.href;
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
                field.style.position = 'fixed';
                document.body.append(field);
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
        labels.append(node('span', 'research-tier', AssistantEngine.badges[hit.tier]));
        if (hit.source) labels.append(node('span', 'research-speaker', 'عن ' + AssistantEngine.speakers[hit.source].label + ' (ع)'));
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
        const author = counts(hits.map(x => AssistantLibrary.authorOf(x.item)), 1);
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
        const shared = hits.flatMap(hit => [...new Set(AssistantLanguage.words(hit.excerpt)
            .filter(w => w.length > 2 && !AssistantLibrary.stop.has(w) && !['عليه','السلام','الله','عبد','محمد','ابي','فقال'].includes(w)))]);
        const frequencies = new Map();
        for (const word of shared) frequencies.set(word, (frequencies.get(word) || 0) + 1);
        facts(details, [
            ['الكتب', counts(hits.map(x => x.item.group), 10)],
            ['النسبة الواردة', counts(hits.map(x => AssistantEngine.speakers[x.source]?.label))],
            ['الكلمات المشتركة', counts(shared.filter(w => frequencies.get(w) > 1), 8)],
            ['المطابقة', counts(hits.map(x => AssistantEngine.badges[x.tier]))]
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
        const scope = [...request.filters, AssistantEngine.speakers[request.speaker]?.label].filter(Boolean).join(' · ') || 'كل الكتب';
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
        if (speaker) chips.push('عن ' + AssistantEngine.speakers[speaker].label + ' فقط');
        reply.querySelector('.research-followups').append(...chips.map(label => action(label, () => chat(label, state))));
        memory = state;
    }

    async function chat(question, previous = memory) {
        if (active || !question) return;
        const view = appendTurn(question);
        const { turn, reply, status, progress } = view;
        view.stage = reply.querySelector('.research-stage');
        view.stats = reply.querySelector('.research-stats');
        input.value = '';
        requestAnimationFrame(() => {
            if (turn === messages.lastElementChild) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
        const controller = new AbortController();
        active = { controller, reply, status };
        reply.classList.add('is-searching');
        updateComposer();
        if (matchMedia('(pointer: coarse)').matches) input.blur();
        else input.focus({ preventScroll: true });
        progress.removeAttribute('value');
        try {
            status.textContent = 'تحديد نطاق البحث';
            loading ??= loadEngine().catch(error => {
                loading = null;
                throw error;
            });
            await loading;
            controller.signal.throwIfAborted();
            await AssistantLibrary.load(controller.signal);
            controller.signal.throwIfAborted();
            await respond(view, question, previous, controller.signal);
        } catch (error) {
            if (!controller.signal.aborted) {
                controller.abort();
                console.warn('Research failed', error);
                status.textContent = 'تعذّر إكمال البحث. أعد المحاولة.';
                if (!input.value) input.value = question;
            }
        } finally {
            if (active?.controller === controller) finish();
        }
    }

    async function respond(view, question, previous, signal) {
        const { turn, status, progress, results } = view;
        const intent = AssistantLanguage.words(question).join(' ');
        const more = /^(المزيد|غيرها)$/.test(intent);
        const bibliography = intent === 'المصادر فقط';
        const summary = intent === 'لخص النتايج';
        const mode = intent === 'وسع بالمعاني' ? 'expanded' : intent === 'بالنص الحرفي فقط' ? 'literal' : '';
        if (!previous && (mode || more || summary || bibliography)) {
            status.textContent = 'ابدأ بسؤال عن موضوع في المكتبة.';
            return;
        }
        if (summary || bibliography) return display(view, previous, summary ? 'summary' : 'sources');
        let request = mode || more ? { ...previous.request } : AssistantLibrary.parseQuestion(question);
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
                request.terms = request.terms.map(t => AssistantEngine.term(t.word));
            }
            if (!request.terms.length && previous && (request.filters.length || request.speaker)) {
                request.terms = previous.request.terms.map(t => AssistantEngine.term(t.word));
                request.mode = previous.request.mode;
                if (request.speaker && !request.filters.length) {
                    request.filters = previous.request.filters;
                    request.items = previous.request.items;
                    view.scope = steps(view, request);
                    view.stage.textContent = 'تصفية المواضع السابقة بحسب النسبة الواردة';
                    const hits = sources(previous.groups).filter(hit => hit.source === request.speaker);
                    return display(view, { request, groups: AssistantEngine.rank(hits, !!request.filters.length), offset: 0 });
                }
            }
            if (!request.terms.length) {
                status.textContent = 'اكتب موضوعًا للبحث عنه في المكتبة.';
                input.focus();
                return;
            }
            view.scope = steps(view, request);
        }
        let lastRender = 0;
        const outcome = await AssistantSearch.run(request, signal, info => {
            if (signal.aborted) return;
            const { done, total, hits, indexed } = info;
            progress.max = total || 1;
            progress.value = done;
            view.stage.textContent = indexed ? `فهرس المكتبة · ${total} من ${request.items.length} كتابًا` : 'فحص تدريجي دون الفهرس';
            status.textContent = `فحص الكتب · ${done} من ${total}`;
            if (!hits.length || performance.now() - lastRender < 450) return;
            lastRender = performance.now();
            const reveal = !results.childElementCount && thread.scrollHeight - thread.clientHeight - thread.scrollTop < 40;
            const groups = AssistantEngine.rank(hits, !!request.filters.length).slice(0, batchSize);
            view.stats.textContent = statistics(groups);
            results.replaceChildren(...groups.map(card));
            if (reveal) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
        }, pending);
        if (signal.aborted) return;
        const reveal = !results.childElementCount && thread.scrollHeight - thread.clientHeight - thread.scrollTop < 40;
        view.stage.textContent += ` · اكتمل ترتيب النتائج وتجميع المصادر بعد فحص ${outcome.processed} كتابًا`;
        display(view, { ...outcome, request, offset: 0 });
        if (reveal) turn.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        chat(input.value.trim());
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
        memory = null;
        messages.replaceChildren();
        welcome.hidden = false;
        thread.scrollTop = 0;
        input.value = '';
        updateComposer();
        focusChat();
    });
    stopButton.addEventListener('click', cancel);
    window.addEventListener('pagehide', cancel);

    // Mobile keyboards can shrink only the visual viewport, leaving 100dvh unchanged.
    function sizeChat() {
        if (!window.visualViewport) return;
        page.style.height = window.visualViewport.height + 'px';
        page.style.top = window.visualViewport.offsetTop + 'px';
    }
    window.visualViewport?.addEventListener('resize', sizeChat);
    window.visualViewport?.addEventListener('scroll', sizeChat);

    function focusChat() {
        // Avoid opening the soft keyboard or moving focus to the scroll region on touchscreens.
        if (!matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true });
    }

    sizeChat();
    focusChat();
})();
