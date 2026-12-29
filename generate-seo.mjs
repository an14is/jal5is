import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const BASE_URL = 'https://jalisalkulayni-maker.github.io/jal5is';
const MAX_URLS_PER_SITEMAP = 45000;

// Match the reader's MANIFEST_FILES in merge order. The admin PWA manifest
// and unregistered JSON files are never catalog sources.
const READER_MANIFESTS = [
  'manifest.json',
  'data/manifests/root/manifest_2.json',
  'data/manifests/data/manifest_2.json',
  'data/manifests/data3/manifest.json',
  'data/manifests/data3/manifest_3.json',
  'data/manifests/data4/manifest_4.json',
  'data/manifests/data5/manifest_5.json',
  'data/manifests/data6/manifest_6.json',
];

function normalizeArabic(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670ـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function stripHtml(html) {
  return String(html ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function snippet(text, max = 180) {
  const t = stripHtml(text);
  if (t.length <= max) return t;
  return t.slice(0, max - 1).trimEnd() + '…';
}

function slugify(value, fallback = 'item') {
  let s = normalizeArabic(value)
    .toLowerCase()
    .replace(/[^\u0600-\u06ffa-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
  return s || fallback;
}

function stableHash(value) {
  let h = 2166136261;
  for (const ch of String(value)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

async function readJson(file) {
  try {
    const text = await fs.readFile(file, 'utf8');
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function normalizeManifest(raw) {
  if (!raw) return {};
  if (Array.isArray(raw)) {
    const out = {};
    raw.forEach((book, i) => {
      if (!book || typeof book !== 'object') return;
      const id = String(book.id || book.book_id || book.slug || `book_${i + 1}`);
      out[id] = book;
    });
    return out;
  }
  if (raw.books && typeof raw.books === 'object') return normalizeManifest(raw.books);
  if (raw.data && typeof raw.data === 'object') return normalizeManifest(raw.data);
  if (typeof raw === 'object') return raw;
  return {};
}

function getTitle(book, id) {
  return String(book?.title || book?.name || book?.book_title || id || 'كتاب').trim();
}

// The catalog usually credits authors on the opening pages, not in JSON metadata.
// These keys are exact work IDs without the final volume number. Keep disputed
// attributions and anonymous collections out of the fallback.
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

function getAuthor(book) {
  const explicit = String(book?.author || book?.writer || book?.authors || book?.author_name || '').trim();
  const work = String(book?.id || '').replace(/_\d+$/, '');
  return explicit || AUTHORS_BY_WORK.get(work) || '';
}

function getCategory(book) {
  return String(book?.category || book?.section || book?.topic || '').trim();
}

function getToc(book) {
  return Array.isArray(book?.toc) ? book.toc : [];
}

function pageNumber(page, index) {
  const digits = String(page?.page_number ?? page?.page ?? index + 1)
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660)
    .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0);
  const n = Number(digits);
  return Number.isFinite(n) ? n : index + 1;
}

function mergeBook(target, incoming) {
  if (!incoming || typeof incoming !== 'object') return target;
  if (!target) return { ...incoming };
  const out = { ...target, ...incoming };
  for (const key of ['pages', 'toc']) {
    if (Array.isArray(target[key]) && !Array.isArray(incoming[key])) out[key] = target[key];
  }
  if (target.cover && !incoming.cover) out.cover = target.cover;
  return out;
}

async function loadCatalog() {
  const books = new Map();
  let manifests = 0;
  for (const file of READER_MANIFESTS) {
    const raw = await readJson(path.join(ROOT, file));
    if (!raw) continue;
    manifests++;
    const folder = file === 'manifest.json' ? 'root' : path.basename(path.dirname(file));
    for (const [id, entry] of Object.entries(normalizeManifest(raw))) {
      if (!entry || typeof entry !== 'object' || /[\\/]/.test(id)) continue;
      const record = books.get(id) || { book: null, paths: new Set() };
      record.book = mergeBook(record.book, { ...entry, id });
      // Both manifest_2 files list books split between root/ and data/.
      // Only look for an exact ID in directories that registered it.
      const upload = `./data/books/${id}.json`;
      const source = entry.json_url === upload || entry.file === upload
        ? upload : `data/books/${folder}/${id}.json`;
      record.paths.add(path.join(ROOT, source));
      books.set(id, record);
    }
  }
  if (!books.size) throw new Error('No books found in the reader catalog');
  return { books, manifests };
}

async function resolveBook({ book, paths }) {
  if (Array.isArray(book.pages)) return book;
  for (const file of [...paths].reverse()) {
    const data = await readJson(file);
    if (data) return mergeBook(data, book);
  }
  if (book.pdf_url) return book;
  throw new Error(`Missing JSON for catalog book ${book.id}`);
}

// Remove obsolete generated book pages without deleting other files under books/.
async function removeStaleBookPages(usedSlugs) {
  const root = path.join(ROOT, 'books');
  for (const entry of await fs.readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || usedSlugs.has(entry.name)) continue;
    const dir = path.join(root, entry.name);
    const files = await fs.readdir(dir);
    if (files.length !== 1 || files[0] !== 'index.html') continue;
    const file = path.join(dir, 'index.html');
    const html = await fs.readFile(file, 'utf8');
    if (html.includes('"@type": "Book"') && html.includes(`<link rel="canonical" href="${BASE_URL}/books/`)) {
      await fs.unlink(file);
      await fs.rmdir(dir);
    }
  }
}

function bookSchema(book, url) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: getTitle(book, book.id),
    inLanguage: 'ar',
    url,
  };
  const author = getAuthor(book);
  if (author) data.author = { '@type': 'Person', name: author };
  return data;
}

function htmlDoc({ title, description, canonical, body, schema }) {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const schemaText = JSON.stringify(schema ?? {}, null, 2).replace(/<\//g, '<\\/');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle}</title>
<meta name="description" content="${safeDesc}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<link rel="canonical" href="${escapeHtml(canonical)}">
<meta property="og:type" content="article">
<meta property="og:locale" content="ar_IQ">
<meta property="og:site_name" content="جليس الكليني">
<meta property="og:title" content="${safeTitle}">
<meta property="og:description" content="${safeDesc}">
<meta property="og:url" content="${escapeHtml(canonical)}">
<style>
body{margin:0;background:#07100c;color:#f4edda;font-family:Arial,"Noto Naskh Arabic",sans-serif;line-height:2}
main{max-width:920px;margin:auto;padding:32px 18px 80px}
header{border-bottom:1px solid rgba(212,175,55,.28);padding-bottom:18px;margin-bottom:22px}
h1{font-size:clamp(24px,5vw,38px);line-height:1.5;margin:0 0 12px;color:#f5d77f}
h2{color:#f5d77f;margin-top:32px}
.meta{color:#b8b0a0;font-size:14px}
.content{background:#0c1712;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:22px;overflow:auto}
.content img{max-width:100%;height:auto}.content a{color:#f5d77f}
nav{margin-top:24px;display:flex;gap:10px;flex-wrap:wrap}nav a{display:inline-block;padding:8px 12px;border:1px solid rgba(212,175,55,.3);border-radius:9px;color:#f5d77f;text-decoration:none}
footer{margin-top:30px;color:#8f988f;font-size:12px;text-align:center}
</style>
<script type="application/ld+json">${schemaText}</script>
</head>
<body><main>${body}<footer>خزانة علوم العترة — جليس الكليني</footer></main></body></html>`;
}

async function ensureDir(dir) { await fs.mkdir(dir, { recursive: true }); }
async function writeFile(file, content) { await ensureDir(path.dirname(file)); await fs.writeFile(file, content, 'utf8'); }

async function main() {
  const { books, manifests } = await loadCatalog();

  const generated = [];
  const usedSlugs = new Set();
  const bookRows = [];
  const authorMap = new Map();
  const topicMap = new Map();

  for (const dir of ['pages', 'authors', 'topics']) {
    await fs.rm(path.join(ROOT, dir), { recursive: true, force: true });
  }
  await ensureDir(path.join(ROOT, 'books'));

  const sorted = [...books.values()].sort((a, b) => getTitle(a.book, a.book.id).localeCompare(getTitle(b.book, b.book.id), 'ar'));
  for (const record of sorted) {
    const book = await resolveBook(record);
    const id = book.id;
    const title = getTitle(book, id);
    let baseSlug = slugify(title, slugify(id, 'book'));
    let slug = baseSlug;
    if (usedSlugs.has(slug)) slug = `${baseSlug}-${stableHash(id)}`;
    usedSlugs.add(slug);

    const bookUrl = `${BASE_URL}/books/${encodeURIComponent(slug)}/`;
    const author = getAuthor(book);
    const category = getCategory(book);
    if (author) {
      const key = author; if (!authorMap.has(key)) authorMap.set(key, []); authorMap.get(key).push({title, url:bookUrl});
    }
    if (category) {
      const key = category; if (!topicMap.has(key)) topicMap.set(key, []); topicMap.get(key).push({title, url:bookUrl});
    }

    const pages = Array.isArray(book.pages) ? [...book.pages].sort((a,b)=>pageNumber(a,0)-pageNumber(b,0)) : [];
    const toc = getToc(book);
    const tocHtml = toc.slice(0, 80).map(t => `<li>${escapeHtml(t?.title || t?.name || '')}${t?.page_number ? ` — ص ${escapeHtml(t.page_number)}` : ''}</li>`).join('');
    const pageSamples = pages.slice(0, 8).map((p,i)=>`
      <section><h2>صفحة ${escapeHtml(pageNumber(p,i))}</h2><div class="content">${String(p?.content || p?.text || p?.html || '').slice(0, 18000)}</div></section>`).join('');
    const desc = snippet(pages[0]?.content || `${title} — ${author} — ${category}`, 180);
    const body = `<header><div class="meta">خزانة علوم العترة — جليس الكليني</div><h1>${escapeHtml(title)}</h1><div class="meta">${author ? `المؤلف: ${escapeHtml(author)} · ` : ''}${category ? `التصنيف: ${escapeHtml(category)} · ` : ''}${pages.length ? `${pages.length} صفحة` : ''}</div></header>
      ${pages.length ? `<h2>مقتطف من الكتاب</h2>${pageSamples}` : '<div class="content">بيانات الكتاب متاحة في المكتبة الرقمية.</div>'}
      ${toc.length ? `<h2>الفهرس</h2><div class="content"><ol>${tocHtml}</ol></div>` : ''}
      <nav><a href="${BASE_URL}/">فتح جليس الكليني</a></nav>`;
    await writeFile(path.join(ROOT, 'books', slug, 'index.html'), htmlDoc({title:`${title} | جليس الكليني`,description:desc,canonical:bookUrl,body,schema:bookSchema({...book,id},bookUrl)}));
    generated.push(bookUrl);
    bookRows.push({title, author, category, url:bookUrl});

    // Generate one crawlable page per JSON page. This exposes the actual Arabic text to crawlers without editing source JSON files.
    const occurrences = new Map();
    for (let i=0;i<pages.length;i++) {
      const p = pages[i];
      const pn = pageNumber(p,i);
      const occurrence = (occurrences.get(pn) || 0) + 1;
      occurrences.set(pn, occurrence);
      const repeated = occurrence > 1 || (i + 1 < pages.length && pageNumber(pages[i + 1], i + 1) === pn);
      // Keep the original canonical path for the first occurrence.
      const pageSlug = occurrence === 1 ? `page-${pn}` : `page-${pn}-occ-${occurrence}`;
      const readerUrl = `${BASE_URL}/?book=${encodeURIComponent(id)}&page=${encodeURIComponent(pn)}`
        + (repeated ? `&occ=${occurrence}` : '');
      const pageUrl = `${BASE_URL}/pages/${encodeURIComponent(slug)}/${pageSlug}/`;
      const pageText = String(p?.content || p?.text || p?.html || '');
      const pageTitle = snippet(stripHtml(pageText), 90) || `صفحة ${pn}`;
      const bodyPage = `<header><div class="meta"><a href="${bookUrl}" style="color:#f5d77f">${escapeHtml(title)}</a></div><h1>${escapeHtml(pageTitle)}</h1><div class="meta">${author ? `المؤلف: ${escapeHtml(author)} · ` : ''}صفحة ${escapeHtml(pn)}</div></header>
      <article class="content">${pageText || '<p>لا يوجد نص ظاهر لهذه الصفحة.</p>'}</article>
      <nav><a href="${bookUrl}">صفحة الكتاب</a><a href="${readerUrl}">فتح داخل القارئ</a></nav>`;
      await writeFile(path.join(ROOT,'pages',slug,pageSlug,'index.html'), htmlDoc({title:`${pageTitle} — ${title} | جليس الكليني`,description:snippet(pageText || title,180),canonical:pageUrl,body:bodyPage,schema:{'@context':'https://schema.org','@type':'WebPage',name:`${pageTitle} — ${title}`,inLanguage:'ar',url:pageUrl,isPartOf:{'@type':'Book',name:title,url:bookUrl}}}));
      generated.push(pageUrl);
    }
  }

  await removeStaleBookPages(usedSlugs);

  const bookListBody = `<header><h1>الكتب والمتون</h1><div class="meta">فهرس الكتب والمتون المفهرسة تلقائيًا من ملفات المكتبة.</div></header><div class="content"><ul>${bookRows.map(b=>`<li><a href="${b.url}">${escapeHtml(b.title)}</a>${b.author?` — ${escapeHtml(b.author)}`:''}</li>`).join('')}</ul></div>`;
  const booksIndexUrl = `${BASE_URL}/books/`;
  await writeFile(path.join(ROOT,'books','index.html'), htmlDoc({title:'الكتب والمتون | خزانة علوم العترة',description:'فهرس الكتب والمتون في خزانة علوم العترة.',canonical:booksIndexUrl,body:bookListBody,schema:{'@context':'https://schema.org','@type':'CollectionPage',name:'الكتب والمتون',url:booksIndexUrl,inLanguage:'ar'}}));
  generated.push(booksIndexUrl);

  const makeCollection = async (kind, label, map, singularLabel) => {
    const rootUrl = `${BASE_URL}/${kind}/`;
    const items = [];
    for (const [name, list] of [...map.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ar'))) {
      const itemSlug = slugify(name, stableHash(name));
      const itemUrl = `${rootUrl}${encodeURIComponent(itemSlug)}/`;
      await writeFile(path.join(ROOT,kind,itemSlug,'index.html'), htmlDoc({title:`${name} | جليس الكليني`,description:`${singularLabel}: ${name} ضمن خزانة علوم العترة.`,canonical:itemUrl,body:`<header><h1>${escapeHtml(name)}</h1><div class="meta">${escapeHtml(singularLabel)} في خزانة علوم العترة.</div></header><div class="content"><ul>${list.map(x=>`<li><a href="${x.url}">${escapeHtml(x.title)}</a></li>`).join('')}</ul></div>`,schema:{'@context':'https://schema.org','@type':'CollectionPage',name,url:itemUrl,inLanguage:'ar'}}));
      generated.push(itemUrl);
      items.push(`<li><a href="${itemUrl}">${escapeHtml(name)}</a> (${list.length})</li>`);
    }
    await writeFile(path.join(ROOT,kind,'index.html'), htmlDoc({title:`${label} | خزانة علوم العترة`,description:`${label} المفهرسة تلقائيًا في خزانة علوم العترة.`,canonical:rootUrl,body:`<header><h1>${label}</h1></header><div class="content"><ul>${items.join('')}</ul></div>`,schema:{'@context':'https://schema.org','@type':'CollectionPage',name:label,url:rootUrl,inLanguage:'ar'}}));
    generated.push(rootUrl);
  };
  await makeCollection('authors','المؤلفون',authorMap,'المؤلف');
  await makeCollection('topics','الموضوعات',topicMap,'الموضوع');

  // Root sitemap + sitemap index. Write under the site root, not only inside seo/.
  const sitemapDir = path.join(ROOT, 'seo-sitemaps');
  await fs.rm(sitemapDir, { recursive: true, force: true });
  await ensureDir(sitemapDir);
  const urls = [...new Set([`${BASE_URL}/`, ...generated])];
  const chunks = [];
  for (let i=0;i<urls.length;i+=MAX_URLS_PER_SITEMAP) chunks.push(urls.slice(i,i+MAX_URLS_PER_SITEMAP));
  for (let i=0;i<chunks.length;i++) {
    const body = chunks[i].map(u=>`<url><loc>${escapeHtml(u)}</loc></url>`).join('');
    await writeFile(path.join(sitemapDir,`sitemap-${i+1}.xml`), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
  }
  const sitemapIndex = chunks.map((_,i)=>`<sitemap><loc>${BASE_URL}/seo-sitemaps/sitemap-${i+1}.xml</loc></sitemap>`).join('');
  await writeFile(path.join(ROOT,'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapIndex}</sitemapindex>`);

  // A simple HTML index that links to generated collections; helpful for internal discovery too.
  await writeFile(path.join(ROOT,'seo-index.html'), htmlDoc({title:'فهرس SEO | خزانة علوم العترة',description:'الفهرس القابل للفهرسة لخزانة علوم العترة.',canonical:`${BASE_URL}/seo-index.html`,body:`<header><h1>فهرس خزانة علوم العترة</h1></header><div class="content"><ul><li><a href="${BASE_URL}/books/">الكتب والمتون</a></li><li><a href="${BASE_URL}/authors/">المؤلفون</a></li><li><a href="${BASE_URL}/topics/">الموضوعات</a></li></ul></div>`,schema:{'@context':'https://schema.org','@type':'WebPage',name:'فهرس خزانة علوم العترة',url:`${BASE_URL}/seo-index.html`,inLanguage:'ar'}}));

  console.log(JSON.stringify({manifests,books:books.size,generatedUrls:urls.length,sitemaps:chunks.length},null,2));
}

main().catch(err => { console.error(err); process.exit(1); });
