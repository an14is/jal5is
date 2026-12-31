// Index data is a filter, never a source of quotations or citations.
const AssistantIndex = (() => {
    'use strict';
    const { shard, buckets, normalize, stem, clusters, concepts } = AssistantLanguage;
    const { oneEdit } = AssistantEngine;
    const version = 2;
    const cache = new Map();

    async function read(name, signal) {
        if (cache.has(name)) return cache.get(name);
        const data = await fetchWithTimeout('./assets/assistant-index/' + name + '.json',
            { signal, cache: 'no-store' }, 6000, response => response.ok ? response.json() : null);
        if (!data || (name !== 'spellings' && data.version !== version)) throw Error('Unavailable index');
        if (typeof name === 'number' && (name !== data.index || !data.rows)) throw Error('Wrong shard');
        // Bound the session cache even across many independent questions.
        if (cache.size >= 8) cache.delete(cache.keys().next().value);
        cache.set(name, data);
        return data;
    }

    function decode(data, size) {
        const bits = new Uint8Array(Math.ceil(size / 8));
        let count = 0;
        if (data) {
            const dense = data.startsWith('.');
            const encoded = atob(dense ? data.slice(1) : data);
            if (dense && encoded.length !== bits.length) throw Error('Invalid bitset');
            let n = 0, shift = 0;
            for (let i = 0; i < encoded.length; i++) {
                const byte = encoded.charCodeAt(i);
                if (dense) {
                    bits[i] = byte;
                    for (let x = byte; x; x &= x - 1) count++;
                } else {
                    n += (byte & 127) << shift;
                    if (n >= size || shift > 21) throw Error('Invalid posting');
                    if (byte & 128) shift += 7;
                    else {
                        shift = 0;
                        bits[n >> 3] |= 1 << (n & 7);
                        count++;
                    }
                }
            }
            if (shift) throw Error('Truncated posting');
        }
        return { bits, count, has: n => !!(bits[n >> 3] & (1 << (n & 7))) };
    }

    function candidateBooks(catalog, items, rows, expanded) {
        const available = new Map(items.map(item => [item.id, item]));
        const jobs = [];
        // A byte per printed page, including every duplicate in stable source order.
        for (const [id, [name, start]] of catalog.books.entries()) {
            const item = available.get(name);
            if (!item) continue;
            const end = catalog.books[id + 1]?.[1] ?? catalog.pages;
            const pages = [];
            let semantic = expanded;
            for (const row of rows) {
                if (!row.related.some(set => set.has(id)) && !row.lexical.bits.subarray(start, end).some(Boolean)) {
                    semantic = false;
                    break;
                }
            }
            for (let n = start; n < end; n++) {
                let mask = 255;
                for (const row of rows) mask &= row.lexical.bits[n];
                if (mask) pages.push(n - start);
            }
            if (semantic || pages.length) jobs.push({ item, pages: semantic ? null : pages, priority: pages.length });
        }
        return jobs.sort((a, b) => b.priority - a.priority);
    }

    async function lookup(items, terms, mode, signal) {
        const catalog = await read('catalog', signal);
        const ids = new Set(catalog.books.map(([name]) => name));
        if (catalog.buckets !== buckets || items.some(item => !ids.has(item.id))) throw Error('Catalog changed');
        // Three lexical anchors suffice even for long quotations. Every other
        // term is verified in the actual narration. Reserve one shard for a typo.
        const anchors = [...terms].sort((a, b) => b.key.length - a.key.length).slice(0, 3);
        const files = new Map();
        for (const entry of anchors) {
            const key = entry.correction || entry.key;
            const index = shard(key);
            if (!files.has(index)) files.set(index, read(index, signal));
        }
        await Promise.all(files.values());
        const rows = await Promise.all(anchors.map(async entry => {
            const key = entry.correction || entry.key;
            const { rows } = await files.get(shard(key));
            const lexical = decode(rows[key], catalog.pages * buckets);
            entry.weight = Math.log(1 + (catalog.pages * buckets + 1) / (lexical.count + 1));
            const related = [rows['~' + entry.family], ...[...(concepts.get(key) || [])]
                .map(id => catalog.meanings[id])].filter(Boolean).map(row => decode(row, ids.size));
            return { lexical, related, entry };
        }));
        return {
            jobs: candidateBooks(catalog, items, rows, mode === 'expanded'),
            rarest: rows.sort((a, b) => a.lexical.count - b.lexical.count)[0].entry
        };
    }

    async function correction(entry, signal) {
        if (entry.word.length < 4) return null;
        const vocabulary = await read('spellings', signal);
        const alternatives = [...new Set([...clusters.flat(), ...vocabulary])];
        let best = null;
        for (const label of alternatives) {
            const word = normalize(label);
            const key = stem(word);
            if (key === entry.key) continue;
            const raw = oneEdit(entry.word, word);
            if (!raw && !oneEdit(entry.key, key)) continue;
            let quality = Number(raw) * 4 + Number(concepts.has(key)) * 2;
            for (let i = 0; i < Math.min(key.length, entry.key.length) && key[i] === entry.key[i]; i++) quality++;
            if (!best || best.quality < quality) best = { label, key, quality };
        }
        return best;
    }
    return { lookup, correction };
})();
