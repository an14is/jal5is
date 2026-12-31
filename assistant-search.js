// Search plans retain only page offsets and a bounded set of verified passages.
const AssistantSearch = (() => {
    'use strict';
    // Parse in an inert template (no image loads, scripts or event handlers).
    // Preserve the source's inline text and use block boundaries to delimit passages.
    const template = document.createElement('template');
    function onPage(html, query, speaker) {
        if (!html) return [];
        template.innerHTML = html;
        const matches = [];
        let text = '';
        function flush(footnote = false) {
            if (text.trim() && !/t\.me\/jali4s/i.test(text)) {
                const match = AssistantEngine.score(text.trim(), query, speaker);
                if (match && footnote) match.relevance -= 8;
                if (match) matches.push(match);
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
        return matches;
    }

    const limit = 96;
    const engine = AssistantEngine;
    const compare = (a, b) => b.tier - a.tier || b.relevance - a.relevance ||
        a.item.id.localeCompare(b.item.id) || a.index - b.index;

    // A saved copy may be read, but research never opens or writes a cache.
    async function readBook(item, signal) {
        if (window.caches && isBookSavedOffline(item.id)) {
            try {
                const saved = await caches.match(getOfflineBookCacheUrl(item.id), { cacheName: OFFLINE_BOOKS_CACHE });
                const data = await saved?.json();
                if (Array.isArray(data?.pages)) return data;
            } catch { /* An evicted or unreadable copy can fall back to the library. */ }
        }
        const data = await fetchWithTimeout(item.path, { cache: 'no-store', signal },
            6500, response => response.ok ? response.json() : null);
        if (!Array.isArray(data?.pages)) throw Error('Missing book pages');
        return data;
    }

    async function scanBook(job, query, speaker, signal) {
        const { item } = job;
        const data = await readBook(item, signal);
        signal.throwIfAborted();
        const pages = sortedBookPages(data.pages);
        const hits = [];
        let lastYield = performance.now();
        for (const index of job.pages || pages.keys()) {
            if (performance.now() - lastYield > 14) {
                await new Promise(resolve => setTimeout(resolve, 0));
                signal.throwIfAborted();
                lastYield = performance.now();
            }
            if (!pages[index]) continue;
            const page = printedPageNumber(pages[index]);
            if (!Number.isFinite(page)) continue;
            const matches = onPage(pages[index].content, query, speaker);
            if (!matches.length) continue;
            let first = index;
            while (first > 0 && printedPageNumber(pages[first - 1]) === page) first--;
            const repeated = first < index || (index + 1 < pages.length && printedPageNumber(pages[index + 1]) === page);
            for (const match of matches) {
                hits.push({ ...match, item, page, index: index + 1, occurrence: index - first + 1, repeated });
            }
            if (hits.length > limit) hits.sort(compare).splice(limit / 2);
        }
        return hits.sort(compare).slice(0, 24);
    }

    async function plan(request, mode, signal) {
        try {
            const selection = await AssistantIndex.lookup(request.items, request.terms, mode, signal);
            return { ...selection, mode, indexed: true };
        } catch (error) {
            signal.throwIfAborted();
            // Offline, missing, or out-of-date index. Scan the active selection only.
            return { jobs: request.items.map(item => ({ item })), mode, indexed: false };
        }
    }

    async function run(request, signal, update, pending) {
        const hits = [];
        let failed = 0;
        let processed = 0;
        let selection = pending ? { ...pending, jobs: pending.jobs.slice() } : await plan(request, request.mode, signal);
        let corrected = '';
        async function consume() {
            const { jobs, mode, indexed } = selection;
            const query = engine.compile(request.terms, mode);
            const total = jobs.length;
            let done = 0;
            update({ total, done, failed, indexed, mode, hits });
            // Read broad matches in small batches. Further books can be requested
            // by "المزيد", without keeping any JSON payloads in session memory.
            while (jobs.length) {
                const batch = jobs.splice(0, 3);
                await Promise.all(batch.map(async job => {
                    try {
                        const found = await scanBook(job, query, request.speaker, signal);
                        hits.push(...found);
                        hits.sort(compare).splice(limit);
                    } catch (error) {
                        signal.throwIfAborted();
                        failed++;
                    }
                    update({ total, done: ++done, failed, indexed, mode, hits });
                }));
                if (total > 30 && done >= 9 && hits.length >= 12) break;
            }
            processed += done;
        }
        await consume();
        if (!pending && !hits.length && !failed && request.mode !== 'literal') {
            // First try an attested one-edit spelling, then semantic co-occurrence.
            const entry = selection.rarest;
            if (entry) {
                const suggestion = await AssistantIndex.correction(entry, signal).catch(() => null);
                signal.throwIfAborted();
                if (suggestion) {
                    entry.correction = suggestion.key;
                    selection = await plan(request, 'auto', signal);
                    await consume();
                    if (hits.length) corrected = suggestion.label;
                    else delete entry.correction;
                }
            }
            if (!hits.length && request.mode === 'auto' && request.terms.some(t => t.family || t.synonyms.length)) {
                selection = await plan(request, 'expanded', signal);
                await consume();
            }
        }
        signal.throwIfAborted();
        return { groups: engine.rank(hits, request.filters.length > 0), failed, processed, corrected,
            pending: selection.jobs.length ? selection : null };
    }
    return { run };
})();
