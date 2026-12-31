// Pure matching and ranking. All offsets refer to an unmodified source string.
const AssistantEngine = (() => {
    'use strict';
    const { normalize, words, stem, root, concepts, clusters } = AssistantLanguage;
    const badges = ['', 'تطابق بالمعنى', 'يجمع كل الكلمات', 'تطابق عباري'];
    const speakers = {
        sadiq: { label: 'الإمام الصادق', name: /(?:الامام )?(?:جعفر (?:بن محمد|الصادق)|الصادق)|اب[ايو] عبد ?الله/ },
        baqir: { label: 'الإمام الباقر', name: /(?:الامام )?(?:محمد الباقر|الباقر)|اب[ايو] جعفر(?! الثاني)/ },
        ali: { label: 'الإمام علي', name: /امير المومنين|(?:الامام )?علي بن ابي طالب|الامام علي/ }
    };
    function attribution(text) {
        const plain = words(text).join(' ');
        for (const [id, { name }] of Object.entries(speakers)) {
            const match = new RegExp('(?:^| )(?:عن|قال|سمعت|سالت|روي عن|يقول|عن مولانا) (?:' + name.source + ')(?: |$)').exec(plain);
            if (match && !/^(?:بن|ابن) /.test(plain.slice(match.index + match[0].length))) return id;
        }
        return '';
    }

    function isnadEnd(text) {
        if (!/^(?:[\d٠-٩ -]+)?(?:حدثنا|اخبرنا|حدثني|روي|عن |قال |سمعت|سالت|رو[اي] |.{0,120} بن .{0,60} عن )/.test(normalize(text))) return 0;
        const delimiter = /(?:ق[َُِ]*ال|يقول|فقال|قالت|أنه قال)[\u064b-\u065f]*(?:\s*\([^)]{1,32}\))?[\u064b-\u065f ]*[:：،]/g;
        const first = delimiter.exec(text);
        if (first && first.index < 500) return first.index + first[0].length;
        const colon = text.indexOf(':');
        return colon > 6 && colon < 260 ? colon + 1 : 0;
    }

    function term(word) {
        const key = stem(word);
        const synonyms = [...(concepts.get(key) || [])].flatMap(id => clusters[id]);
        return { word, key, family: root(key), synonyms: [...new Set(synonyms)],
            related: new Set(synonyms.map(name => stem(normalize(name)))), weight: 1 };
    }

    // One edit (insertion, deletion or substitution), with no distance matrix.
    function oneEdit(a, b) {
        if (Math.abs(a.length - b.length) > 1 || a === b) return false;
        if (a.length < b.length) return oneEdit(b, a);
        let i = 0;
        while (i < b.length && a[i] === b[i]) i++;
        return a.slice(i + 1) === b.slice(i + Number(a.length === b.length));
    }

    function compile(terms, mode) {
        const lookup = new Map();
        const families = new Map();
        const strict = mode === 'literal';
        const expanded = mode === 'expanded';
        terms.forEach((entry, index) => {
            if (expanded && entry.family) families.set(entry.family, index);
            if (expanded) entry.related.forEach(key => lookup.set(key, { index, kind: 'synonym' }));
        });
        terms.forEach(({ key, correction }, index) => {
            if (!strict) lookup.set(key, { index, kind: 'clitic' });
            if (correction) lookup.set(correction, { index, kind: 'typo' });
        });
        const exact = new Map(terms.map((entry, i) => [entry.word, i]));
        const cache = new Map();
        function classify(word) {
            if (cache.has(word)) return cache.get(word);
            const key = stem(word);
            let match = exact.has(word) ? { index: exact.get(word), kind: 'exact' } : lookup.get(key);
            if (!match && expanded && families.size) {
                const index = families.get(root(key));
                if (index !== undefined) match = { index, kind: 'root' };
            }
            if (cache.size >= 6000) cache.clear();
            cache.set(word, match);
            return match;
        }
        return { terms, classify, strict };
    }

    function score(text, query, speaker) {
        const hits = [];
        let position = 0;
        for (const token of text.matchAll(/[\u0621-\u065f\u0670\u06d6-\u06ed\u0671\u067e\u06a9\u06cc]+/g)) {
            const word = normalize(token[0]);
            if (!word || word === 'و') continue;
            const found = query.classify(word);
            if (found) hits.push({ ...found, position, start: token.index, end: token.index + token[0].length, word });
            position++;
        }
        const { terms, strict } = query;
        if (hits.length < terms.length) return null;
        // Minimal windows cover distinct query terms, never unrelated partial hits.
        let best;
        for (let i = 0; i < hits.length; i++) {
            const seen = new Set();
            let phrase = true;
            let lexical = true;
            for (let j = i; j < hits.length; j++) {
                const hit = hits[j];
                const distance = hit.position - hits[i].position;
                if (distance > Math.max(40, terms.length * 4)) break;
                seen.add(hit.index);
                lexical &&= hit.kind === 'exact' || hit.kind === 'clitic';
                // A leading conjunction may be attached to the first word or stand alone.
                phrase &&= hit.index === j - i && distance === j - i &&
                    (hit.kind === 'exact' || (!strict && j === i && hit.kind === 'clitic' &&
                        hit.word.replace(/^[وف]/, '') === terms[0].word.replace(/^[وف]/, '')));
                if (seen.size !== terms.length) continue;
                const tier = phrase ? 3 : lexical ? 2 : 1;
                if (strict && tier !== 3) break;
                const start = hits[i].start;
                const end = hit.end;
                // Favor the original inflections together over adjacent but
                // differently inflected words (e.g. يتعلم علومنا).
                const verbatim = tier === 2 && hits.slice(i, j + 1).every(x => x.kind === 'exact');
                const quality = (verbatim ? 45 : 0) + 60 / (distance - terms.length + 2) +
                    (/[()،؛.]/.test(text.slice(start, end)) ? 0 : 8);
                if (!best || tier > best.tier || (tier === best.tier && quality > best.quality)) {
                    best = { tier, start, end, quality };
                }
                break;
            }
        }
        if (!best) return null;
        // Keep the entire paragraph unless a long narrative has sentence boundaries.
        const before = text.slice(0, best.start);
        const left = text.length > 720 ? Math.max(0, before.search(/[^.!؟؛]*$/)) : 0;
        const after = text.slice(best.end);
        const stop = text.length > 720 ? after.search(/[.!؟؛](?:\s|$)/) : -1;
        const start = left + text.slice(left).search(/\S/);
        const excerpt = text.slice(start, stop < 0 ? text.length : best.end + stop + 1).trimEnd();
        const boundary = isnadEnd(excerpt);
        const source = attribution(excerpt.slice(0, Math.max(boundary, 200)));
        if (speaker && source !== speaker) return null;
        const marks = hits.filter(hit => hit.start >= start && hit.end <= start + excerpt.length)
            .map(hit => ({ ...hit, start: hit.start - start, end: hit.end - start }));
        // BM25-style saturation and length normalization. Tier is sorted separately.
        let relevance = best.quality + (boundary ? 4 : 0) + (excerpt.length > 70 ? 3 : 0);
        terms.forEach((term, index) => {
            const count = marks.filter(hit => hit.index === index).length;
            relevance += term.weight * count * 2.2 / (count + 1.2 * (0.25 + 0.75 * position / 65));
        });
        return { excerpt, marks, source, boundary, tier: best.tier, relevance, anchor: best.start - start };
    }

    // Compare word shingles around corresponding hits. This also handles editions
    // with different chains of transmission or different paragraph/page breaks.
    function fingerprint(hit) {
        const text = hit.excerpt.slice(hit.boundary).replace(/(^|\s)(لا|عند)(?=[يشن])/g, '$1$2 ');
        const tokens = words(text).filter(w => w.length > 1).map(stem);
        const start = Math.max(0, words(hit.excerpt.slice(hit.boundary, hit.anchor)).filter(w => w.length > 1).length - 5);
        const window = tokens.slice(start, start + 32);
        const pairs = new Set();
        for (let i = 1; i < window.length; i++) pairs.add(window[i - 1] + ' ' + window[i]);
        return { pairs, literal: tokens.join(' ') };
    }
    function duplicate(a, b) {
        if (a.literal === b.literal) return true;
        if (Math.min(a.pairs.size, b.pairs.size) < 6) return false;
        let overlap = 0;
        for (const pair of a.pairs) if (b.pairs.has(pair)) overlap++;
        return overlap / (a.pairs.size + b.pairs.size - overlap) >= 0.54;
    }
    function rank(hits, scoped) {
        const groups = [];
        const sorted = [...hits].sort((a, b) => b.tier - a.tier || b.relevance - a.relevance ||
            a.item.id.localeCompare(b.item.id) || a.index - b.index);
        for (const hit of sorted) {
            const signature = fingerprint(hit);
            const same = groups.find(group => duplicate(group.signature, signature));
            if (same) {
                if (![same.hit, ...same.others].some(x => x.item.id === hit.item.id && x.index === hit.index)) same.others.push(hit);
            } else {
                groups.push({ hit, signature, others: [] });
            }
        }
        const seen = new Map();
        for (const group of groups) {
            const name = group.hit.item.group;
            const n = seen.get(name) || 0;
            group.adjusted = group.hit.relevance - (scoped ? 0 : 7 * Math.log1p(n));
            seen.set(name, n + 1);
        }
        return groups.sort((a, b) => b.hit.tier - a.hit.tier || b.adjusted - a.adjusted);
    }
    return { badges, speakers, term, oneEdit, compile, score, rank };
})();
