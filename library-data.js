// Shared reader metadata and read-only helpers. No library UI or startup work.
function normalizeArabicText(text) {
    if (!text) return "";
    return String(text)
        .replace(/[\u064B-\u065F\u0670ـ]/g, "")
        .replace(/[أإآٱ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .replace(/ؤ/g, "و")
        .replace(/ئ/g, "ي")
        .replace(/ک/g, "ك")
        .replace(/ی/g, "ي")
        .toLowerCase()
        .trim();
}

const compoundMap = {
    "الحادي والتسعون": 91, "الثاني والتسعون": 92, "الثالث والتسعون": 93, "الرابع والتسعون": 94,
    "الخامس والتسعون": 95, "السادس والتسعون": 96, "السابع والتسعون": 97, "الثامن والتسعون": 98, "التاسع والتسعون": 99,
    "الحادي والثمانون": 81, "الثاني والثمانون": 82, "الثالث والثمانون": 83, "الرابع والثمانون": 84,
    "الخامس والثمانون": 85, "السادس والثمانون": 86, "السابع والثمانون": 87, "الثامن والثمانون": 88, "التاسع والثمانون": 89,
    "الحادي والسبعون": 71, "الثاني والسبعون": 72, "الثالث والسبعون": 73, "الرابع والسبعون": 74,
    "الخامس والسبعون": 75, "السادس والسبعون": 76, "السابع والسبعون": 77, "الثامن والسبعون": 78, "التاسع والسبعون": 79,
    "الحادي والستون": 61, "الثاني والستون": 62, "الثالث والستون": 63, "الرابع والستون": 64,
    "الخامس والستون": 65, "السادس والستون": 66, "السابع والستون": 67, "الثامن والستون": 68, "التاسع والستون": 69,
    "الحادي والخمسون": 51, "الثاني والخمسون": 52, "الثالث والخمسون": 53, "الرابع والخمسون": 54,
    "الخامس والخمسون": 55, "السادس والخمسون": 56, "السابع والخمسون": 57, "الثامن والخمسون": 58, "التاسع والخمسون": 59,
    "الحادي والاربعون": 41, "الحادي والأربعون": 41, "الثاني والاربعون": 42, "الثاني والأربعون": 42,
    "الثالث والاربعون": 43, "الثالث والأربعون": 43, "الرابع والاربعون": 44, "الرابع والأربعون": 44,
    "الخامس والاربعون": 45, "الخامس والأربعون": 45, "السادس والاربعون": 46, "السادس والأربعون": 46,
    "السابع والاربعون": 47, "السابع والأربعون": 47, "الثامن والاربعون": 48, "الثامن والأربعون": 48,
    "التاسع والاربعون": 49, "التاسع والأربعون": 49,
    "الحادي والثلاثون": 31, "الثاني والثلاثون": 32, "الثالث والثلاثون": 33, "الرابع والثلاثون": 34,
    "الخامس والثلاثون": 35, "السادس والثلاثون": 36, "السابع والثلاثون": 37, "الثامن والثلاثون": 38, "التاسع والثلاثون": 39,
    "الحادي والعشرون": 21, "الثاني والعشرون": 22, "الثالث والعشرون": 23, "الرابع والعشرون": 24,
    "الخامس والعشرون": 25, "السادس والعشرون": 26, "السابع والعشرون": 27, "الثامن والعشرون": 28, "التاسع والعشرون": 29,
    "الحادي عشر": 11, "الثاني عشر": 12, "الثالث عشر": 13, "الرابع عشر": 14, "الخامس عشر": 15,
    "السادس عشر": 16, "السابع عشر": 17, "الثامن عشر": 18, "التاسع عشر": 19,
    "المائة": 100, "المئة": 100, "التسعون": 90, "الثمانون": 80, "السبعون": 70,
    "الستون": 60, "الخمسون": 50, "الأربعون": 40, "الاربعون": 40, "الثلاثون": 30, "العشرون": 20,
    "العاشر": 10, "التاسع": 9, "الثامن": 8, "السابع": 7, "السادس": 6,
    "الخامس": 5, "الرابع": 4, "الثالث": 3, "الثاني": 2, "الأول": 1, "الاول": 1
};

function toWesternDigits(str) {
    return String(str ?? "")
        .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
        .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0));
}

// Direction marks in some manifest titles must not split a series or its cover key.
function cleanBookTitle(value) {
    return String(value || '').replace(/[\u200E\u200F]/g, '').replace(/\s+/g, ' ').trim();
}

function getGroupName(book, bookId) {
    let lowerId = (bookId || "").toLowerCase();
    let rawTitle = toWesternDigits(cleanBookTitle(book?.title));
    let normTitle = normalizeArabicText(rawTitle);
    const titleWords = normTitle.replace(/[^\u0621-\u064A0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
    const hasTitlePhrase = phrase => new RegExp(`(?:^| )${phrase}(?: |$)`).test(titleWords);

    if (book?.pdf_url || lowerId.includes("mkh") || normTitle.includes("مخطوط") || normTitle.includes("نسخه خطيه") || normTitle.includes("وثيقه")) {
        return rawTitle || bookId;
    }
    if (hasTitlePhrase("مستدرك سفينه البحار")) return "مستدرك سفينة البحار";
    if (hasTitlePhrase("ارشاد القلوب")) return "إرشاد القلوب";
    if (hasTitlePhrase("الجمل والنصره") || hasTitlePhrase("الجمل و النصره")) return "الجمل والنصرة";
    if (hasTitlePhrase("مراه الكمال")) return "مرآة الكمال";
    if (hasTitlePhrase("المقنعه")) return "المقنعة";
    if (normTitle.includes("الاصول السته عشر") || normTitle.includes("الاصول 16") || lowerId.includes("osol16") || lowerId.includes("usul16")) return "الأصول الستة عشر";
    if (normTitle.includes("مناقب الامام امير") || normTitle.includes("مناقب امير المومنين") || lowerId.startsWith("mnqb_amr") || lowerId.startsWith("mnqb_amir")) return "مناقب الإمام أمير المؤمنين (عليه السلام)";

    // كتاب الوافي للفيض الكاشاني (تجميع جميع أجزائه الـ 26 في مجلد واحد)
    if (lowerId.startsWith("wafi") || lowerId.startsWith("alwafi") || lowerId.startsWith("al_wafi") ||
       normTitle === "الوافي" || normTitle.startsWith("الوافي ") || normTitle.startsWith("الوافي-") ||
       normTitle.startsWith("كتاب الوافي") || normTitle.includes("الوافي للفيض") ||
       (normTitle.includes("الوافي") && !normTitle.includes("الشافي") && !normTitle.includes("قوافي"))) {
        return "الوافي";
    }

    const isKafiyaBook = normTitle.includes("الكافيه") || normTitle.includes("كافيه") || lowerId.includes("kafiya") || lowerId.includes("kafya");
    if (!isKafiyaBook && (lowerId.startsWith("kafi") || lowerId.startsWith("rawda") || lowerId.startsWith("rwdh") ||
       (normTitle.includes("الكافي") && !normTitle.includes("مراه") && !normTitle.includes("شرح اصول")) ||
       (normTitle.includes("الروضه") && !normTitle.includes("الواعظين") && !normTitle.includes("الجنان") && !normTitle.includes("الشهداء") && !normTitle.includes("الانوار") && !normTitle.includes("المتقين")))) {
        return "الكافي الشريف";
    }
    if (lowerId.startsWith("bhr") || normTitle.includes("بحار الانوار")) return "بحار الأنوار";
    if (lowerId.startsWith("mrat") || lowerId.startsWith("mra") || normTitle.includes("مراه العقول")) return "مرآة العقول في شرح أخبار آل الرسول";
    if (normTitle.includes("شرح اصول الكافي")) return "شرح أصول الكافي";
    if (normTitle.includes("روضه المتقين")) return "روضة المتقين في شرح من لا يحضره الفقيه";
    if (normTitle.includes("ملاذ الاخيار")) return "ملاذ الأخيار في فهم تهذيب الأخبار";
    if (normTitle.includes("تفسير الصافي") || normTitle.includes("الصافي في تفسير")) return "تفسير الصافي";
    if (normTitle.includes("مجمع البيان")) return "مجمع البيان في تفسير القرآن";
    if (normTitle.includes("تفسير فرات")) return "تفسير فرات الكوفي";
    if (normTitle.includes("عوالم العلوم")) return "عوالم العلوم والمعارف";
    if (normTitle.includes("جواهر الكلام")) return "جواهر الكلام في شرح شرائع الإسلام";
    if (normTitle.includes("جامع احاديث الشيعه")) return "جامع أحاديث الشيعة";
    if (normTitle.includes("حليه الابرار")) return "حلية الأبرار في أحوال محمد وآله الأطهار";
    if (normTitle.includes("مدينه المعاجز")) return "مدينة المعاجز";
    if (normTitle.includes("عيون اخبار الرضا")) return "عيون أخبار الرضا (عليه السلام)";
    if (normTitle.includes("علل الشرايع") || normTitle.includes("علل الشرائع")) return "علل الشرائع";
    if (normTitle.includes("ادب الطف")) return "أدب الطف أو شعراء الحسين (عليه السلام)";
    if (normTitle.includes("مناقب ال ابي طالب")) return "مناقب آل أبي طالب";
    if (normTitle.includes("الغدير")) return "الغدير في الكتاب والسنة والأدب";
    if (lowerId.startsWith("iqbal") || lowerId.startsWith("liqbal") || normTitle.includes("اقبال الاعمال") || normTitle.includes("الاقبال بالاعمال")) return "الإقبال بالأعمال الحسنة";
    if (lowerId.startsWith("mtehjd") || normTitle.includes("المتهجد")) return "مصباح المتهجد وسلاح المتعبد";
    if (lowerId.startsWith("mhj") || normTitle.includes("مهج الدعوات")) return "مهج الدعوات ومنهج العبادات";
    if (lowerId.startsWith("hdyq") || normTitle.includes("الحدائق")) return "الحدائق الناضرة";
    if (lowerId.startsWith("brh") || normTitle.includes("تفسير البرهان") || normTitle.includes("البرهان في تفسير")) return "تفسير البرهان";
    if (lowerId.startsWith("knz") || normTitle.includes("كنز الدقائق")) return "تفسير كنز الدقائق وبحر الغرائب";
    if (lowerId.startsWith("nwr") || normTitle.includes("نور الثقلين")) return "تفسير نور الثقلين";
    if (lowerId.startsWith("kml") || normTitle.includes("كمال الدين")) return "كمال الدين وتمام النعمة";
    if (lowerId.startsWith("wsl") || normTitle.includes("وسائل الشيعه")) return "وسائل الشيعة";
    if (lowerId.startsWith("mstdrk") || normTitle.includes("مستدرك الوسائل")) return "مستدرك الوسائل";
    if (lowerId.startsWith("mzn") || normTitle.includes("الميزان")) return "تفسير الميزان";
    if (lowerId.startsWith("shf") || normTitle.includes("الصحيفه السجاديه")) return "الصحيفة السجادية";
    if (lowerId.startsWith("nahj") || normTitle.includes("نهج البلاغه")) return "نهج البلاغة";
    if (lowerId.startsWith("stb") || normTitle.includes("الاستبصار")) return "الاستبصار";
    if (lowerId.startsWith("thb") || normTitle.includes("تهذيب الاحكام")) return "تهذيب الأحكام";
    if (lowerId.startsWith("faqih") || lowerId.startsWith("yhdrh") || normTitle.includes("من لا يحضره")) return "من لا يحضره الفقيه";
    if (lowerId.startsWith("ayash") || lowerId.startsWith("aysh") || normTitle.includes("العياشي")) return "تفسير العياشي";
    if (lowerId.startsWith("htj") || lowerId.startsWith("ihtjaj") || normTitle.includes("الاحتجاج")) return "الإحتجاج للطبرسي";
    if (lowerId.startsWith("irshad") || normTitle.includes("الارشاد")) return "الإرشاد في معرفة حجج الله على العباد";
    if (lowerId.startsWith("amli") || normTitle.includes("امالي")) return "الأمالي";
    if (lowerId.startsWith("ilzam") || normTitle.includes("الزام الناصب")) return "إلزام الناصب في إثبات الحجة الغائب";
    if (lowerId.startsWith("bsayr") || normTitle.includes("بصائر الدرجات")) return "بصائر الدرجات";
    if (lowerId.startsWith("thwab") || normTitle.includes("ثواب الاعمال")) return "ثواب الأعمال وعقاب الأعمال";
    if (lowerId.startsWith("zad") || normTitle.includes("زاد المعاد")) return "زاد المعاد";
    if (lowerId.startsWith("bld") || normTitle.includes("البلد الامين")) return "البلد الأمين والدرع الحصين";
    if (lowerId.startsWith("msb_kfc") || (normTitle.includes("مصباح") && normTitle.includes("كفعمي"))) return "مصباح الكفعمي";
    if (lowerId.startsWith("mzr_shd") || (normTitle.includes("مزار") && normTitle.includes("شهيد"))) return "المزار للشهيد الأول";
    if (lowerId.startsWith("mzr_mshd") || (normTitle.includes("مزار") && normTitle.includes("مشهدي"))) return "المزار الكبير للمشهدي";
    if (lowerId.startsWith("mzr_bk") || lowerId.startsWith("mzar") || normTitle.includes("المزار")) return "المزار";
    if (lowerId.startsWith("jmal") || lowerId.startsWith("jml") || normTitle.includes("جمال الاسبوع")) return "جمال الأسبوع بكمال العمل المشروع";
    if (lowerId.startsWith("mjtna") || normTitle.includes("المجتني")) return "المجتنى من الدعاء المجتبى";
    if (lowerId.startsWith("slwh") || normTitle.includes("سلوه الحزين") || normTitle.includes("الدعوات للراوندي")) return "الدعوات (سلوة الحزين)";
    if (lowerId.startsWith("flah") || lowerId.startsWith("falah") || normTitle.includes("فلاح السائل")) return "فلاح السائل ونجاح المسائل";
    if (lowerId.startsWith("fth") || normTitle.includes("فتح الابواب")) return "فتح الأبواب في الاستخارات";
    if (lowerId.startsWith("drwa") || normTitle.includes("الدروع الواقيه")) return "الدروع الواقية";
    if (lowerId.startsWith("aman") || normTitle.includes("الامان من اخطار")) return "الأمان من أخطار الأسفار والأزمان";
    if (lowerId.startsWith("qny") || lowerId.startsWith("mqna") || normTitle.includes("المقنع")) return "المقنع";
    if (lowerId.startsWith("add") || normTitle.includes("العدد القويه")) return "العدد القوية لدفع المخاوف اليومية";
    if (lowerId.startsWith("qmy") || normTitle.includes("تفسير القمي")) return "تفسير القمي";

    const series = cleanBookTitle(book?.series);
    if (series) return series;

    // استخراج اسم السلسلة بدقة باستخدام حدود كلمات عربية صحيحة (بدلاً من \b غير العاملة مع العربية)
    let clean = rawTitle
        .replace(/[\u064B-\u065F\u0670ـ]/g, "")
        .replace(/[-–—_:\/,\.،؛\(\)\[\]]/g, ' ');

    const sepStart = '(?:^|\\s)';
    const sepEnd = '(?=$|\\s)';

    for (let w of Object.keys(compoundMap).sort((a, b) => b.length - a.length)) {
        clean = clean.replace(new RegExp(`${sepStart}(?:الجزء|المجلد|جزء|مجلد|ج|م)?\\s*${w}${sepEnd}`, 'gi'), ' ');
    }

    clean = clean
        .replace(new RegExp(`${sepStart}(?:الجزء|المجلد|جزء|مجلد|ج|م|vol|v)\\s*\\d*${sepEnd}`, 'gi'), ' ')
        .replace(/\s+\d+\s*$/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    return clean || rawTitle || bookId;
}

function normalizedBookTitle(value) {
    return cleanBookTitle(normalizeArabicText(value));
}

function indexOverrides(overrides) {
    const index = new Map();
    for (const [key, value] of Object.entries(overrides)) {
        const title = normalizedBookTitle(key);
        if (title && typeof value === 'string' && value.trim() && !index.has(title)) {
            index.set(title, value.trim());
        }
    }
    return index;
}

function getBookOverrideValue(index, titles) {
    if (!index.size) return '';
    for (const title of titles) {
        const match = index.get(normalizedBookTitle(title));
        if (match) return match;
    }
    return '';
}

function printedPageNumber(page) {
    return Number(toWesternDigits(page.page_number));
}

function sortedBookPages(pages) {
    // Stable sorting keeps equal printed numbers in source order, as in SEO.
    return [...pages].sort((a, b) => printedPageNumber(a) - printedPageNumber(b));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 7000, consume = response => response) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (options.signal?.aborted) cancel();
    options.signal?.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, timeoutMs);
    try {
        const response = await fetch(url, { ...options, signal: controller.signal, cache: options.cache || 'default' });
        // Keep cancellation wired until the response body has finished streaming.
        return await consume(response);
    } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', cancel);
    }
}

function readJsonStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        const value = raw ? JSON.parse(raw) : fallback;
        return Array.isArray(fallback) && !Array.isArray(value) ? fallback : value ?? fallback;
    } catch (_) { return fallback; }
}

const OFFLINE_BOOKS_CACHE = 'jal5is-offline-books-v1';
const OFFLINE_BOOKS_STORAGE_KEY = 'jal5is_offline_book_ids_v1';

function getOfflineBookIds() {
    const ids = readJsonStorage(OFFLINE_BOOKS_STORAGE_KEY, []);
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
}

function isBookSavedOffline(bookId) {
    return getOfflineBookIds().includes(String(bookId || ''));
}

function getOfflineBookCacheUrl(bookId) {
    return new URL(`./data/books/${encodeURIComponent(bookId)}.json`, document.baseURI).href;
}
