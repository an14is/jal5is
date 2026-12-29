// ============================================================================
// خزانة علوم العترة | صُحُف المطهَّرين — المحرك البحثي والقارئ الأسطوري (V12 Pro)
// الجزء الأول (1 من 2): إعدادات النظام، الفهارس، التطبيع اللغوي، والرفوف الذكية
// ============================================================================

const MANIFEST_FILES = [
    "./manifest.json",
    "./data/manifests/root/manifest_2.json",
    "./data/manifests/data/manifest_2.json",
    "./data/manifests/data3/manifest.json",
    "./data/manifests/data3/manifest_3.json",
    "./data/manifests/data4/manifest_4.json",
    "./data/manifests/data5/manifest_5.json",
    "./data/manifests/data6/manifest_6.json"
];

// Populated by scripts/mirror-covers.mjs. Keys are original manifest cover URLs.
const LOCAL_BOOK_COVERS = {
    "https://i.ibb.co/0RzC7CFQ/138255.jpg": "assets/covers/ibb-2cb910ed74a75654ad693504.jpeg",
    "https://i.ibb.co/0jbjxvC6/image.jpg": "assets/covers/ibb-06c50eca2d5d807b2b8573c4.jpeg",
    "https://i.ibb.co/1f0f7b4Z/image.jpg": "assets/covers/ibb-2277f600a034290b553f0be2.jpeg",
    "https://i.ibb.co/1fm448KM/alfekerimgbk0047cvr.jpg": "assets/covers/ibb-1086fed7a228a228468730a1.jpeg",
    "https://i.ibb.co/27dG8znC/qurbesnadhmriricover.jpg": "assets/covers/ibb-7ca8df38b2e5c6329dcf7203.jpeg",
    "https://i.ibb.co/2YSw81Rf/shiabooks0001540.jpg": "assets/covers/ibb-73153bd61ff9efcc0f9c5bed.jpeg",
    "https://i.ibb.co/3nYD5Md/nwaderalmagzatcvr.jpg": "assets/covers/ibb-3ce7ead790372a2cee2d0aa6.jpeg",
    "https://i.ibb.co/3yK2kTqd/9740.jpg": "assets/covers/ibb-24543e63fdb9139100d542a2.jpeg",
    "https://i.ibb.co/4w2TCdHy/fatehabwbbntawoscvr.jpg": "assets/covers/ibb-29439ab343c73c1c88019e5c.jpeg",
    "https://i.ibb.co/5WSNDR2L/300px.jpg": "assets/covers/ibb-c668d061b00b5749609d44cd.jpeg",
    "https://i.ibb.co/5XGSmcDX/alfekerimgbk0041cvr.jpg": "assets/covers/ibb-55142ca3167374917c4db289.jpeg",
    "https://i.ibb.co/60Z47PkD/1.jpg": "assets/covers/ibb-11939eddb93e386e088b1a14.jpeg",
    "https://i.ibb.co/6RkJdfjP/4926.jpg": "assets/covers/ibb-97cf7592389a4ff54ab57dd0.jpeg",
    "https://i.ibb.co/6STZmSC/manekhbrsdoqcvr.jpg": "assets/covers/ibb-81f5d73ac32e7f8d82e75bf5.jpeg",
    "https://i.ibb.co/7NL12VVp/image.jpg": "assets/covers/ibb-10f8ac354411e4451a28e561.jpeg",
    "https://i.ibb.co/7dv26Zqf/216123.jpg": "assets/covers/ibb-1050119fb63eb07f574814a8.jpeg",
    "https://i.ibb.co/8SG188d/1.jpg": "assets/covers/ibb-a1b1b248ae7e4434ce6fa9a9.jpeg",
    "https://i.ibb.co/C3sm0F78/242475.jpg": "assets/covers/ibb-0c3d133fdc772a0a5ddbc60d.jpeg",
    "https://i.ibb.co/C5QVW20T/shiabooks0003433.jpg": "assets/covers/ibb-4077d01af471cbb04494467f.jpeg",
    "https://i.ibb.co/DPg1HwFn/amanmenakhtarasfaralibenmosatawoscover.jpg": "assets/covers/ibb-0071cdffc0a4738ece9c2130.jpeg",
    "https://i.ibb.co/FkNbYHkX/36.jpg": "assets/covers/ibb-089eddf578ee3f965f97a120.jpeg",
    "https://i.ibb.co/FkVW1k42/102071.jpg": "assets/covers/ibb-b2c50c72ef838a7cffc717bb.jpeg",
    "https://i.ibb.co/HTfy1W2J/9580.jpg": "assets/covers/ibb-51f3b386d9c2d9bcca4971df.jpeg",
    "https://i.ibb.co/Jjjf2fX2/138400.jpg": "assets/covers/ibb-6667c002073128bbaf26fe5b.jpeg",
    "https://i.ibb.co/KxprKp8W/coverfeker00237cvr.jpg": "assets/covers/ibb-0dde2970dcbba08866f5b625.jpeg",
    "https://i.ibb.co/Kz0HMm5r/file-00000000149c81f4bfee9184a4bd2edc.png": "assets/covers/ibb-4bba3d53f1ea91d05c7211cb.png",
    "https://i.ibb.co/LDCqJhtH/tumd4345097gfbyfcvr.jpg": "assets/covers/ibb-4e88bf087fab91b69dc731e2.jpeg",
    "https://i.ibb.co/LDFKRMYd/ec49ae5bcf119ce3c29e78605fa88fa5.jpg": "assets/covers/ibb-719a978856ef0b3974809645.jpeg",
    "https://i.ibb.co/LDhDBGpt/1767.jpg": "assets/covers/ibb-b25811680116703a687b5100.jpeg",
    "https://i.ibb.co/LDtb5TLP/139472.jpg": "assets/covers/ibb-1100b261ebee33f99bf618af.jpeg",
    "https://i.ibb.co/Mkvytg7H/image.jpg": "assets/covers/ibb-63715e0cb5e0a7c0eeea2c36.jpeg",
    "https://i.ibb.co/MxPTjFb4/shiabooks0004797.jpg": "assets/covers/ibb-c34f1c6423b837db23d39f63.jpeg",
    "https://i.ibb.co/Nd3LzFqX/coverfeker002781cvr.jpg": "assets/covers/ibb-80038458a8236461fa5c4512.jpeg",
    "https://i.ibb.co/NnmZQMS6/kfakhatemfd31-CVR.jpg": "assets/covers/ibb-309298f893cc8db59156d85f.jpeg",
    "https://i.ibb.co/PG3dVzv6/9661-1.jpg": "assets/covers/ibb-bd83c15a1fc299e7dd8c4333.jpeg",
    "https://i.ibb.co/PGJ9X3Fd/246458.jpg": "assets/covers/ibb-7c712a5fc15f35a51c9bfc75.jpeg",
    "https://i.ibb.co/PGWSzSTM/300px-NUR01503-J1.jpg": "assets/covers/ibb-051f7aa8b8c79595d09b9d1e.jpeg",
    "https://i.ibb.co/PsyGqW5y/1.jpg": "assets/covers/ibb-7de413e21caf8b49e57b251c.jpeg",
    "https://i.ibb.co/Pz40D31s/NFSMHMOMQOMMI-0c.jpg": "assets/covers/ibb-8c4520393feeb4022e0bba93.jpeg",
    "https://i.ibb.co/SwJGZKH4/file-0000000086ac824394e9e9e54406239c.png": "assets/covers/ibb-a0a32185b942bcff9bea3682.png",
    "https://i.ibb.co/TM8p2jdJ/coverfeker00244cvr.jpg": "assets/covers/ibb-d61c74d77dd8e17fd50a9aa8.jpeg",
    "https://i.ibb.co/TMXS1gJ8/144357.jpg": "assets/covers/ibb-6b159d722bdcdbe87e853d21.jpeg",
    "https://i.ibb.co/TS7T3tc/file-0000000020b081f58502d81dc4423f54.png": "assets/covers/ibb-131e98ef0a2ee54a8af37b04.png",
    "https://i.ibb.co/V0g16yPf/BC01436-G001.jpg": "assets/covers/ibb-c2e42e8cc3593e1c8c772c29.jpeg",
    "https://i.ibb.co/VY8xTdFm/1.jpg": "assets/covers/ibb-6b76355b6d4660d2ae84e2a6.jpeg",
    "https://i.ibb.co/WN7XJF8T/1141.jpg": "assets/covers/ibb-e48598a8c416d57e54c51705.jpeg",
    "https://i.ibb.co/WW0DmVj6/shiabooks0006734.jpg": "assets/covers/ibb-14d1eb7e2bd24866200a1dc9.jpeg",
    "https://i.ibb.co/WvwdjjCJ/fkrlibbk0066-1.jpg": "assets/covers/ibb-ccc6d45b9f2e122fec78d0f5.jpeg",
    "https://i.ibb.co/XZSx3Vt3/shiabooks0001540-1.jpg": "assets/covers/ibb-9e23fd579db359165132663e.jpeg",
    "https://i.ibb.co/Y4czdCqm/image.jpg": "assets/covers/ibb-53dde0d19e2afa817bc2d24b.jpeg",
    "https://i.ibb.co/Y7XkZXwK/42.jpg": "assets/covers/ibb-a9d4648f5f15317c00677103.jpeg",
    "https://i.ibb.co/YTt6yGvR/file-00000000ff048243b5dc44a48b44342f.png": "assets/covers/ibb-7f38780cfe3329b666af375b.png",
    "https://i.ibb.co/ZyCm5Cz/9683.jpg": "assets/covers/ibb-beede1dd4a93ad7c95401eca.jpeg",
    "https://i.ibb.co/bgK4pvhg/file-00000000b99c81f5aa782b56bb1e789b.png": "assets/covers/ibb-15a71a30115f17555670977c.png",
    "https://i.ibb.co/bjDVJHHQ/Ser-EAli1214-747x1024.jpg": "assets/covers/ibb-76653f25742c72a6dffbb197.jpeg",
    "https://i.ibb.co/bjj4yy6j/file-00000000d17c81f5978a354c061b7bd5.png": "assets/covers/ibb-3e1a8e59c6015d79ce06b865.png",
    "https://i.ibb.co/cSJyzq6J/alfekerimgbk00529cvr.jpg": "assets/covers/ibb-0abc6b7f04d66322279ce6cb.jpeg",
    "https://i.ibb.co/cXc6PTRg/9629.jpg": "assets/covers/ibb-e4a6390d83bcd2e5b988bebf.jpeg",
    "https://i.ibb.co/chLyq2HN/224.jpg": "assets/covers/ibb-c863e92f6ed33d397a26a7d8.jpeg",
    "https://i.ibb.co/cj1TYsB/file-00000000132081f5bb1aefb1020c8df8.png": "assets/covers/ibb-8390e09fbfe5471dcd1f6f28.png",
    "https://i.ibb.co/d4tDJm0x/9590.jpg": "assets/covers/ibb-a6be82f1eea5e806a320f97e.jpeg",
    "https://i.ibb.co/dSQBMKm/alfekerimgbk00377cvr.jpg": "assets/covers/ibb-fe4a49e93d8cd57dcfab88a5.jpeg",
    "https://i.ibb.co/ds1wbp9p/1.jpg": "assets/covers/ibb-470645ebef75920ef83029a2.jpeg",
    "https://i.ibb.co/fY5vdqtx/300px.jpg": "assets/covers/ibb-7f4d04687a643d3c96fdcb6e.jpeg",
    "https://i.ibb.co/h0X0GXV/file-00000000c5ac81f4abffce4457f29461.png": "assets/covers/ibb-005bac9bf1907301b13744a0.png",
    "https://i.ibb.co/h1WnQ34G/1.jpg": "assets/covers/ibb-e9e7d4bad404ae5e3e867e78.jpeg",
    "https://i.ibb.co/j9MgSpbg/file-00000000880081f48f5c3218cfef1511.png": "assets/covers/ibb-df901323c21070272dc2315d.png",
    "https://i.ibb.co/jkjDf61J/IMG-20260826-211127-674.jpg": "assets/covers/ibb-cf1a9f664b47d12a48dce009.jpeg",
    "https://i.ibb.co/k2ss9MCs/9832.jpg": "assets/covers/ibb-976044bd015b62cd79e106ca.jpeg",
    "https://i.ibb.co/k6Wd9j2f/4911.jpg": "assets/covers/ibb-ce1cf6a72a0ed32faba1e2e2.jpeg",
    "https://i.ibb.co/k6Xvn1W0/333762.jpg": "assets/covers/ibb-41aac9967410b82b7ba9c0b0.jpeg",
    "https://i.ibb.co/kgNhrf2z/file-0000000046b481f4ab032c7ed9df8802.png": "assets/covers/ibb-e6e1597086b2549014004871.png",
    "https://i.ibb.co/mCJ7h7Wz/9499.jpg": "assets/covers/ibb-471c3e4dfeecd80f624b331d.jpeg",
    "https://i.ibb.co/mrq2H4g3/197411.jpg": "assets/covers/ibb-37da165189a85cbdf786fee2.jpeg",
    "https://i.ibb.co/n81P6q3D/alfekerimgbk00768cvr.jpg": "assets/covers/ibb-645948b0d141f79a76b43201.jpeg",
    "https://i.ibb.co/nMVjNTLD/9798.jpg": "assets/covers/ibb-390e32d1705a3302cd684ae4.jpeg",
    "https://i.ibb.co/qLJVFjNH/9761.jpg": "assets/covers/ibb-9c1d32ff9d0979dcad022274.jpeg",
    "https://i.ibb.co/qLr0TY5K/file-000000007974820aa4bfa281c7dca3c3.png": "assets/covers/ibb-5df54bb7845fd34eb3f082fb.png",
    "https://i.ibb.co/qMZr6Zwb/ghrrhkmdrrklmabdlwhedtmimemiadmicover.jpg": "assets/covers/ibb-a8879e0bb7695ae7fcde9962.jpeg",
    "https://i.ibb.co/r2VKvcwV/alaekhtsasshaikhalmofeedaltakbarricover.jpg": "assets/covers/ibb-0be2ad7374502489cc40ad14.jpeg",
    "https://i.ibb.co/s9DxmRn0/300px-NUR01496-J1.jpg": "assets/covers/ibb-d99f74fcc6462c7b81ddbdd0.jpeg",
    "https://i.ibb.co/spLp3zDf/79087.jpg": "assets/covers/ibb-44c7c22ab7cb2711a3755372.jpeg",
    "https://i.ibb.co/sx6W0MT/shiabooks0004606.jpg": "assets/covers/ibb-55b23bfe407ea47c84a6c398.jpeg",
    "https://i.ibb.co/v6JXwCVB/slwtalhzeinrwndicvr.jpg": "assets/covers/ibb-18560c7a9545fe3cb539c245.jpeg",
    "https://i.ibb.co/vxKHzGW1/cxbhndfui-GHE8gh28-HG8u1cv.jpg": "assets/covers/ibb-c956d6f91e43ed1661810745.jpeg",
    "https://i.ibb.co/xN4NMSw/Screenshot.jpg": "assets/covers/ibb-13dd3889d50faeed22c33106.jpeg",
    "https://i.ibb.co/xSP7h8F3/file-0000000003e081f4bd333c50b580b026.png": "assets/covers/ibb-b8d696551fc59768e951ee7a.png",
    "https://i.ibb.co/ycPqGGg9/1.jpg": "assets/covers/ibb-47449c83ff22e24a0ff8488a.jpeg",
    "https://i.ibb.co/ymMbtGxq/9733.jpg": "assets/covers/ibb-b13c5a6336fb537606095f18.jpeg",
    "https://i.ibb.co/zTDr504X/157790.jpg": "assets/covers/ibb-25e3217067c95d31838165d2.jpeg"
};

// Both manifest_2 files list the same 31 IDs. Only these files live in data/
// (including the 847-page edition of mqna_01). The rest live in root/.
const MANIFEST_2_DATA_IDS = new Set([
    'knz_11', 'knz_12', 'knz_13', 'knz_14', 'mnazl_01', 'mqam_01', 'mqna_01',
    'msayl_01', 'nwr_01', 'nwr_02', 'nwr_03', 'nwr_04', 'nwr_05', 'slwh_01', 'tfdyl_01'
]);

const FALLBACK_BOOK_FOLDERS = [
    "./data/books/data6/",
    "./data/books/data5/",
    "./data/books/data4/",
    "./data/books/data3/",
    "./data/books/data/",
    "./books/",
    "./data/books/root/"
];
const CLOUD_FALLBACK_URL = "https://cdn.jsdelivr.net/gh/jalisalkulayni-maker/jal5is@main/";

let allBooksManifest = {};
let allBookGroupsMap = {};
let currentBookPages = [];
let currentBookToc = [];
let currentPageIndex = 1;
let currentBookTotalPages = 0;
let currentBookId = "";
let currentBookTitle = "";

// متغيرات محرك البحث العلمي المتقدم
let currentSearchScope = 'all';
let customSelectedGroups = new Set();
let currentSearchTarget = 'toc'; // 'toc' | 'fulltext' | 'topics'
let currentSearchMatchType = 'exact'; // 'exact' | 'all' | 'any' | 'smart'
let currentSearchBookFilter = 'all';
let isSearchGroupedByBook = false;
let lastSearchResultsCache = [];
let searchRequestId = 0;
let searchIndex = [];
let searchDebounceTimer = null;
const SEARCH_RESULTS_PAGE_SIZE = 36;
let searchVisibleCount = 0;
let searchRenderedGroupBlocks = new Map();
let topicSearchClusters = [];
let topicVisibleClusterCount = 0;
let failedSearchBookIds = new Set();

// متغيرات التحديد والتحقيق والمقارنة
let savedSelectionRange = null;
let savedSelectionText = "";
let savedSelectionOccurrence = 0;
let pinnedComparisonData = null;
let currentPreviewState = null;
let isZenModeActive = false;
let currentHomeCategoryFilter = 'all';
let isShelfListView = false;
let allCatalogExpanded = false;

let currentTagFilter = 'all';
let dailyHadithCollection = [];
let currentDailyHadith = null;
let hadithIntervalTimer = null;
let activeTextSearch = null;
let remoteBookControls = bookControls({});
let libraryManifestReady = false;

let savedScrollPosition = 0;
let currentActiveSearchHighlight = "";
let currentDeepLinkQuote = "";
let currentPersonalLibraryTab = 'recent';
let readerRequest = 0;
let previewRequest = 0;

const RECENT_SEARCH_KEY = 'recent_searches_v2';
const FAVORITE_BOOKS_KEY = 'favorite_books_v2';
const READING_HISTORY_KEY = 'reading_history_v2';
const SAVED_QUOTES_KEY = 'saved_quotes_v2';
const SAVED_NOTES_KEY = 'saved_notes_v2';
const PINNED_COMPARE_KEY = 'pinned_comparison_v12';

// ==================== نظام التنبيهات والإشعارات ====================
let toastTimeout = null;
function showToast(message, iconClass = 'fa-circle-check') {
    const toast = document.getElementById('royalToast');
    if (!toast) return;

    toast.innerHTML = `<i class="fas ${iconClass} text-gold"></i> <span id="royalToastText">${escapeHtml(message)}</span>`;
    toast.classList.add('show');

    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 2800);
}

let confirmCallback = null;
function showConfirm(message, onConfirm) {
    const modal = document.getElementById('customConfirmModal');
    const msgEl = document.getElementById('confirmModalMsg');
    if (!modal || !msgEl) return;

    msgEl.innerText = message;
    confirmCallback = onConfirm;
    modal.style.display = 'flex';
}

function closeConfirmModal(isConfirmed) {
    const modal = document.getElementById('customConfirmModal');
    if (modal) modal.style.display = 'none';

    if (isConfirmed && typeof confirmCallback === 'function') {
        confirmCallback();
    }
    confirmCallback = null;
}

// ==================== مولّد الأغلفة الملكية التراثية ====================
function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function escapeJsAttr(value) {
    return escapeHtml(
        String(value ?? "")
            .replace(/\\/g, "\\\\")
            .replace(/'/g, "\\'")
            .replace(/\r?\n/g, " ")
    );
}

function handleCoverError(img) {
    if (!img || !img.parentElement) return;
    img.onerror = null;
    const title = img.dataset.coverTitle || img.alt || "كتاب";
    const isPdf = img.dataset.pdf === "true";
    img.parentElement.innerHTML = createProceduralCover(title, isPdf, img.dataset.coverCategory || "");
}

function getCoverTheme(category) {
    const normalized = normalizeArabicText(category);
    if (normalized.includes("تفسير")) return "lapis";
    if (normalized.includes("فقه")) return "emerald";
    if (normalized.includes("دعاء") || normalized.includes("زياره")) return "burgundy";
    if (normalized.includes("حديث") || normalized.includes("روايه") || normalized.includes("اربعه")) return "obsidian";
    return "obsidian";
}

function createCoverHtml(coverSrc, title, isPdf = false, category = "") {
    if (!coverSrc) {
        return `<div class="book-cover-wrapper">${createProceduralCover(title, isPdf, category)}</div>`;
    }
    const safeSrc = escapeHtml(String(coverSrc).trim());
    const safeTitle = escapeHtml(title);
    const safeCategory = escapeHtml(category);
    return `<div class="book-cover-wrapper"><img src="${safeSrc}" class="book-cover-img" alt="${safeTitle}" loading="lazy" decoding="async" fetchpriority="low" data-cover-title="${safeTitle}" data-cover-category="${safeCategory}" data-pdf="${isPdf}" onerror="handleCoverError(this)"></div>`;
}

function createProceduralCover(title, isPdf = false, category = "") {
    const clean = escapeHtml(String(title || "كتاب").trim());
    const theme = getCoverTheme(category);
    return `
        <div class="procedural-book-cover cover-${theme}"${isPdf ? ' data-pdf-cover="true"' : ""}>
            <svg class="royal-cover-frame" viewBox="0 0 100 140" aria-hidden="true">
                <rect x="4" y="4" width="92" height="132" rx="3"></rect>
                <rect x="8" y="8" width="84" height="124" rx="2"></rect>
                <path d="M12 22h12v-8M88 22H76v-8M12 118h12v8M88 118H76v8"></path>
                <path d="M50 24 56 34 50 44 44 34zM50 96 56 106 50 116 44 106z"></path>
            </svg>
            <span class="royal-cover-title">${clean}</span>
            ${isPdf ? '<span class="royal-cover-edition">مخطوط</span>' : ""}
        </div>
    `;
}

// ==================== البيانات الافتراضية ====================
const defaultTags = [
    { name: "عقائد وإمامة", color: "#D4AF37" },
    { name: "أخلاق وسلوك", color: "#4caf50" },
    { name: "استدلال فقهي", color: "#2196f3" },
    { name: "تفسير وتأويل", color: "#ab47bc" },
    { name: "مراجعة وتحقيق", color: "#e91e63" }
];

const fallbackHadithCollection = [
    {
        text: "قال أمير المؤمنين (عليه السلام): «العِلْمُ وِرَاثَةٌ كَرِيمَةٌ، وَالأَدَبُ حُلَلٌ مُجَدَّدَةٌ، وَالفِكْرُ مِرْآةٌ صَافِيَةٌ».",
        source: "نهج البلاغة - حكمة 5",
        searchKey: "العلم وراثة كريمة"
    },
    {
        text: "عن أبي عبد الله الصادق (عليه السلام) قال: «حَدِيثِي حَدِيثُ أَبِي، وَحَدِيثُ أَبِي حَدِيثُ جَدِّي، وَحَدِيثُ جَدِّي حَدِيثُ الحُسَيْنِ، وَحَدِيثُ الحُسَيْنِ حَدِيثُ الحَسَنِ، وَحَدِيثُ الحَسَنِ حَدِيثُ أَمِيرِ المُؤْمِنِينَ، وَحَدِيثُ أَمِيرِ المُؤْمِنِينَ حَدِيثُ رَسُولِ اللهِ (صلى الله عليه وآله)».",
        source: "الكافي الشريف - ج1 ص53",
        searchKey: "حديثي حديث أبي"
    },
    {
        text: "قال الإمام علي بن الحسين السجاد (عليه السلام): «لَوْ يَعْلَمُ النَّاسُ مَا فِي طَلَبِ العِلْمِ لَطَلَبُوهُ وَلَوْ بِسَفْكِ المُهَجِ وَخَوْضِ اللُّجَجِ».",
        source: "الكافي الشريف - ج1 ص35",
        searchKey: "ما في طلب العلم لطلبوه"
    },
    {
        text: "قال الإمام الباقر (عليه السلام): «تَفَقَّهُوا فِي دِينِ اللهِ، فَإِنَّهُ مَنْ لَمْ يَتَفَقَّهْ مِنْكُمْ فِي الدِّينِ فَهُوَ أَعْرَابِيٌّ».",
        source: "المحاسن - ج1 ص219",
        searchKey: "تفقهوا في دين الله"
    },
    {
        text: "قال رسول الله (صلى الله عليه وآله): «إِنِّي تَارِكٌ فِيكُمُ الثَّقَلَيْنِ: كِتَابَ اللهِ وَعِتْرَتِي أَهْلَ بَيْتِي، مَا إِنْ تَمَسَّكْتُمْ بِهِمَا لَنْ تَضِلُّوا بَعْدِي أَبَدًا».",
        source: "كمال الدين وتمام النعمة - ص237",
        searchKey: "تارك فيكم الثقلين"
    },
    {
        text: "عن أبي عبد الله (عليه السلام) قال: قال رسول الله (صلى الله عليه وآله): «طَلَبُ العِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ، أَلَا إِنَّ اللهَ يُحِبُّ بُغَاةَ العِلْمِ».",
        source: "الكافي الشريف - ج1 ص30",
        searchKey: "طلب العلم فريضة على كل مسلم"
    }
];

function attachTactilePhysics(btn) {
    if (!btn) return;
    btn.addEventListener('touchstart', () => btn.classList.add('pressed'), { passive: true });
    btn.addEventListener('touchend', () => btn.classList.remove('pressed'), { passive: true });
    btn.addEventListener('touchcancel', () => btn.classList.remove('pressed'), { passive: true });
}

// ==================== المرشد العائم الذكي (نسخة مطوّرة ومستقرة) ====================
const GUIDE_STORAGE_KEY = 'library_guide_position_v4';
let guideDragState = null;
let guideStep = 0;
let guidePulseTimer = null;

const GUIDE_TEXT = {
    '#navHomeBtn': 'الرواق: الصفحة الرئيسية للوصول السريع للكتب ومتابعة آخر قراءة.',
    '#navCatalogBtn': 'التصنيفات: تصفح جميع الكتب مبوبة حسب العلوم والمواضيع.',
    '#navSearchBtn': 'البحث العلمي: ابحث في العناوين أو نصوص الصفحات أو تناظر الأبواب.',
    '#navTagsBtn': 'الوسوم: استعرض الشواهد والنصوص التي قمت بتصنيفها.',
    '#headerAppearanceBtn': 'الألوان: غيّر ثيم الواجهة والسطوع بتناسق.',
    '#openAudio': 'الصوتيات: استمع للمقاطع والأدعية داخل هذا القسم.',
    '#openResearchBag': 'حقيبة البحث: سجل قراءاتك، المفضلة، الشواهد، والتعليقات البحثية.',
    'button[onclick*="openInBookSearch"]': 'بحث داخل الكتاب: ابحث عن أي كلمة أو عبارة داخل صفحات هذا الكتاب.',
    '#openTocBtn': 'فهرس الأبواب: انتقل بسرعة إلى أي باب أو فصل أو إشارة مرجعية.',
    'button[onclick*="openSettings"]': 'أدوات وإعدادات القراءة: المقارنة، التوثيق الأكاديمي، PDF، التركيز، وحجم الخط والخلفية.',
    '#bookmarkBtn': 'الإشارة المرجعية: احفظ هذه الصفحة للعودة إليها لاحقاً بضغطة واحدة.',
    '#inlineJumpInput': 'الانتقال المباشر: اكتب رقم الصفحة واضغط انتقال للقفز إليها فوراً.',
    '#searchInput': 'خانة البحث: اكتب الكلمة أو الجملة التي تريد البحث عنها في الخزانة.',
    '#toggleAdvancedSearchBtn': 'خيارات متقدمة: لحصر البحث داخل باب موضوعي معين أو اختيار «جذور مرنة» و«كل الكلمات».',
    '#catalogFilterInput': 'تصفية الفهرس: اكتب اسم أي كتاب أو قسم للوصول إليه فوراً.'
};

function getVisibleGuideTargets(viewId) {
    const root = document.getElementById(viewId) || document;
    let selectors = ['#navHomeBtn', '#navCatalogBtn', '#navSearchBtn', '#navTagsBtn'];
    if (viewId === 'readerView') {
        selectors = ['button[onclick*="openInBookSearch"]', '#openTocBtn', 'button[onclick*="openSettings"]', '#bookmarkBtn', '#inlineJumpInput'];
    } else if (viewId === 'homeView') {
        selectors = ['#openAudio', '#openResearchBag', '#headerAppearanceBtn', '#navCatalogBtn', '#navSearchBtn'];
    } else if (viewId === 'searchView') {
        selectors = ['#searchInput', '#toggleAdvancedSearchBtn', '#navHomeBtn'];
    } else if (viewId === 'catalogView') {
        selectors = ['#catalogFilterInput', '#navSearchBtn', '#navHomeBtn'];
    }

    return selectors.map(selector => {
        try {
            const el = root.querySelector(selector) || document.querySelector(selector);
            if (!el || (!root.contains(el) && !el.closest('.glass-bottom-nav'))) return null;
            const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
            if (r.width < 2 || r.height < 2 || cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return null;
            const text = GUIDE_TEXT[selector] || el.getAttribute('aria-label') || el.getAttribute('title') || 'أداة متاحة في هذه الشاشة.';
            return { el, selector, text: text.replace(/\s+/g, ' ').trim() };
        } catch (e) { return null; }
    }).filter(Boolean);
}

function currentGuideSteps(viewId = document.querySelector('.stage-view.active')?.id || 'homeView') {
    return getVisibleGuideTargets(viewId);
}

function clearGuideFocusHighlights() {
    clearTimeout(guidePulseTimer);
    document.querySelectorAll('.guide-focus-pulse').forEach(el => el.classList.remove('guide-focus-pulse'));
}

function updateGuideContext(viewId = document.querySelector('.stage-view.active')?.id || 'homeView') {
    const steps = currentGuideSteps(viewId);
    if (guideStep >= steps.length) guideStep = 0;
    if (guideStep < 0) guideStep = Math.max(0, steps.length - 1);
    const item = steps[guideStep];
    const text = document.getElementById('guideSpeechText');
    const counter = document.getElementById('guideStepCounter');
    if (text) text.textContent = item?.text || 'اضغط على المرشد وسأدلك على أدوات القراءة والبحث في هذه الشاشة.';
    if (counter) counter.textContent = steps.length ? `خطوة ${guideStep + 1} من ${steps.length}` : '';
}

function positionGuideBubble(target = null) {
    const guide = document.getElementById('floatingGuide');
    const bubble = document.getElementById('guideSpeechBubble');
    if (!guide || !bubble) return;

    const bw = Math.min(285, window.innerWidth - 20);
    bubble.style.width = bw + 'px';
    const bh = Math.min(bubble.scrollHeight || 155, Math.floor(window.innerHeight * 0.45));

    let left, top;
    if (target) {
        const tr = target.getBoundingClientRect();
        const targetCenterX = tr.left + tr.width / 2;
        left = targetCenterX - bw / 2;
        // ضع الفقاعة تحت الأداة إذا كانت الأداة في النصف العلوي، وفوقها إذا كانت في النصف السفلي
        if (tr.top < window.innerHeight * 0.48) {
            top = tr.bottom + 18;
        } else {
            top = tr.top - bh - 18;
        }
    } else {
        const r = guide.getBoundingClientRect();
        left = r.left + r.width - bw;
        top = r.top - bh - 14;
        if (top < 12) top = r.bottom + 14;
    }

    left = Math.max(10, Math.min(window.innerWidth - bw - 10, left));
    top = Math.max(12, Math.min(window.innerHeight - bh - 12, top));

    bubble.style.left = left + 'px';
    bubble.style.top = top + 'px';
    bubble.style.right = 'auto';
    bubble.style.bottom = 'auto';
}

function positionGuideArrow(target) {
    let arrow = document.getElementById('guideArrow');
    if (!arrow) {
        arrow = document.createElement('div');
        arrow.id = 'guideArrow';
        document.body.appendChild(arrow);
    }
    const bubble = document.getElementById('guideSpeechBubble');
    if (!bubble || getComputedStyle(bubble).display === 'none' || !target) {
        arrow.style.display = 'none';
        return;
    }

    const a = bubble.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const bx = b.left + b.width / 2;
    const by = b.top + b.height / 2;

    const x1 = Math.max(a.left + 16, Math.min(a.right - 16, bx));
    const y1 = by < a.top ? a.top : (by > a.bottom ? a.bottom : (a.top + a.height / 2));

    const dxFull = bx - x1;
    const dyFull = by - y1;
    const dist = Math.hypot(dxFull, dyFull);
    if (dist < 14) { arrow.style.display = 'none'; return; }

    const endOffset = Math.min(Math.max(b.width, b.height) / 2 + 6, dist - 8);
    const len = Math.max(10, dist - endOffset);

    arrow.style.left = x1 + 'px';
    arrow.style.top = y1 + 'px';
    arrow.style.width = len + 'px';
    arrow.style.transform = `rotate(${Math.atan2(dyFull, dxFull)}rad)`;
    arrow.style.display = 'block';
}

function guideFocusTarget() {
    const viewId = document.querySelector('.stage-view.active')?.id || 'homeView';
    const steps = currentGuideSteps(viewId);
    clearGuideFocusHighlights();
    if (!steps.length) { positionGuideArrow(null); return; }
    if (guideStep >= steps.length) guideStep = 0;
    if (guideStep < 0) guideStep = steps.length - 1;

    const target = steps[guideStep].el;
    updateGuideContext(viewId);
    const isFixed = !!target.closest('.glass-modal, .reader-bottom-bar, .glass-bottom-nav, .reader-top-bar');
    if (!isFixed) target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

    setTimeout(() => {
        const bubble = document.getElementById('guideSpeechBubble');
        if (!bubble || getComputedStyle(bubble).display === 'none') return;
        positionGuideBubble(target);
        positionGuideArrow(target);
    }, isFixed ? 35 : 260);

    void target.offsetWidth;
    target.classList.add('guide-focus-pulse');
    guidePulseTimer = setTimeout(() => target.classList.remove('guide-focus-pulse'), 2800);
}

function toggleGuideBubble() {
    const bubble = document.getElementById('guideSpeechBubble');
    if (!bubble) return;
    const opening = getComputedStyle(bubble).display === 'none';
    if (opening) {
        bubble.style.display = 'block';
        guideStep = 0;
        updateGuideContext();
        setTimeout(guideFocusTarget, 30);
    } else {
        hideGuideBubble();
    }
}

function hideGuideBubble() {
    const b = document.getElementById('guideSpeechBubble');
    if (b) b.style.display = 'none';
    document.getElementById('guideArrow')?.style.setProperty('display', 'none');
    clearGuideFocusHighlights();
}

function advanceGuide(delta = 1) {
    const steps = currentGuideSteps();
    if (!steps.length) return;
    guideStep = (guideStep + delta + steps.length) % steps.length;
    guideFocusTarget();
}

function clampGuideIntoViewport() {
    const guide = document.getElementById('floatingGuide');
    if (!guide || guide.style.left === '' || guide.style.top === '') return;
    const w = guide.offsetWidth || 46, h = guide.offsetHeight || 46;
    const x = parseFloat(guide.style.left) || 8;
    const y = parseFloat(guide.style.top) || 80;
    guide.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, x)) + 'px';
    guide.style.top = Math.max(6, Math.min(window.innerHeight - h - 6, y)) + 'px';
}

function initGuideDrag() {
    const guide = document.querySelector('.floating-guide-container');
    const handle = guide?.querySelector('.guide-avatar');
    if (!guide || !handle || guide.dataset.dragReady === '1') return;
    guide.dataset.dragReady = '1';

    try {
        const saved = JSON.parse(localStorage.getItem(GUIDE_STORAGE_KEY) || 'null');
        if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
            guide.style.left = Math.max(6, Math.min(window.innerWidth - (guide.offsetWidth || 46) - 6, saved.x)) + 'px';
            guide.style.top = Math.max(6, Math.min(window.innerHeight - (guide.offsetHeight || 46) - 6, saved.y)) + 'px';
            guide.style.right = 'auto';
            guide.style.bottom = 'auto';
        }
    } catch (e) {}

    const down = e => {
        if (e.button !== undefined && e.button !== 0) return;
        const r = guide.getBoundingClientRect();
        guideDragState = { startX: e.clientX, startY: e.clientY, baseLeft: r.left, baseTop: r.top, moved: false };
        handle.setPointerCapture?.(e.pointerId);
        handle.classList.add('is-dragging');
        e.preventDefault();
    };
    const move = e => {
        if (!guideDragState) return;
        const dx = e.clientX - guideDragState.startX, dy = e.clientY - guideDragState.startY;
        if (Math.abs(dx) + Math.abs(dy) > 6) guideDragState.moved = true;
        const w = guide.offsetWidth || 46, h = guide.offsetHeight || 46;
        guide.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, guideDragState.baseLeft + dx)) + 'px';
        guide.style.top = Math.max(6, Math.min(window.innerHeight - h - 6, guideDragState.baseTop + dy)) + 'px';
        guide.style.right = 'auto';
        guide.style.bottom = 'auto';
        e.preventDefault();
    };
    const up = () => {
        if (!guideDragState) return;
        const moved = guideDragState.moved;
        guideDragState = null;
        handle.classList.remove('is-dragging');
        try {
            const r = guide.getBoundingClientRect();
            localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify({ x: r.left, y: r.top }));
        } catch (e) {}
        if (moved) {
            handle.dataset.suppressClick = '1';
            setTimeout(() => handle.dataset.suppressClick = '0', 220);
        }
    };

    handle.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    handle.addEventListener('click', e => {
        if (handle.dataset.suppressClick === '1') {
            e.preventDefault();
            e.stopPropagation();
            return;
        }
        toggleGuideBubble();
    });

    const bubble = guide.querySelector('.guide-speech-bubble');
    if (bubble && !bubble.querySelector('.guide-actions-row')) {
        const actions = document.createElement('div');
        actions.className = 'guide-actions-row';

        const prev = document.createElement('button');
        prev.className = 'guide-prev-btn';
        prev.type = 'button';
        prev.textContent = '➡ السابق';
        prev.addEventListener('click', () => advanceGuide(-1));

        const next = document.createElement('button');
        next.className = 'guide-next-btn';
        next.type = 'button';
        next.textContent = 'الأداة التالية ⬅';
        next.addEventListener('click', () => advanceGuide(1));

        actions.appendChild(prev);
        actions.appendChild(next);
        bubble.appendChild(actions);
    }

    // إغلاق المرشد تلقائياً عند الضغط خارج الفقاعة والأيقونة
    document.addEventListener('click', (e) => {
        const b = document.getElementById('guideSpeechBubble');
        if (!b || getComputedStyle(b).display === 'none') return;
        if (e.target.closest('#floatingGuide')) return;
        hideGuideBubble();
    });

    updateGuideContext();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initGuideDrag, { once: true });
else initGuideDrag();

window.addEventListener('resize', () => {
    clampGuideIntoViewport();
    const b = document.getElementById('guideSpeechBubble');
    if (b && getComputedStyle(b).display !== 'none') guideFocusTarget();
});

// ==================== إدارة التبويبات والشاشات ====================
function showView(viewId, pushHistory = true) {
    if (!document.getElementById(viewId)?.classList.contains('stage-view')) viewId = 'homeView';
    if (viewId !== 'searchView') {
        clearTimeout(searchDebounceTimer);
        if (activeTextSearch) stopGlobalSearch();
    }
    if (viewId !== 'readerView') {
        readerRequest++;
        document.title = document.querySelector('#homeView .main-title').textContent;
    }
    if (viewId === 'audioView') loadAudioCatalog();
    if (document.getElementById('homeView')?.classList.contains('active') && viewId !== 'homeView') {
        savedScrollPosition = window.scrollY || document.documentElement.scrollTop || 0;
    }

    document.querySelectorAll('.stage-view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(viewId);
    if (target) target.classList.add('active');
    document.body.classList.toggle('reader-view-active', viewId === 'readerView');

    const bottomNav = document.querySelector('.glass-bottom-nav');
    if (bottomNav) {
        const isReader = viewId === 'readerView';
        bottomNav.style.display = isReader ? 'none' : '';
        bottomNav.setAttribute('aria-hidden', isReader ? 'true' : 'false');
    }

    if (viewId !== 'readerView' && isZenModeActive) {
        toggleZenMode(false);
    }

    updateGuideContext(viewId);

    if (pushHistory) {
        const url = new URL(location.href);
        if (viewId !== 'readerView') {
            for (const key of ['book', 'page', 'occ', 'quote']) url.searchParams.delete(key);
        }
        history.pushState({ view: viewId }, '', url);
    }

    if (viewId === 'homeView') {
        setTimeout(() => {
            window.scrollTo(0, savedScrollPosition);
        }, 40);
    }
    const navByView = {
        homeView: 'navHomeBtn', catalogView: 'navCatalogBtn', searchView: 'navSearchBtn',
        tagsView: 'navTagsBtn'
    };
    document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.toggle('active', button.id === navByView[viewId]);
    });
    if (viewId === 'searchView') renderSearchFilterPills(allBookGroupsMap);
    if (viewId === 'catalogView') renderCatalogAccordion();
}

function switchTab(tabKey) {
    if (tabKey === 'home') showView('homeView');
    else if (tabKey === 'catalog') showView('catalogView');
    else if (tabKey === 'tags') {
        showView('tagsView');
        renderTagsView(currentTagFilter);
    } else if (tabKey === 'search') openSearch();
}

window.addEventListener('popstate', (event) => {
    const openModals = [
        document.getElementById('volumesModal'),
        document.getElementById('tocModal'),
        document.getElementById('settingsModal'),
        document.getElementById('inBookSearchModal'),
        document.getElementById('addTagModal'),
        document.getElementById('customConfirmModal'),
        document.getElementById('personalLibraryModal'),
        document.getElementById('libraryCommandCenterModal'),
        document.getElementById('noteEditorModal'),
        document.getElementById('customBookScopeModal'),
        document.getElementById('quickPreviewModal'),
        document.getElementById('citationModal'),
        document.getElementById('appearanceModal')
    ];

    let modalClosed = false;
    for (let modal of openModals) {
        if (modal && (modal.style.display === 'flex' || modal.style.display === 'block')) {
            modal.style.display = 'none';
            modalClosed = true;
        }
    }
    if (modalClosed) return;
    hideGuideBubble();

    showView(event.state?.view || 'homeView', false);
    if (event.state?.view === 'readerView' && event.state.book) {
        const { book, page, pageIndex, occurrence } = event.state;
        const info = allBooksManifest[book];
        if (info) loadAndOpenBook(book, info.title, info.toc, info.total_pages, page, '', pageIndex, occurrence);
    }
});

// ==================== التطبيع اللغوي والجذور العربية المرنة ====================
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

// تجريد اللواصق والضمائر العربية للبحث الذكي المرن
function stripArabicAffixes(word) {
    let w = normalizeArabicText(word);
    if (w.length <= 3) return w;
    const prefixes = ["وال", "بال", "كال", "فال", "لل", "ال", "و", "ف", "ب", "ل"];
    for (const p of prefixes) {
        if (w.startsWith(p) && (w.length - p.length) >= 3) {
            w = w.slice(p.length);
            break;
        }
    }
    const suffixes = ["كموها", "هموها", "تموها", "ها", "هم", "هن", "كم", "كن", "نا", "ين", "ون", "ات", "ان", "يه", "ه", "ي", "ك"];
    for (const s of suffixes) {
        if (w.endsWith(s) && (w.length - s.length) >= 3) {
            w = w.slice(0, -s.length);
            break;
        }
    }
    return w;
}

function createArabicSearchRegex(rawQuery) {
    if (!rawQuery) return null;
    let cleanQ = rawQuery.replace(/[\u064B-\u065F\u0670ـ]/g, "").trim();
    if (!cleanQ) return null;

    const tashkeel = "[\\u064B-\\u065F\\u0670ـ]*";
    let words = cleanQ.split(/\s+/).filter(w => w.length > 0);
    if (words.length === 0) return null;

    let wordPatterns = words.map(w => {
        let baseWord = currentSearchMatchType === 'smart' ? stripArabicAffixes(w) : w;
        let p = "";
        for (let i = 0; i < baseWord.length; i++) {
            let c = baseWord[i];
            if ("اأإآٱ".includes(c)) p += "[اأإآٱ]" + tashkeel;
            else if ("هة".includes(c)) p += "[هة]" + tashkeel;
            else if ("يىئی".includes(c)) p += "[يىئی]" + tashkeel;
            else if ("وؤ".includes(c)) p += "[وؤ]" + tashkeel;
            else if ("كک".includes(c)) p += "[كک]" + tashkeel;
            else if (/[a-zA-Z0-9\u0621-\u064A]/.test(c)) p += c + tashkeel;
            else p += "\\" + c;
        }
        return p;
    });

    let patternCore = (currentSearchMatchType === 'exact')
        ? wordPatterns.join("\\s+")
        : wordPatterns.join("|");

    try {
        return new RegExp(`(${patternCore})`, "gim");
    } catch (e) {
        return null;
    }
}

function highlightArabicText(text, query) {
    if (!text || !query) return text || "";
    let reg = createArabicSearchRegex(query);
    if (!reg) return text;
    return String(text).replace(reg, '<mark class="search-highlight">$1</mark>');
}

// ==================== تحليل المجلدات وتصنيف الكتب ====================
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

function getVolumeNumber(vol) {
    if (vol.pdf_url) return 1;
    let cleanTitle = toWesternDigits((vol.title || "").replace(/[\u064B-\u065F\u0670ـ]/g, ""));
    let norm = normalizeArabicText(cleanTitle);
    let lowerId = (vol.id || "").toLowerCase();

    if (norm.includes("الروضه") || lowerId.includes("rawda") || lowerId.includes("rwdh")) {
        return 8;
    }
    if (cleanTitle.includes("مخطوط") || cleanTitle.includes("نسخة")) return 1;

    if (vol.volume) {
        let cleanVol = toWesternDigits(String(vol.volume)).replace(/\D/g, '');
        if (cleanVol && !isNaN(parseInt(cleanVol, 10))) return parseInt(cleanVol, 10);
    }

    for (let [word, num] of Object.entries(compoundMap)) {
        if (cleanTitle.includes(word)) return num;
    }

    let volPrefixMatch = cleanTitle.match(/(?:الجزء|المجلد|جزء|مجلد|ج|م)\s*[-:ـ\.]*\s*(\d+)/i);
    if (volPrefixMatch && !isNaN(parseInt(volPrefixMatch[1], 10))) {
        return parseInt(volPrefixMatch[1], 10);
    }

    let idMatch = toWesternDigits(vol.id || "").match(/(?:_|-)(\d+)(?:$|_|-)/);
    if (idMatch && !isNaN(parseInt(idMatch[1], 10))) {
        return parseInt(idMatch[1], 10);
    }

    let textMatch = cleanTitle.match(/\d+/);
    if (textMatch && !isNaN(parseInt(textMatch[0], 10))) {
        return parseInt(textMatch[0], 10);
    }

    return 999;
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

function getBookCategory(book) {
    let rawTitle = (book?.title || "").toLowerCase();
    let rawCat = (book?.category || "").trim().toLowerCase();
    let combined = normalizeArabicText(rawTitle + " " + rawCat);

    if (book?.pdf_url || combined.includes("مخطوط") || combined.includes("وثيقه")) return "المخطوطات والوثائق التراثية";

    if (combined.includes("كامل الزيارات") ||
        combined.includes("علل الشرايع") ||
        combined.includes("دلائل الامامه") ||
        combined.includes("ارشاد القلوب") ||
        combined.includes("كمال الدين")) {
        return "الحديث والرواية";
    }

    if ((!combined.includes("الكافيه") && !combined.includes("كافيه") && combined.includes("الكافي")) || combined.includes("من لا يحضره") || combined.includes("تهذيب الاحكام") || combined.includes("الاستبصار")) return "الكتب الأربعة";
    if (combined.includes("غيبه") || combined.includes("الزام الناصب") || combined.includes("المهدي") || combined.includes("الايقاظ من الهجعه") || combined.includes("النجم الثاقب") || combined.includes("توقيعات") || combined.includes("الرجعه") || combined.includes("الملاحم والفتن")) return "كتب الغيبة";
    if (combined.includes("تفسير") || combined.includes("قران") || combined.includes("عياشي") || combined.includes("برهان") || combined.includes("الميزان") || combined.includes("الثقلين") || combined.includes("فرات الكوفي") || combined.includes("القمي") || combined.includes("اسباب النزول") || combined.includes("عين العبره") || combined.includes("عيون الغرر") || combined.includes("تاويل الايات") || combined.includes("تاويل ما نزل") || combined.includes("مراه الانوار") || combined.includes("المحكم والمتشابه")) return "تفسير أهل البيت";
    if (combined.includes("شبهات") || combined.includes("رد") || combined.includes("مناظرات") || combined.includes("مراجعات") || combined.includes("نقض") || combined.includes("بهجه النظر") || combined.includes("غايه المرام") || combined.includes("حجه الخصام")) return "رد الشبهات";
    if (combined.includes("سيره") || combined.includes("تاريخ") || combined.includes("مقتل") || combined.includes("ارشاد") || combined.includes("هجوم") || combined.includes("فاطمه") || combined.includes("حليه الابرار") || combined.includes("نوادر المعجزات") || combined.includes("عوالم العلوم")) return "سيرة النبي وأهل بيته";
    if (combined.includes("فقه") || combined.includes("احكام") || combined.includes("شرايع") || combined.includes("شرائع") || combined.includes("حدائق") || combined.includes("رساله") || combined.includes("المقنع")) return "الفقه";
    if (combined.includes("عقائد") || combined.includes("عقايد") || combined.includes("توحيد") || combined.includes("امامه") || combined.includes("عدل") || combined.includes("اعتقادات") || combined.includes("سفينه النجاه") || combined.includes("كنز الفوائد") || combined.includes("افصاح")) return "عقائد";
    if (combined.includes("اخلاق") || combined.includes("اداب") || combined.includes("مواعظ")) return "الأخلاق";
    if (combined.includes("دعاء") || combined.includes("ادعيه") || combined.includes("صحيفه") || combined.includes("زياره") || combined.includes("مناجات") || combined.includes("مفاتيح") || combined.includes("اقبال") || combined.includes("مصباح") || combined.includes("مزار") || combined.includes("مهج") || combined.includes("زاد المعاد") || combined.includes("البلد الامين") || combined.includes("الدروع") || combined.includes("فلاح السائل") || combined.includes("جمال الاسبوع")) return "الدعاء والزيارة";
    if (combined.includes("حديث") || combined.includes("بحار") || combined.includes("وافي") || combined.includes("وسائل") || combined.includes("مستدرك") || combined.includes("احتجاج") || combined.includes("عقول") || combined.includes("فضائل") || combined.includes("فضايل") || combined.includes("بصائر") || combined.includes("مناقب") || combined.includes("اصول") || combined.includes("خرائج") || combined.includes("محاسن") || combined.includes("بشاره") || combined.includes("رجال") || combined.includes("كتب الصدوق") || combined.includes("نهج البلاغه") || combined.includes("عيون اخبار") || combined.includes("سليم بن قيس") || combined.includes("معاجز") || combined.includes("مشارق") || combined.includes("امالي") || combined.includes("اختصاص")) return "الحديث والرواية";

    return "المتون العامة";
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

const pendingOfflineChanges = new Set();
const OFFLINE_BOOKS_CACHE = 'jal5is-offline-books-v1';
const OFFLINE_BOOKS_STORAGE_KEY = 'jal5is_offline_book_ids_v1';
const OFFLINE_BOOK_URLS_STORAGE_KEY = 'jal5is_offline_book_urls_v1';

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

function offlineBookButton(bookId, saved) {
    if (!remoteBookControls.offlineSave) return '';
    const icon = saved ? 'fa-circle-check' : 'fa-cloud-arrow-down';
    const label = saved ? 'محفوظ بدون نت ✓' : 'حفظ بدون إنترنت';
    return `<button type="button" class="book-offline-btn ${saved ? 'is-saved' : ''}" data-book-id="${escapeHtml(bookId)}" onclick="toggleOfflineBook('${escapeJsAttr(bookId)}', event)" title="${label}" aria-label="${label}"><i class="fas ${icon}"></i></button>`;
}

function syncOfflineBookButtons(bookId) {
    const saved = isBookSavedOffline(bookId);
    document.querySelectorAll('.book-offline-btn, .offline-reader-btn').forEach(button => {
        if (button.dataset.bookId !== String(bookId)) return;
        button.classList.toggle('is-saved', saved);
        button.title = saved ? 'محفوظ بدون نت ✓ — اضغط للإزالة' : 'حفظ بدون إنترنت';
        button.setAttribute('aria-label', button.title);
        button.innerHTML = `<i class="fas ${saved ? 'fa-circle-check' : 'fa-cloud-arrow-down'}"></i>${button.classList.contains('offline-reader-btn') ? `<span class="offline-reader-label">${saved ? 'محفوظ بدون نت ✓' : 'حفظ بدون إنترنت'}</span>` : ''}`;
    });
    const offlineChip = document.querySelector('#homeCategoryPills [data-home-filter="offline"]');
    if (offlineChip) offlineChip.textContent = `المحفوظة بدون نت (${getOfflineBookIds().length})`;
    if (currentHomeCategoryFilter === 'offline') filterHomeBooksGrid(document.getElementById('homeQuickFilterInput')?.value || '');
}

async function toggleOfflineBook(bookId, event) {
    event?.stopPropagation();
    if (!remoteBookControls.offlineSave) {
        showToast('ميزة الحفظ دون إنترنت غير متاحة حالياً', 'fa-triangle-exclamation');
        return;
    }
    const id = String(bookId || '').trim();
    if (!id || pendingOfflineChanges.has(id)) return;
    pendingOfflineChanges.add(id);
    try {
        if (!window.caches) throw new Error('التخزين دون اتصال غير مدعوم في هذا المتصفح');
        const cache = await caches.open(OFFLINE_BOOKS_CACHE);
        const key = getOfflineBookCacheUrl(id);
        if (isBookSavedOffline(id)) {
            await cache.delete(key);
            if (lastReadBook?.id === id) lastReadBook = null;
            // Older versions also stored a copy under the source URL.
            const urlMap = readJsonStorage(OFFLINE_BOOK_URLS_STORAGE_KEY, {});
            if (Array.isArray(urlMap[id])) {
                await Promise.all(urlMap[id].map(url => cache.delete(url)));
                delete urlMap[id];
                writeJsonStorage(OFFLINE_BOOK_URLS_STORAGE_KEY, urlMap);
            }
            writeJsonStorage(OFFLINE_BOOKS_STORAGE_KEY, getOfflineBookIds().filter(savedId => savedId !== id));
            showToast('تمت إزالة الكتاب من المحفوظات دون إنترنت', 'fa-trash');
        } else {
            const data = await fetchBookData(id);
            await cache.put(key, new Response(JSON.stringify(data), {
                headers: { 'Content-Type': 'application/json; charset=utf-8' }
            }));
            const ids = getOfflineBookIds();
            if (!ids.includes(id)) ids.push(id);
            try {
                localStorage.setItem(OFFLINE_BOOKS_STORAGE_KEY, JSON.stringify(ids));
            } catch (error) {
                await cache.delete(key);
                throw error;
            }
            showToast('حُفظ الكتاب للقراءة دون إنترنت', 'fa-circle-check');
        }
        syncOfflineBookButtons(id);
    } catch (error) {
        console.error('Offline book storage failed:', error);
        showToast(error.message || 'تعذر حفظ الكتاب دون إنترنت', 'fa-triangle-exclamation');
    } finally {
        pendingOfflineChanges.delete(id);
    }
}

// ==================== تحميل ودمج الفهارس الذكي ====================
async function loadLibraryManifest() {
    const container = document.getElementById('dynamicBooksContainer');
    if (!container) return;
    allBooksManifest = {};

    const normalizeManifest = (raw) => {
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
    };

    const mergeBooks = (booksObj, fileUrl) => {
        const manifestFolder = fileUrl.match(/\/manifests\/([^/]+)\//)?.[1] || 'root';
        const sharedManifest = fileUrl.endsWith('/manifest_2.json');
        for (const [id, incoming] of Object.entries(normalizeManifest(booksObj))) {
            if (!incoming || typeof incoming !== 'object') continue;
            if (!allBooksManifest[id]) {
                allBooksManifest[id] = { ...incoming };
            } else {
                const old = allBooksManifest[id];
                allBooksManifest[id] = { ...old, ...incoming };
                if ((old.cover || '').trim() && !(incoming.cover || '').trim()) allBooksManifest[id].cover = old.cover;
                if (Array.isArray(old.pages) && !Array.isArray(incoming.pages)) allBooksManifest[id].pages = old.pages;
                if (Array.isArray(old.toc) && !Array.isArray(incoming.toc)) allBooksManifest[id].toc = old.toc;
            }
            const folder = sharedManifest ? (MANIFEST_2_DATA_IDS.has(id) ? 'data' : 'root') : manifestFolder;
            const filename = `${encodeURIComponent(id)}.json`;
            // Admin uploads are registered directly under data/books/.
            const uploadPath = `./data/books/${filename}`;
            allBooksManifest[id]._bookPath = incoming.json_url === uploadPath || incoming.file === uploadPath
                ? uploadPath : `./data/books/${folder}/${filename}`;
        }
    };

    try {
        const results = await Promise.all(MANIFEST_FILES.map(async fileUrl => {
            const remote = CLOUD_FALLBACK_URL + fileUrl.replace(/^\.\//, '');
            for (const url of navigator.onLine ? [fileUrl, remote] : [fileUrl]) {
                try {
                    const data = await fetchWithTimeout(url, {}, 7000,
                        response => response.ok ? response.json() : null);
                    if (data) return data;
                } catch { /* Fall back independently so a single lost manifest can recover. */ }
            }
            return null;
        }));
        results.forEach((data, i) => mergeBooks(data, MANIFEST_FILES[i]));

        if (Object.keys(allBooksManifest).length === 0) throw new Error('لم يتم العثور على أي بيانات في ملفات manifest');

        libraryManifestReady = true;
        processAndRenderBooks(allBooksManifest);
        restorePinnedComparisonFromStorage();

        const urlParams = new URLSearchParams(window.location.search);
        const targetBookId = urlParams.get('book');
        const targetPage = toWesternDigits(urlParams.get('page') || '').trim();
        const targetOccurrence = Number(toWesternDigits(urlParams.get('occ') || '1'));
        const targetQuote = urlParams.get('quote');
        const initialQuery = urlParams.get('q');
        if (targetBookId && Object.hasOwn(allBooksManifest, targetBookId)) {
            const b = allBooksManifest[targetBookId];
            if (b.pdf_url) window.open(b.pdf_url, '_blank', 'noopener,noreferrer');
            else loadAndOpenBook(targetBookId, b.title, b.toc, b.total_pages, targetPage ? Number(targetPage) : null, targetQuote || '', null, targetOccurrence);
        } else if (initialQuery) {
            const searchInput = document.getElementById('searchInput');
            if (searchInput) searchInput.value = initialQuery;
            openSearch();
            handleSearchInput(initialQuery);
        }
    } catch (err) {
        console.error(err);
        container.innerHTML = `<div class="library-load-status" data-kind="error"><i class="fas fa-triangle-exclamation"></i><span>تعذر تحميل الفهارس. تأكد من اتصال الإنترنت أو مسارات الفهارس.</span></div>`;
    }
}

// ==================== بناء واجهة الكتب والرفوف التفاعلية ====================
function normalizedBookTitle(value) {
    return cleanBookTitle(normalizeArabicText(value));
}

function bookControls(config) {
    return {
        bookTitleOverrides: config.bookTitleOverrides || {},
        bookCoverOverrides: config.bookCoverOverrides || {},
        featuredBooks: Array.isArray(config.featuredBooks) ? config.featuredBooks : [],
        hiddenBooks: Array.isArray(config.hiddenBooks) ? config.hiddenBooks : [],
        offlineSave: config.features?.offlineSave !== false
    };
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

let titleOverrides = new Map();
let coverOverrides = new Map();

function getBookOverrideValue(index, titles) {
    if (!index.size) return '';
    for (const title of titles) {
        const match = index.get(normalizedBookTitle(title));
        if (match) return match;
    }
    return '';
}

function getBookGroupDisplayTitle(groupTitle, booksInGroup = []) {
    return getBookOverrideValue(titleOverrides, [
        groupTitle,
        ...booksInGroup.map(book => book.title)
    ]) || groupTitle;
}

function getBookGroupCoverOverride(groupTitle, booksInGroup = []) {
    return getBookOverrideValue(coverOverrides, [
        groupTitle,
        ...booksInGroup.map(book => book.title),
        ...booksInGroup.map(book => book.series)
    ]);
}

function getBuiltInCover(book) {
    const url = String(book?.cover || '').trim();
    return LOCAL_BOOK_COVERS[url] || url;
}

function getBuiltInGroupCover(booksInGroup) {
    return getBuiltInCover(booksInGroup.find(book => book.cover?.trim()));
}

function getBookGroupCover(groupTitle, booksInGroup) {
    return getBookGroupCoverOverride(groupTitle, booksInGroup) || getBuiltInGroupCover(booksInGroup);
}

function getBookDisplayTitle(book, fallbackTitle = '') {
    const bookTitle = String(book?.title || fallbackTitle || '').trim();
    const groupTitle = book?._groupName || getGroupName(book || { title: bookTitle }, book?.id || '');
    return getBookGroupDisplayTitle(groupTitle || fallbackTitle || bookTitle, book ? [book] : []);
}

function processAndRenderBooks(data) {
    const container = document.getElementById('dynamicBooksContainer');
    const track = document.getElementById('heroSliderTrack');
    const indicators = document.getElementById('heroIndicators');
    if (!container) return;

    const cards = document.createDocumentFragment();
    const slides = document.createDocumentFragment();
    const dots = document.createDocumentFragment();
    const favorites = new Set(getFavoriteBookIds());
    const offline = new Set(getOfflineBookIds());
    const hidden = new Set(remoteBookControls.hiddenBooks.map(normalizedBookTitle));
    const featured = new Set(remoteBookControls.featuredBooks.map(normalizedBookTitle));
    const categoriesCount = {};
    searchIndex = [];
    allBookGroupsMap = {};

    Object.keys(data).forEach(bookId => {
        const book = data[bookId];
        const groupName = getGroupName(book, bookId);
        if (hidden.size && (hidden.has(normalizedBookTitle(book.title)) || hidden.has(normalizedBookTitle(groupName)))) return;
        book.id = bookId;
        const categoryName = getBookCategory(book);
        book._groupName = groupName;
        book._categoryName = categoryName;

        searchIndex.push({
            id: bookId,
            title: book.title || '',
            author: book.author || book.writer || book.authors || '',
            category: categoryName,
            group: groupName,
            toc: Array.isArray(book.toc) ? book.toc : [],
            pdf: !!book.pdf_url
        });

        if (!allBookGroupsMap[groupName]) allBookGroupsMap[groupName] = [];
        allBookGroupsMap[groupName].push(book);
    });

    const collator = new Intl.Collator('ar', { numeric: true, sensitivity: 'base' });
    const sortedGroupTitles = Object.keys(allBookGroupsMap).sort(collator.compare);

    let heroCount = 0;
    const maxHeroSlides = 10;

    sortedGroupTitles.forEach(groupTitle => {
        const booksInGroup = allBookGroupsMap[groupTitle];
        booksInGroup.sort((a, b) => getVolumeNumber(a) - getVolumeNumber(b));

        const mainBook = booksInGroup[0];
        const groupCategory = mainBook._categoryName;
        categoriesCount[groupCategory] = (categoriesCount[groupCategory] || 0) + 1;

        const isSeries = booksInGroup.length > 1;
        const isPdfManuscript = !!mainBook.pdf_url;

        const displayTitle = getBookGroupDisplayTitle(groupTitle, booksInGroup);
        const coverSrc = getBookGroupCover(groupTitle, booksInGroup);

        let coverHtml = createCoverHtml(coverSrc, displayTitle, isPdfManuscript, groupCategory);
        let subtitle = isPdfManuscript
            ? `${mainBook.total_pages || 0} لوحة (مخطوط PDF)`
            : (isSeries ? `${booksInGroup.length} أجزاء / مجلدات` : `${mainBook.total_pages || 0} صفحة`);

        let cleanTitleForSearch = normalizeArabicText(groupTitle);
        const isFeatured = featured.has(normalizedBookTitle(groupTitle)) || featured.has(normalizedBookTitle(mainBook.title)) ||
            cleanTitleForSearch.includes("الهجوم") ||
            cleanTitleForSearch.includes("نعماني") ||
            cleanTitleForSearch.includes("الكافي") ||
            cleanTitleForSearch.includes("سجاديه") ||
            cleanTitleForSearch.includes("توحيد المفضل") ||
            cleanTitleForSearch.includes("نهج البلاغه") ||
            cleanTitleForSearch.includes("بحار الانوار");

        if (track && isFeatured && heroCount < maxHeroSlides) {
            const slide = document.createElement('div');
            slide.className = 'hero-slide tactile-btn';
            slide.innerHTML = `
                ${coverHtml}
                <div class="hero-slide-content">
                    <span class="hero-slide-tag">${escapeHtml(groupCategory)}</span>
                    <h4 class="hero-slide-title">${escapeHtml(displayTitle)}</h4>
                    <p class="hero-slide-desc">${escapeHtml(subtitle)}</p>
                    <button class="hero-slide-btn"><i class="fas fa-book-open" aria-hidden="true"></i> مطالعة وبحث</button>
                </div>
            `;
            attachTactilePhysics(slide);

            if (isPdfManuscript) slide.onclick = () => window.open(mainBook.pdf_url, '_blank');
            else if (isSeries) slide.onclick = () => openVolumesModal(groupTitle, booksInGroup);
            else slide.onclick = () => loadAndOpenBook(mainBook.id, mainBook.title, mainBook.toc, mainBook.total_pages);

            slides.appendChild(slide);

            const dot = document.createElement('div');
            dot.className = 'hero-dot' + (heroCount === 0 ? ' active' : '');
            dots.appendChild(dot);
            heroCount++;
        }

        const card = document.createElement("div");
        card.className = "book-card tactile-btn";
        card.dataset.groupTitle = normalizeArabicText(groupTitle);
        card.dataset.category = groupCategory;
        card.dataset.bookId = mainBook.id;
        card.dataset.bookIds = JSON.stringify(booksInGroup.map(book => book.id));
        card.innerHTML = `
            <button class="book-favorite-btn tactile-btn ${favorites.has(mainBook.id) ? 'active' : ''}" title="${favorites.has(mainBook.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}" onclick="toggleFavoriteBook('${escapeJsAttr(mainBook.id)}', event)"><i class="${favorites.has(mainBook.id) ? 'fas' : 'far'} fa-star"></i></button>
            ${isPdfManuscript ? '' : offlineBookButton(mainBook.id, offline.has(mainBook.id))}
            ${coverHtml}
            <div class="book-info">
                <h4 class="text-white">${escapeHtml(displayTitle)}</h4>
                <p class="text-muted">${escapeHtml(subtitle)}</p>
                <div class="progress-bar v2-book-progress" style="width: 100%;"><div class="progress-fill" style="width: ${getBookProgressPercent(mainBook.id)}%;"></div></div>
            </div>
        `;

        attachTactilePhysics(card);
        if (isPdfManuscript) {
            card.onclick = () => window.open(mainBook.pdf_url, '_blank');
        } else if (isSeries) {
            card.onclick = () => openVolumesModal(groupTitle, booksInGroup);
        } else {
            card.onclick = () => loadAndOpenBook(mainBook.id, mainBook.title, mainBook.toc, mainBook.total_pages);
        }
        cards.appendChild(card);
    });

    container.replaceChildren(cards);
    if (!sortedGroupTitles.length) {
        container.innerHTML = '<div style="color:var(--text-muted); grid-column: span 3; text-align: center;">قائمة الكتب فارغة.</div>';
    }
    track?.replaceChildren(slides);
    indicators?.replaceChildren(dots);
    setupHeroSlider(heroCount);
    renderHomeCategoryPills(categoriesCount, favorites, offline);
    const filter = document.getElementById('homeQuickFilterInput')?.value || '';
    if (filter || currentHomeCategoryFilter !== 'all') filterHomeBooksGrid(filter);
    if (document.getElementById('searchView').classList.contains('active')) renderSearchFilterPills(allBookGroupsMap);
    if (document.getElementById('catalogView').classList.contains('active')) renderCatalogAccordion();
    renderContinueReading();
}

function applyRemoteBookControls(config) {
    const next = bookControls(config);
    if (JSON.stringify(next) === JSON.stringify(remoteBookControls)) return;
    remoteBookControls = next;
    titleOverrides = indexOverrides(next.bookTitleOverrides);
    coverOverrides = indexOverrides(next.bookCoverOverrides);
    const offlineButton = document.querySelector('.offline-reader-btn');
    if (offlineButton) offlineButton.hidden = !next.offlineSave;
    if (libraryManifestReady) processAndRenderBooks(allBooksManifest);
}

function applyRemoteDailyHadiths(items, pinned) {
    if (pinned?.enabled === true && typeof pinned.text === 'string' && pinned.text.trim()) {
        // Search, share and Studio must consume the same hadith that is on screen.
        clearInterval(hadithIntervalTimer);
        dailyHadithCollection = [{ text: pinned.text.trim(), source: String(pinned.source || '') }];
        loadRandomDailyHadith();
        return;
    }
    const customItems = Array.isArray(items) ? items.filter(item =>
        item && typeof item.text === 'string' && item.text.trim()
    ).map(item => ({ text: item.text.trim(), source: String(item.source || '').trim() })) : [];
    if (!customItems.length) return;
    dailyHadithCollection = customItems;
    loadRandomDailyHadith();
}

function renderHomeCategoryPills(categoriesCount, favorites, offline) {
    const host = document.getElementById('homeCategoryPills');
    if (!host) return;
    const totalGroups = Object.keys(allBookGroupsMap).length;
    let html = `<button class="filter-pill ${currentHomeCategoryFilter === 'all' ? 'active' : ''} tactile-btn" data-home-filter="all" onclick="setHomeCategoryFilter('all')">الكل (${totalGroups})</button>`;
    const favoriteGroups = Object.values(allBookGroupsMap).filter(group => group[0] && favorites.has(group[0].id)).length;
    html += `<button class="filter-pill ${currentHomeCategoryFilter === 'favorites' ? 'active' : ''} tactile-btn" data-home-filter="favorites" onclick="setHomeCategoryFilter('favorites')">المفضّلة <svg class="favorite-filter-star" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.2 2.95 6 6.62.96-4.78 4.66 1.13 6.59L12 17.3l-5.92 3.11 1.13-6.59-4.78-4.66L9.05 8.2z"/></svg> (${favoriteGroups})</button>`;
    html += `<button class="filter-pill ${currentHomeCategoryFilter === 'offline' ? 'active' : ''} tactile-btn" data-home-filter="offline" onclick="setHomeCategoryFilter('offline')">المحفوظة بدون نت (${offline.size})</button>`;
    const categoryOrder = [
        "الكتب الأربعة", "تفسير أهل البيت", "الحديث والرواية", "كتب الغيبة",
        "عقائد", "الفقه", "سيرة النبي وأهل بيته", "رد الشبهات",
        "الأخلاق", "الدعاء والزيارة", "المخطوطات والوثائق التراثية", "المتون العامة"
    ];
    categoryOrder.forEach(cat => {
        if (!categoriesCount[cat]) return;
        html += `<button class="filter-pill ${currentHomeCategoryFilter === cat ? 'active' : ''} tactile-btn" data-home-filter="${escapeHtml(cat)}" onclick="setHomeCategoryFilter('${escapeJsAttr(cat)}')">${escapeHtml(cat)} (${categoriesCount[cat]})</button>`;
    });
    host.innerHTML = html;
}

function setHomeCategoryFilter(catName) {
    currentHomeCategoryFilter = catName;
    document.querySelectorAll('#homeCategoryPills .filter-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.homeFilter === catName);
    });
    filterHomeBooksGrid(document.getElementById('homeQuickFilterInput')?.value || '');
}

function filterHomeBooksGrid(query = '') {
    const normQ = normalizeArabicText(query);
    const saved = currentHomeCategoryFilter === 'offline' ? new Set(getOfflineBookIds()) : null;
    const cards = document.querySelectorAll('#dynamicBooksContainer .book-card');
    cards.forEach(card => {
        const matchText = !normQ || (card.dataset.groupTitle || '').includes(normQ);
        let matchCat = currentHomeCategoryFilter === 'all' ||
            (currentHomeCategoryFilter === 'favorites' ? isFavoriteBook(card.dataset.bookId) : card.dataset.category === currentHomeCategoryFilter);
        if (saved) {
            const ids = JSON.parse(card.dataset.bookIds || '[]');
            matchCat = ids.some(id => saved.has(id));
        }
        card.style.display = (matchText && matchCat) ? '' : 'none';
    });
}

function toggleShelfLayoutMode() {
    isShelfListView = !isShelfListView;
    const container = document.getElementById('dynamicBooksContainer');
    const btn = document.getElementById('shelfViewToggleBtn');
    if (container) container.classList.toggle('list-view-mode', isShelfListView);
    if (btn) btn.innerHTML = `<i class="fas ${isShelfListView ? 'fa-table-cells-large' : 'fa-list'}"></i>`;
}

let heroSliderTimer = null;
function setupHeroSlider(count) {
    clearInterval(heroSliderTimer);
    let currentIndex = 0;
    const track = document.getElementById('heroSliderTrack');
    if (!track) return;
    track.onscroll = null;
    if (count < 2) return;
    const dots = document.querySelectorAll('.hero-dot');
    track.onscroll = () => {
        const index = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        if (index < count && index !== currentIndex) {
            dots[currentIndex]?.classList.remove('active');
            dots[index]?.classList.add('active');
            currentIndex = index;
        }
    };

    heroSliderTimer = setInterval(() => {
        if (document.hidden || !track.clientWidth) return;
        const nextIndex = (currentIndex + 1) % count;
        const slide = track.children[nextIndex];
        if (slide) {
            const isRtl = getComputedStyle(track).direction === 'rtl';
            const targetLeft = (isRtl ? -1 : 1) * nextIndex * track.clientWidth;
            track.scrollTo({ left: targetLeft, behavior: 'smooth' });
        }
    }, 4500);
}

// ==================== الفهرس الموضوعي والأكورديون ====================
function renderCatalogAccordion() {
    const catalogContainer = document.getElementById('catalogAccordionContainer');
    if (!catalogContainer) return;

    if (Object.keys(allBooksManifest).length === 0) {
        catalogContainer.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:30px;">جاري تحميل الفهرس...</div>';
        return;
    }

    const favorites = new Set(getFavoriteBookIds());
    const offline = new Set(getOfflineBookIds());
    const categoriesMap = {};
    Object.keys(allBookGroupsMap).forEach(groupTitle => {
        const booksInGroup = allBookGroupsMap[groupTitle];
        const mainBook = booksInGroup[0];
        const cat = mainBook._categoryName;

        if (!categoriesMap[cat]) categoriesMap[cat] = [];
        categoriesMap[cat].push({ groupTitle, booksInGroup, mainBook });
    });

    catalogContainer.innerHTML = '';

    const categoryOrder = [
        "تفسير أهل البيت", "الكتب الأربعة", "الحديث والرواية", "كتب الغيبة",
        "عقائد", "الفقه", "سيرة النبي وأهل بيته", "رد الشبهات",
        "الأخلاق", "الدعاء والزيارة", "المخطوطات والوثائق التراثية", "المتون العامة"
    ];

    const collator = new Intl.Collator('ar', { numeric: true });
    const sortedCategories = Object.keys(categoriesMap).sort((a, b) => {
        let indexA = categoryOrder.indexOf(a.trim());
        let indexB = categoryOrder.indexOf(b.trim());
        if (indexA === -1) indexA = 999;
        if (indexB === -1) indexB = 999;
        if (indexA === 999 && indexB === 999) return a.localeCompare(b, 'ar');
        return indexA - indexB;
    });

    sortedCategories.forEach((catName, index) => {
        const items = categoriesMap[catName];
        if (!items || items.length === 0) return;

        items.sort((a, b) => collator.compare(a.groupTitle, b.groupTitle));

        const accordionId = `acc_item_${index}`;
        const itemDiv = document.createElement('div');
        itemDiv.className = 'catalog-accordion-item';
        itemDiv.dataset.catName = normalizeArabicText(catName);
        itemDiv.innerHTML = `
            <div class="catalog-accordion-header tactile-btn" onclick="toggleAccordionBody('${accordionId}')">
                <h4><i class="fas fa-bookmark text-gold"></i> ${escapeHtml(catName)} <span class="results-badge" style="font-size: 10px; margin-right: 6px;">${items.length} كتاب</span></h4>
                <div class="catalog-category-actions">
                    <button class="tactile-btn search-action-chip" onclick="searchInSpecificCategory('${escapeJsAttr(catName)}', event)" title="بحث شامل في كتب هذا القسم فقط">
                        <i class="fas fa-magnifying-glass"></i> بحث في القسم
                    </button>
                    <i class="fas fa-chevron-down text-gold" id="icon_${accordionId}" style="transition: transform 0.3s;"></i>
                </div>
            </div>
            <div class="catalog-accordion-body" id="${accordionId}">
                <div class="books-grid-container" id="grid_${accordionId}" style="padding: 4px 0 !important;"></div>
            </div>
        `;
        attachTactilePhysics(itemDiv.querySelector('.catalog-accordion-header'));

        const gridEl = itemDiv.querySelector(`#grid_${accordionId}`);
        items.forEach(item => {
            const { groupTitle, booksInGroup, mainBook } = item;
            const isSeries = booksInGroup.length > 1;
            const isPdfManuscript = !!mainBook.pdf_url;
            const displayTitle = getBookGroupDisplayTitle(groupTitle, booksInGroup);

            const coverSrc = getBookGroupCover(groupTitle, booksInGroup);

            let coverHtml = createCoverHtml(coverSrc, displayTitle, isPdfManuscript, getBookCategory(mainBook));
            let subtitle = isPdfManuscript
                ? `${mainBook.total_pages || 0} لوحة (مخطوط PDF)`
                : (isSeries ? `${booksInGroup.length} أجزاء` : `${mainBook.total_pages || 0} صفحة`);

            const card = document.createElement("div");
            card.className = "book-card tactile-btn";
            card.dataset.bookTitle = normalizeArabicText(groupTitle);
            card.dataset.bookId = mainBook.id;
            card.dataset.bookIds = JSON.stringify(booksInGroup.map(book => book.id));
            card.innerHTML = `
                <button class="book-favorite-btn tactile-btn ${favorites.has(mainBook.id) ? 'active' : ''}" title="${favorites.has(mainBook.id) ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}" onclick="toggleFavoriteBook('${escapeJsAttr(mainBook.id)}', event)"><i class="${favorites.has(mainBook.id) ? 'fas' : 'far'} fa-star"></i></button>
                ${isPdfManuscript ? '' : offlineBookButton(mainBook.id, offline.has(mainBook.id))}
                ${coverHtml}
                <div class="book-info">
                    <h4 class="text-white">${escapeHtml(displayTitle)}</h4>
                    <p class="text-muted">${escapeHtml(subtitle)}</p>
                    <div class="progress-bar v2-book-progress" style="width: 100%;"><div class="progress-fill" style="width: ${getBookProgressPercent(mainBook.id)}%;"></div></div>
                </div>
            `;

            attachTactilePhysics(card);
            if (isPdfManuscript) card.onclick = () => window.open(mainBook.pdf_url, '_blank');
            else if (isSeries) card.onclick = () => openVolumesModal(groupTitle, booksInGroup);
            else card.onclick = () => loadAndOpenBook(mainBook.id, mainBook.title, mainBook.toc, mainBook.total_pages);
            gridEl.appendChild(card);
        });
        catalogContainer.appendChild(itemDiv);
    });
}

function toggleAccordionBody(accId) {
    const bodyEl = document.getElementById(accId);
    const iconEl = document.getElementById(`icon_${accId}`);
    if (!bodyEl) return;

    const isOpen = bodyEl.classList.contains('open');
    bodyEl.classList.toggle('open', !isOpen);
    if (iconEl) iconEl.className = !isOpen ? 'fas fa-chevron-up text-gold' : 'fas fa-chevron-down text-gold';
}

function expandOrCollapseAllCategories() {
    allCatalogExpanded = !allCatalogExpanded;
    document.querySelectorAll('.catalog-accordion-body').forEach(b => b.classList.toggle('open', allCatalogExpanded));
    document.querySelectorAll('.catalog-accordion-header i[id^="icon_"]').forEach(i => {
        i.className = allCatalogExpanded ? 'fas fa-chevron-up text-gold' : 'fas fa-chevron-down text-gold';
    });
}

function filterCatalogAccordion(val = '') {
    const norm = normalizeArabicText(val);
    document.querySelectorAll('#catalogAccordionContainer .catalog-accordion-item').forEach(acc => {
        if (!norm) {
            acc.style.display = '';
            acc.querySelectorAll('.book-card').forEach(c => c.style.display = '');
            return;
        }
        const catMatches = (acc.dataset.catName || '').includes(norm);
        let anyBookMatches = false;
        acc.querySelectorAll('.book-card').forEach(card => {
            const bm = catMatches || (card.dataset.bookTitle || '').includes(norm);
            card.style.display = bm ? '' : 'none';
            if (bm) anyBookMatches = true;
        });
        acc.style.display = (catMatches || anyBookMatches) ? '' : 'none';
        if (anyBookMatches) {
            acc.querySelector('.catalog-accordion-body')?.classList.add('open');
        }
    });
}

function searchInSpecificCategory(catName, event) {
    if (event) event.stopPropagation();
    selectCategoryScopePreset(catName);
    applyCustomBooksScope();
}

// ==================== قائمة اختيار الأجزاء والمجلدات ====================
function openVolumesModal(seriesTitle, volumesList) {
    const modalTitle = document.getElementById('volumesModalTitle');
    const container = document.getElementById('volumesListContainer');
    const searchSeriesBtn = document.getElementById('searchInSeriesBtn');
    const displayTitle = getBookGroupDisplayTitle(seriesTitle, volumesList);
    if (modalTitle) modalTitle.innerText = displayTitle;
    if (!container) return;

    if (searchSeriesBtn) {
        searchSeriesBtn.onclick = () => {
            closeVolumesModal();
            customSelectedGroups.clear();
            customSelectedGroups.add(seriesTitle);
            currentSearchScope = 'custom';
            updateCustomScopeBadge();
            openSearch();
            showToast(`تم حصر نطاق البحث في جميع أجزاء: ${seriesTitle}`, 'fa-bullseye');
        };
    }

    volumesList.sort((a, b) => getVolumeNumber(a) - getVolumeNumber(b));
    container.innerHTML = '';
    const coverOverride = getBookGroupCoverOverride(seriesTitle, volumesList);
    const groupCover = getBuiltInGroupCover(volumesList);

    volumesList.forEach(vol => {
        let volNum = getVolumeNumber(vol);
        let volLabel = (volNum !== 999 && !isNaN(volNum)) ? `الجزء ${volNum} — ${displayTitle}` : displayTitle;
        const volumeCover = coverOverride || getBuiltInCover(vol) || groupCover;
        const volumeCoverHtml = volumeCover
            ? `<img class="volume-override-cover" src="${escapeHtml(volumeCover)}" alt="${escapeHtml(displayTitle)}" loading="lazy" decoding="async">`
            : '<i class="fas fa-book text-gold" aria-hidden="true"></i>';

        const item = document.createElement('div');
        item.className = 'toc-item tactile-btn';
        item.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px; overflow: hidden;">
                ${volumeCoverHtml}
                <span class="toc-item-title" style="font-weight: bold; font-size: 13px;">${escapeHtml(volLabel)}</span>
            </div>
            <span class="toc-item-page">${vol.total_pages || 0} ص</span>
        `;
        attachTactilePhysics(item);
        item.onclick = () => {
            closeVolumesModal();
            if (vol.pdf_url) {
                window.open(vol.pdf_url, '_blank');
            } else {
                loadAndOpenBook(vol.id, vol.title, vol.toc, vol.total_pages);
            }
        };
        container.appendChild(item);
    });

    const filterWrap = document.getElementById('volumesFilterWrap');
    const filterInput = document.getElementById('volumesFilterInput');
    if (filterWrap) filterWrap.style.display = volumesList.length > 6 ? 'flex' : 'none';
    if (filterInput) filterInput.value = '';

    const modal = document.getElementById('volumesModal');
    if (modal) modal.style.display = 'flex';
}

function filterVolumesList(query = '') {
    const norm = normalizeArabicText(toWesternDigits(query));
    document.querySelectorAll('#volumesListContainer .toc-item').forEach(el => {
        const txt = normalizeArabicText(toWesternDigits(el.querySelector('.toc-item-title')?.textContent || ''));
        el.style.display = (!norm || txt.includes(norm)) ? '' : 'none';
    });
}

function closeVolumesModal() {
    const modal = document.getElementById('volumesModal');
    if (modal) modal.style.display = 'none';
}
// ============================================================================
// خزانة علوم العترة | صُحُف المطهَّرين — المحرك البحثي والقارئ الأسطوري (V12 Pro)
// الجزء الثاني (2 من 2): القارئ، المقارنة، التوثيق، البحث الفائق
// ============================================================================

// ==================== محرك القارئ وجلب البيانات ====================
const pendingBookLoads = new Map();
let lastReadBook = null;

// Only toggleOfflineBook persists a payload. Searches may read a saved copy
// but own their requests so they can release each batch after scanning.
async function fetchBookData(bookId, { forSearch = false, signal } = {}) {
    const id = String(bookId || '').trim();
    if (!id) throw new Error("معرّف الكتاب فارغ");
    if (lastReadBook?.id === id) return lastReadBook.data;
    // A cancelled search must never abort a reader or explicit offline save.
    if (forSearch) return readBookData(id, signal);
    if (!pendingBookLoads.has(id)) {
        const task = readBookData(id).finally(() => pendingBookLoads.delete(id));
        pendingBookLoads.set(id, task);
    }
    const data = await pendingBookLoads.get(id);
    lastReadBook = { id, data };
    return data;
}

function getFallbackBookUrls(cleanId) {
    const manifestBook = allBooksManifest[cleanId] || {};
    const fallbackId = cleanId.replace(/_[0-9]+$/, '').replace(/_ج[0-9]+$/, '');
    const ids = [...new Set([cleanId, fallbackId].filter(Boolean))];
    const manifestUrls = [
        manifestBook.json_url, manifestBook.url, manifestBook.json,
        manifestBook.file, manifestBook.file_path, manifestBook.path, manifestBook.src
    ].filter(value => typeof value === 'string' && /\.json(?:$|\?)/i.test(value));
    const candidates = [
        `./data/books/${encodeURIComponent(cleanId)}.json`,
        ...manifestUrls
    ];
    ids.forEach(id => FALLBACK_BOOK_FOLDERS.forEach(folder => {
        candidates.push(`${folder}${encodeURIComponent(id)}.json`);
    }));
    candidates.push(`${CLOUD_FALLBACK_URL}${encodeURIComponent(cleanId)}.json`);

    return candidates;
}

async function readBookData(id, signal) {
    if (window.caches && isBookSavedOffline(id)) {
        try {
            const saved = await caches.match(getOfflineBookCacheUrl(id), { cacheName: OFFLINE_BOOKS_CACHE });
            if (saved) {
                const data = await saved.json();
                if (Array.isArray(data?.pages)) return data;
            }
            // Storage eviction can remove the payload without clearing localStorage.
            if (!pendingOfflineChanges.has(id)) {
                writeJsonStorage(OFFLINE_BOOKS_STORAGE_KEY, getOfflineBookIds().filter(savedId => savedId !== id));
                syncOfflineBookButtons(id);
            }
        } catch (error) {
            console.warn('Offline cache lookup failed; trying the network:', error);
        }
    }

    const path = allBooksManifest[id]?._bookPath;
    const candidates = path ? [path] : getFallbackBookUrls(id);
    const seen = new Set();
    for (const candidate of candidates) {
        if (signal?.aborted) throw new DOMException('Search stopped', 'AbortError');
        let url;
        try {
            url = new URL(candidate, document.baseURI).href;
        } catch (_) {
            continue;
        }
        if (seen.has(url)) continue;
        seen.add(url);
        try {
            const data = await fetchWithTimeout(url, { cache: 'no-store', signal },
                url.startsWith(CLOUD_FALLBACK_URL) ? 7000 : 6500,
                response => response.ok ? response.json() : null);
            if (Array.isArray(data?.pages)) return data;
        } catch (error) {
            if (signal?.aborted) throw error;
        }
    }

    throw new Error("تعذر جلب ملف الكتاب");
}

async function loadAndOpenBook(bookId, bookTitle, bookToc, totalPages, targetPageNumber = null, highlightQuery = "", targetPageIndex = null, targetOccurrence = 1) {
    showView('readerView', !document.getElementById('readerView').classList.contains('active'));
    const request = ++readerRequest;
    currentBookId = bookId;
    currentBookPages = [];
    currentBookToc = [];
    currentPageIndex = 1;
    history.replaceState({
        view: 'readerView', book: bookId, page: targetPageNumber, pageIndex: targetPageIndex, occurrence: targetOccurrence
    }, '');
    const selectedBook = allBooksManifest[bookId] || { id: bookId, title: bookTitle || bookId };
    currentBookTitle = getBookDisplayTitle(selectedBook, bookTitle || bookId);
    const offlineReaderButton = document.querySelector('.offline-reader-btn');
    if (offlineReaderButton) offlineReaderButton.dataset.bookId = String(bookId);
    syncOfflineBookButtons(String(bookId));
    currentActiveSearchHighlight = "";
    currentDeepLinkQuote = highlightQuery || "";
    const titleEl = document.getElementById('readerTitle');
    if (titleEl) titleEl.innerText = currentBookTitle;
    document.title = `${currentBookTitle} | مكتبة سيد الساجدين`;

    const contentDiv = document.getElementById('pageContent');
    if (contentDiv) {
        contentDiv.innerHTML = '<div style="text-align:center; color:var(--text-muted); padding:50px;"><i class="fas fa-spinner fa-spin fa-2x text-gold"></i><p style="margin-top:10px;">جاري استحضار المتن المبارك...</p></div>';
    }

    try {
        const bookData = await fetchBookData(bookId);
        if (request !== readerRequest) return;
        currentBookPages = bookData.pages || [];
        currentBookToc = bookData.toc || bookToc || allBooksManifest[bookId]?.toc || [];
        currentBookTotalPages = bookData.total_pages || totalPages || currentBookPages.length;

        initReaderEngine(targetPageNumber, targetPageIndex, targetOccurrence);
    } catch (err) {
        if (request !== readerRequest) return;
        if (contentDiv) {
            contentDiv.innerHTML = `<div style="text-align:center; color:#ff6b6b; padding:30px;">⚠️ تعذر فتح الكتاب (${escapeHtml(bookId)}.json). تأكد من اتصال الإنترنت أو رفع الأجزاء.</div>`;
        }
    }
}

function printedPageNumber(page) {
    return Number(toWesternDigits(page.page_number));
}

function sortedBookPages(pages) {
    // Stable sorting keeps equal printed numbers in source order, as in SEO.
    return [...pages].sort((a, b) => printedPageNumber(a) - printedPageNumber(b));
}

function getPageIndexByPrintedNumber(pageNumber, occurrence = 1, pages = currentBookPages, pageIndex = null) {
    const target = Number(toWesternDigits(pageNumber));
    // In-app search results and saved citations already know their exact reader index.
    const saved = Number(pageIndex) - 1;
    if (pages[saved] && printedPageNumber(pages[saved]) === target) return saved;
    const first = pages.findIndex(page => printedPageNumber(page) === target);
    if (first < 0 || !Number.isSafeInteger(occurrence) || occurrence <= 1) return first;
    const index = first + occurrence - 1;
    return index < pages.length && printedPageNumber(pages[index]) === target ? index : first;
}

function initReaderEngine(targetPageNumber = null, targetPageIndex = null, targetOccurrence = 1) {
    currentBookPages = sortedBookPages(currentBookPages);
    const targetIdx = getPageIndexByPrintedNumber(targetPageNumber, targetOccurrence, currentBookPages, targetPageIndex);
    if (targetPageNumber !== null && targetPageNumber !== undefined) {
        if (targetIdx !== -1) {
            currentPageIndex = targetIdx + 1;
        } else if (Number.isInteger(Number(targetPageIndex)) && Number(targetPageIndex) >= 1 && Number(targetPageIndex) <= currentBookPages.length) {
            currentPageIndex = Number(targetPageIndex);
        } else {
            currentPageIndex = Math.min(Math.max(1, Number(toWesternDigits(String(targetPageNumber))) || 1), currentBookPages.length || 1);
        }
    } else if (Number.isInteger(Number(targetPageIndex)) && Number(targetPageIndex) >= 1 && Number(targetPageIndex) <= currentBookPages.length) {
        currentPageIndex = Number(targetPageIndex);
    } else {
        const savedLastPage = parseInt(readJsonStorage(`last_page_${currentBookId}`, 0), 10);
        if (Number.isFinite(savedLastPage) && savedLastPage >= 1 && savedLastPage <= currentBookPages.length) {
            currentPageIndex = savedLastPage;
        } else {
            currentPageIndex = 1;
        }
    }

    renderCurrentPage();
    renderTocList();
    renderBookmarksList();
}

function getCurrentChapterForPage(realPageNum) {
    if (!Array.isArray(currentBookToc) || currentBookToc.length === 0) return "";
    let currentChap = "";
    const pNum = Number(realPageNum) || 1;
    for (const item of currentBookToc) {
        const cPage = Number(item.page_number) || 0;
        if (cPage <= pNum) {
            currentChap = item.title || "";
        } else {
            break;
        }
    }
    return currentChap;
}

function cleanPageWatermarkHtml(rawHtml) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = rawHtml || "";
    tempDiv.querySelectorAll('*').forEach(el => {
        if (el.textContent && el.textContent.toLowerCase().includes('t.me/jali4s') && el.textContent.length < 250) {
            el.remove();
        }
    });
    let cleaned = tempDiv.innerHTML;
    cleaned = cleaned.replace(/مكتبة\s*ال[اإ]مام\s*السجاد:\s*(?:جليس\s*الكليني|صُحُف\s*المطهَّرين|صحف\s*المطهرين)\s*-\s*https:\/\/t\.me\/Jali4s/gi, '');
    cleaned = cleaned.replace(/مكتبة\s*جليس\s*-\s*https:\/\/t\.me\/Jali4s/gi, '');
    cleaned = cleaned.replace(/<div[^>]*border-top[^>]*dashed[^>]*>\s*<\/div>/gi, '');
    return cleaned;
}

function getChapterTitleForContentBlock(contentDiv, block, fallbackTitle = '') {
    if (!contentDiv || !block) return fallbackTitle;
    const headings = Array.from(contentDiv.querySelectorAll('.book-heading, h1, h2, h3, h4'))
        .filter(heading => /^\s*باب(?:\s|$|[:：])/.test(heading.textContent || ''));
    let nearestHeading = null;
    for (const heading of headings) {
        if (heading === block || (heading.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING)) {
            nearestHeading = heading;
        } else {
            break;
        }
    }
    return nearestHeading?.textContent.trim() || fallbackTitle;
}

function renderCurrentPage() {
    resetJumpPicker('inline');
    document.getElementById('inlineJumpInput').value = '';
    const contentDiv = document.getElementById('pageContent');
    const rangeSlider = document.getElementById('pageRangeSlider');
    const currentLbl = document.getElementById('currentPaginationLabel');
    const totalLbl = document.getElementById('totalPaginationLabel');
    const chapterSub = document.getElementById('readerCurrentChapterSubtitle');

    if (!contentDiv) return;
    if (currentBookPages.length === 0) {
        contentDiv.innerHTML = '<div style="text-align:center; color:var(--text-muted);">لا توجد صفحات متاحة.</div>';
        return;
    }

    const pageData = currentBookPages[currentPageIndex - 1];
    let rawHtml = cleanPageWatermarkHtml(pageData ? (pageData.content || "صفحة فارغة") : "صفحة فارغة");

    const watermarkHtml = `
        <div style="margin-top: 40px; padding-top: 15px; border-top: 1px dashed rgba(150, 150, 150, 0.3); text-align: center; font-size: 13px; font-weight: 500; font-family: 'Cairo', sans-serif; direction: rtl; clear: both; user-select: none; opacity: 0.9;">
            <span style="color: var(--text-muted);">مكتبة الإمام السجاد: </span>
            <a href="https://t.me/Jali4s" target="_blank" rel="noopener" style="color: var(--gold-main); font-weight: 700;">صُحُف المطهَّرين - https://t.me/Jali4s</a>
        </div>
    `;
    rawHtml += watermarkHtml;

    const activeHighlight = currentActiveSearchHighlight || currentDeepLinkQuote;
    if (activeHighlight) {
        contentDiv.innerHTML = highlightArabicText(rawHtml, activeHighlight);
    } else {
        contentDiv.innerHTML = rawHtml;
    }
    renderStoredHighlights(contentDiv, pageData);
    currentDeepLinkQuote = "";

    window.scrollTo(0, 0);

    let displayPage = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    const pagenEl = contentDiv.querySelector('.pagen');
    if (pagenEl) {
        const match = pagenEl.innerText.match(/\d+/);
        if (match) displayPage = match[0];
    }

    const chapterTitle = getCurrentChapterForPage(displayPage);
    const cleanChapterTitle = String(chapterTitle || '').replace(/^(?:\s*باب\s*[:：]?\s*)+/, '').trim();
    if (chapterSub) chapterSub.textContent = cleanChapterTitle ? `باب: ${cleanChapterTitle}` : "";
    syncReaderUrl(currentPageIndex, true);

    contentDiv.querySelectorAll('.fnote, .footnote, .hawamish, .margin, .note').forEach(el => {
        el.style.setProperty('font-size', '11px', 'important');
        el.style.setProperty('line-height', '1.55', 'important');
    });

    if (rangeSlider) {
        rangeSlider.min = 1;
        rangeSlider.max = currentBookPages.length;
        rangeSlider.value = currentPageIndex;
    }

    if (currentLbl) currentLbl.innerText = displayPage;
    if (totalLbl) totalLbl.innerText = currentBookTotalPages;

    if (currentBookId) {
        try {
            localStorage.setItem(`last_page_${currentBookId}`, currentPageIndex);
        } catch (e) {}
    }

    const pct = Math.min(100, Math.max(0, Math.round((currentPageIndex / Math.max(currentBookPages.length, 1)) * 100)));
    const progressFill = document.getElementById('readerProgressFill');
    if (progressFill) progressFill.style.width = `${pct}%`;

    rememberRecentBook(currentBookId, currentBookTitle, currentBookPages.length);
    updateBookmarkIconState();
}

function handleScreenTap(e) {
    if (window.getSelection && window.getSelection().toString().length > 0) return;
    if (e.target.closest('a, button, input, .glass-modal, .selection-toolbar, .comparison-drawer')) return;

    const screenWidth = window.innerWidth;
    const tapX = e.clientX;

    if (tapX < screenWidth * 0.32) nextPage();
    else if (tapX > screenWidth * 0.68) prevPage();
}

let jumpRequest = 0;

function resetJumpPicker(source) {
    jumpRequest++;
    const picker = document.getElementById(source + 'Occurrence');
    picker.hidden = true;
    picker.replaceChildren();
}

async function executeInlineJump(source = 'inline') {
    const request = ++jumpRequest;
    const input = document.getElementById(source + 'JumpInput');
    const picker = document.getElementById(source + 'Occurrence');
    const value = toWesternDigits(input.value.trim());
    const fromToc = source === 'toc';
    const origin = currentBookId;
    const id = fromToc ? document.getElementById('tocVolume').value : origin;
    const book = allBooksManifest[id];
    if (!book || (!value && id === origin)) return input.focus();
    if (value && (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) {
        return showToast('أدخل رقم الصفحة المطبوع.');
    }
    const stillActive = () => request === jumpRequest && origin === currentBookId
        && document.getElementById('readerView').classList.contains('active')
        && (!fromToc || document.getElementById('tocModal').style.display === 'flex');
    let target = null;
    let occurrence = 1;
    if (value) {
        let pages;
        try {
            pages = id === origin ? currentBookPages : sortedBookPages((await fetchBookData(id)).pages);
        } catch {
            return showToast('تعذّر فتح الجزء المحدد. تحقق من الاتصال.');
        }
        if (!stillActive()) return;
        const numbers = pages.map(printedPageNumber).filter(Number.isFinite);
        if (!numbers.length) return showToast('هذا الجزء لا يحتوي على صفحات مرقّمة.');
        const wanted = Number(value);
        target = numbers.reduce((a, b) => Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a);
        if (target !== wanted) {
            showToast(`صفحة ${wanted} غير موجودة. ننتقل إلى أقرب صفحة (${target}).`);
            await new Promise(resolve => setTimeout(resolve, 850));
            if (!stillActive()) return;
        }
        const matches = pages.filter(page => printedPageNumber(page) === target);
        if (matches.length > 1 && picker.hidden) {
            input.value = String(target);
            picker.replaceChildren(new Option(`ص ${target} مكرّرة — اختر الموضع`, ''));
            matches.forEach((page, i) => {
                const snippet = String(page.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 44);
                picker.add(new Option(`${i + 1} من ${matches.length} · ${snippet}`, i + 1));
            });
            picker.hidden = false;
            picker.focus();
            return;
        }
        if (!picker.hidden && !picker.value) return picker.focus();
        occurrence = Number(picker.value) || 1;
    }
    input.value = '';
    resetJumpPicker(source);
    if (fromToc) closeTocModal();
    if (id !== origin) {
        await loadAndOpenBook(id, book.title, book.toc, book.total_pages, target, '', null, occurrence);
    } else {
        currentPageIndex = getPageIndexByPrintedNumber(target, occurrence) + 1;
        renderCurrentPage();
    }
}

function nextPage() {
    if (currentPageIndex < currentBookPages.length) {
        currentPageIndex++;
        renderCurrentPage();
    }
}

function prevPage() {
    if (currentPageIndex > 1) {
        currentPageIndex--;
        renderCurrentPage();
    }
}

function slidePageChanged(val) {
    let idx = parseInt(val, 10);
    if (!isNaN(idx) && idx >= 1 && idx <= currentBookPages.length) {
        currentPageIndex = idx;
        renderCurrentPage();
    }
}

function closeReader() {
    currentActiveSearchHighlight = "";
    document.title = document.querySelector('#homeView .main-title').textContent;
    if (isZenModeActive) toggleZenMode(false);
    if (history.state && history.state.view === 'readerView') {
        history.back();
    } else {
        showView('homeView', false);
    }
}

function toggleZenMode(forceState) {
    isZenModeActive = typeof forceState === 'boolean' ? forceState : !isZenModeActive;
    document.body.classList.toggle('zen-reading-mode', isZenModeActive);
    const exitBtn = document.getElementById('zenExitFloatingBtn');
    if (exitBtn) exitBtn.style.display = isZenModeActive ? 'inline-flex' : 'none';
    if (isZenModeActive) showToast('تم تفعيل وضع التركيز الغامر', 'fa-expand');
}

function activateFocusMode() {
    closeSettings();
    toggleZenMode(true);
}

// ==================== درج المقارنة المرجعية للباحث ====================
function restorePinnedComparisonFromStorage() {
    try {
        const raw = localStorage.getItem(PINNED_COMPARE_KEY);
        if (raw) pinnedComparisonData = JSON.parse(raw);
    } catch (e) {}
}

function togglePinCurrentPageForComparison() {
    const drawer = document.getElementById('comparisonDrawer');
    if (!drawer) return;

    if (drawer.style.display !== 'none' && pinnedComparisonData) {
        closeComparisonDrawer();
        return;
    }

    if (!pinnedComparisonData) {
        updatePinWithCurrentPage();
    } else {
        renderComparisonDrawer();
    }
}

function updatePinWithCurrentPage() {
    if (!currentBookId || !currentBookPages.length) return;
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNum = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    pinnedComparisonData = {
        bookId: currentBookId,
        bookTitle: currentBookTitle,
        pageIndex: currentPageIndex,
        pageNum: pageNum,
        content: cleanPageWatermarkHtml(pageData?.content || '')
    };
    try {
        localStorage.setItem(PINNED_COMPARE_KEY, JSON.stringify(pinnedComparisonData));
    } catch (e) {}
    renderComparisonDrawer();
    showToast('تم تثبيت الصفحة في لوحة المقارنة المرجعية', 'fa-columns');
}

function renderComparisonDrawer() {
    const drawer = document.getElementById('comparisonDrawer');
    const titleEl = document.getElementById('pinnedComparisonTitle');
    const bodyEl = document.getElementById('pinnedComparisonBody');
    if (!drawer || !pinnedComparisonData) return;

    titleEl.textContent = `${pinnedComparisonData.bookTitle} — صـ ${pinnedComparisonData.pageNum}`;
    bodyEl.innerHTML = pinnedComparisonData.content || 'صفحة فارغة';
    drawer.style.display = 'flex';
    document.body.classList.add('comparison-open');
}

function closeComparisonDrawer() {
    const drawer = document.getElementById('comparisonDrawer');
    if (drawer) drawer.style.display = 'none';
    document.body.classList.remove('comparison-open');
}

function jumpToPinnedPage() {
    if (!pinnedComparisonData) return;
    const b = allBooksManifest[pinnedComparisonData.bookId];
    if (!b) return;
    loadAndOpenBook(pinnedComparisonData.bookId, pinnedComparisonData.bookTitle, b.toc, b.total_pages, pinnedComparisonData.pageNum, '', pinnedComparisonData.pageIndex);
}

// ==================== مولّد التوثيق الأكاديمي (Citation Generator) ====================
function openCitationModal(fromSelection = false) {
    if (!currentBookId) return;
    const modal = document.getElementById('citationModal');
    const container = document.getElementById('citationStylesContainer');
    if (!modal || !container) return;

    const book = allBooksManifest[currentBookId] || {};
    const groupTitle = getGroupName(book, currentBookId);
    const volNum = getVolumeNumber(book);
    const hasVol = volNum !== 999 && !isNaN(volNum) && (allBookGroupsMap[groupTitle]?.length > 1);
    const authorValue = book.author || book.writer || book.authors || "";
    const author = (Array.isArray(authorValue) ? authorValue.filter(Boolean).join('، ') : String(authorValue)).trim();
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNum = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    const selectedNode = fromSelection && window.getSelection()?.rangeCount
        ? window.getSelection().getRangeAt(0).commonAncestorContainer
        : null;
    const selectedBlock = selectedNode?.nodeType === Node.ELEMENT_NODE ? selectedNode : selectedNode?.parentElement;
    const chapter = getChapterTitleForContentBlock(
        document.getElementById('pageContent'),
        selectedBlock?.closest('p, blockquote, li, .hadith, .hadith-text, .paragraph') || selectedBlock,
        getCurrentChapterForPage(pageNum)
    );

    let rawQuote = "";
    if (fromSelection) {
        rawQuote = (window.getSelection()?.toString().trim() || savedSelectionText || "").trim();
    }
    if (!rawQuote && pageData) {
        const tmp = document.createElement('div');
        tmp.innerHTML = cleanPageWatermarkHtml(pageData.content || '');
        rawQuote = (tmp.textContent || '').trim().slice(0, 260) + '...';
    }

    const volPart = hasVol ? `، ج ${volNum}` : '';
    const chapPart = chapter ? `، ${chapter}` : '';

    const styles = [
        {
            name: "التوثيق التراثي / الحوزوي التفصيلي",
            text: `«${rawQuote}» — المصدر: ${groupTitle}${volPart}، ص ${pageNum}${chapPart}.`
        },
        {
            name: "حاشية الرسائل والبحوث الأكاديمية",
            text: `${author ? author + "، " : ""}${groupTitle}${volPart}${chapPart}، ص ${pageNum} (نسخة خزانة علوم العترة الرقمية).`
        },
        {
            name: "نمط التوثيق العالمي (APA Style)",
            text: `${author ? `${author}. ` : ""}${book.title || groupTitle}${hasVol ? ` (مج. ${volNum})` : ''}، ص. ${pageNum}. خزانة علوم العترة - صُحُف المطهَّرين.`
        },
        {
            name: "توثيق مختصر مع الرابط المباشر للموضع",
            text: `«${rawQuote}»\n[${groupTitle}${volPart} : ص ${pageNum}]\n${buildDeepLink(currentPageIndex)}`
        }
    ];

    container.innerHTML = styles.map(s => `
        <div class="citation-card">
            <div class="citation-card-head">
                <span><i class="fas fa-feather-pointed"></i> ${escapeHtml(s.name)}</span>
                <button class="tactile-btn v2-primary-btn" onclick="copyCitationStyleText('${encodeURIComponent(s.text)}')">
                    <i class="fas fa-copy"></i> نسخ التوثيق
                </button>
            </div>
            <div class="citation-text-box">${escapeHtml(s.text)}</div>
        </div>
    `).join('');

    hideSelectionToolbar();
    modal.style.display = 'flex';
}

function closeCitationModal() {
    const modal = document.getElementById('citationModal');
    if (modal) modal.style.display = 'none';
}

function copyCitationStyleText(encodedText) {
    const text = decodeURIComponent(encodedText);
    navigator.clipboard?.writeText(text).then(() => {
        showToast('تم نسخ التوثيق العلمي بنجاح', 'fa-graduation-cap');
        closeCitationModal();
    });
}

// ==================== شريط الأدوات والوسوم والاقتباسات ====================
document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    const toolbar = document.getElementById('selectionToolbar');
    if (!toolbar) return;

    const pageContent = document.getElementById('pageContent');
    const selectedNode = selection?.rangeCount ? selection.getRangeAt(0).commonAncestorContainer : null;
    const selectionIsInPage = selectedNode && pageContent?.contains(selectedNode);
    if (selection && selection.toString().trim().length > 0 && selectionIsInPage &&
        document.getElementById('readerView')?.classList.contains('active')) {
        try {
            savedSelectionRange = selection.getRangeAt(0).cloneRange();
            savedSelectionText = selection.toString().trim();
            const textMap = getPageTextMap(pageContent);
            savedSelectionOccurrence = getSelectionHighlightOccurrence(savedSelectionRange, textMap, savedSelectionText);
            toolbar.style.display = 'flex';
        } catch (e) {}
    } else {
        setTimeout(() => {
            const currentSelection = window.getSelection();
            const currentNode = currentSelection?.rangeCount ? currentSelection.getRangeAt(0).commonAncestorContainer : null;
            if (!currentSelection?.toString().trim() || !pageContent?.contains(currentNode)) {
                toolbar.style.display = 'none';
            }
        }, 280);
    }
});

function getPageTextMap(root) {
    const characters = [];
    const blockTags = new Set(['ADDRESS', 'ARTICLE', 'BLOCKQUOTE', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'P', 'PRE', 'SECTION']);
    const appendBreak = () => {
        if (characters.length && !/\s/.test(characters[characters.length - 1].value)) {
            characters.push({ value: '\n', node: null, offset: 0 });
        }
    };
    const visit = (node, isRoot = false) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const value = node.nodeValue || '';
            for (let offset = 0; offset < value.length; offset += 1) {
                characters.push({ value: value[offset], node, offset });
            }
            return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
        if (node.nodeType === Node.ELEMENT_NODE &&
            (node.matches('script, style, noscript, [hidden]') || node.getAttribute('aria-hidden') === 'true'
                || node.style?.display === 'none')) return;
        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'BR') {
            appendBreak();
            characters.push({ value: '\n', node: null, offset: 0 });
            return;
        }
        const isBlock = !isRoot && node.nodeType === Node.ELEMENT_NODE && blockTags.has(node.tagName);
        if (isBlock) appendBreak();
        node.childNodes.forEach(child => visit(child));
        if (isBlock) appendBreak();
    };
    visit(root, true);

    let text = '';
    const mappedCharacters = [];
    characters.forEach(character => {
        if (/\s/.test(character.value)) {
            if (text && !text.endsWith(' ')) {
                text += ' ';
                mappedCharacters.push(character);
            }
        } else {
            text += character.value;
            mappedCharacters.push(character);
        }
    });
    if (text.endsWith(' ')) {
        text = text.slice(0, -1);
        mappedCharacters.pop();
    }
    return { text, characters: mappedCharacters };
}

function normalizeHighlightText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
}

function findHighlightOccurrences(text, selectedText) {
    const query = normalizeHighlightText(selectedText);
    if (!query) return [];
    const matches = [];
    let index = text.indexOf(query);
    while (index >= 0) {
        matches.push(index);
        index = text.indexOf(query, index + 1);
    }
    return matches;
}

function compareDomPoints(nodeA, offsetA, nodeB, offsetB) {
    const pointA = document.createRange();
    const pointB = document.createRange();
    pointA.setStart(nodeA, offsetA);
    pointA.collapse(true);
    pointB.setStart(nodeB, offsetB);
    pointB.collapse(true);
    return pointA.compareBoundaryPoints(Range.START_TO_START, pointB);
}

function getSelectionHighlightOccurrence(selectionRange, textMap, selectedText) {
    const matches = findHighlightOccurrences(textMap.text, selectedText);
    if (!matches.length) return 0;
    const selectedLength = normalizeHighlightText(selectedText).length;
    const selectionStart = selectionRange.startContainer;
    const selectionEnd = selectionRange.endContainer;
    const containedMatch = matches.find(start => {
        const first = textMap.characters[start];
        const last = textMap.characters[start + selectedLength - 1];
        if (!first?.node || !last?.node) return false;
        return compareDomPoints(first.node, first.offset, selectionStart, selectionRange.startOffset) >= 0
            && compareDomPoints(last.node, last.offset + 1, selectionEnd, selectionRange.endOffset) <= 0;
    });
    if (containedMatch === undefined) return 0;
    return matches.indexOf(containedMatch);
}

function wrapRangeWithHighlight(range, className) {
    if (!range || range.collapsed) return false;
    const mark = document.createElement('mark');
    mark.className = className;
    try {
        mark.appendChild(range.extractContents());
        range.insertNode(mark);
        return true;
    } catch (error) {
        console.warn('Reader highlight could not be rendered:', error);
        return false;
    }
}

function wrapHighlightOccurrence(textMap, start, text, className) {
    const normalizedText = normalizeHighlightText(text);
    const end = start + normalizedText.length;
    const segments = [];
    let segment = null;
    for (let index = start; index < end; index += 1) {
        const character = textMap.characters[index];
        if (!character?.node || /\s/.test(character.value)) {
            segment = null;
            continue;
        }
        if (segment && segment.node === character.node && segment.end === character.offset) {
            segment.end += 1;
        } else {
            segment = { node: character.node, start: character.offset, end: character.offset + 1 };
            segments.push(segment);
        }
    }
    segments.sort((a, b) => compareDomPoints(b.node, b.start, a.node, a.start));
    let wrapped = false;
    segments.forEach(item => {
        const range = document.createRange();
        range.setStart(item.node, item.start);
        range.setEnd(item.node, item.end);
        wrapped = wrapRangeWithHighlight(range, className) || wrapped;
    });
    return wrapped;
}

function getHighlightPageKey(pageData) {
    // Keep legacy keys for the first occurrence. Later pages must not share ink.
    const key = String(pageData?.page_number ?? currentPageIndex);
    const first = getPageIndexByPrintedNumber(key);
    return first >= 0 && currentPageIndex > first + 1 ? key + ':' + (currentPageIndex - first) : key;
}

function getStoredHighlights(pageData) {
    if (!currentBookId) return [];
    try {
        const stored = JSON.parse(localStorage.getItem(`reader_highlights_${currentBookId}`) || '{}');
        const pageKey = getHighlightPageKey(pageData);
        const highlights = stored[pageKey];
        return Array.isArray(highlights) ? highlights : [];
    } catch (error) {
        console.warn('Reader highlights could not be loaded:', error);
        return [];
    }
}

function renderStoredHighlights(contentDiv, pageData) {
    getStoredHighlights(pageData).forEach(item => {
        const text = typeof item?.text === 'string' ? item.text.trim() : '';
        if (!text || !text.trim() || !['hl-yellow', 'hl-green', 'hl-pink'].includes(item.color)) return;
        const textMap = getPageTextMap(contentDiv);
        const matches = findHighlightOccurrences(textMap.text, text);
        const occurrence = Number.isInteger(item.occurrence) && item.occurrence >= 0 ? item.occurrence : 0;
        if (matches[occurrence] !== undefined) {
            wrapHighlightOccurrence(textMap, matches[occurrence], text, item.color);
        }
    });
}

function saveHighlight(item) {
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageKey = getHighlightPageKey(pageData);
    const storageKey = `reader_highlights_${currentBookId}`;
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
        const current = Array.isArray(stored[pageKey]) ? stored[pageKey] : [];
        stored[pageKey] = [...current.filter(existing =>
            !(existing.text === item.text && existing.occurrence === item.occurrence)
        ), item];
        localStorage.setItem(storageKey, JSON.stringify(stored));
        return true;
    } catch (error) {
        console.error('Reader highlight could not be saved:', error);
        showToast('تعذر حفظ التظليل على هذا الجهاز', 'fa-triangle-exclamation');
        return false;
    }
}

const selectionToolbar = document.getElementById('selectionToolbar');
if (selectionToolbar) {
    const preserveSelection = event => {
        if (event.target.closest('.color-dot, .toolbar-action-btn')) event.preventDefault();
    };
    selectionToolbar.addEventListener('pointerdown', preserveSelection);
    selectionToolbar.addEventListener('mousedown', preserveSelection);
}

function openSelectedExcerptInStudio() {
    const selectionText = (window.getSelection()?.toString().trim() || savedSelectionText).trim();
    if (!selectionText || !currentBookId) {
        showToast('حدد نصاً من صفحة القراءة أولاً', 'fa-highlighter');
        return;
    }
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNumber = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    const selectedNode = window.getSelection()?.rangeCount ? window.getSelection().getRangeAt(0).commonAncestorContainer : null;
    const selectedBlock = selectedNode?.nodeType === Node.ELEMENT_NODE ? selectedNode : selectedNode?.parentElement;
    const chapterTitle = String(getChapterTitleForContentBlock(
        document.getElementById('pageContent'),
        selectedBlock?.closest('p, blockquote, li, .hadith, .hadith-text, .paragraph') || selectedBlock,
        getCurrentChapterForPage(pageNumber)
    ) || '').replace(/^(?:\s*باب\s*[:：]?\s*)+/, '').trim();
    try {
        localStorage.setItem('jal5is_studio_payload', JSON.stringify({
            text: selectionText,
            bookTitle: currentBookTitle,
            chapterTitle,
            pageNumber,
            returnUrl: window.location.href
        }));
    } catch (error) {
        showToast('تعذر حفظ النص المحدد لفتح الاستوديو', 'fa-triangle-exclamation');
        return;
    }
    window.location.href = './studio.html';
}

function applyHighlight(className) {
    const text = savedSelectionText.trim();
    if (!['hl-yellow', 'hl-green', 'hl-pink'].includes(className)) return;
    if (!text) {
        showToast('حدد نصاً غير فارغ للتظليل', 'fa-highlighter');
        return;
    }
    const item = { text, occurrence: savedSelectionOccurrence, color: className };
    if (!saveHighlight(item)) return;
    renderCurrentPage();
    hideSelectionToolbar();
    showToast("تم تظليل النص بنجاح", "fa-highlighter");
}

function removeHighlight() {
    if (!savedSelectionText.trim() || !currentBookId) return;
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageKey = getHighlightPageKey(pageData);
    const storageKey = `reader_highlights_${currentBookId}`;
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || '{}');
        let removed = false;
        if (Array.isArray(stored[pageKey])) {
            stored[pageKey] = stored[pageKey].filter(item => {
                const matches = item && typeof item.text === 'string'
                    && item.text.trim() === savedSelectionText.trim()
                    && (!Number.isInteger(item.occurrence) || item.occurrence === savedSelectionOccurrence);
                if (matches) {
                    removed = true;
                    return false;
                }
                return true;
            });
        }
        localStorage.setItem(storageKey, JSON.stringify(stored));
        renderCurrentPage();
        if (!removed) showToast('لا يوجد تظليل محفوظ على النص المحدد', 'fa-eraser');
        else showToast('تمت إزالة التظليل', 'fa-eraser');
    } catch (error) {
        console.error('Reader highlight could not be removed:', error);
        showToast('تعذرت إزالة التظليل المحفوظ', 'fa-triangle-exclamation');
    }
    hideSelectionToolbar();
}

function searchSelectedTextInLibrary() {
    const text = (window.getSelection()?.toString().trim() || savedSelectionText).trim();
    if (!text) return;
    hideSelectionToolbar();
    const input = document.getElementById('searchInput');
    if (input) input.value = text.slice(0, 120);
    setSearchTargetMode('fulltext');
    openSearch();
    handleSearchInput(input?.value || '');
}

function getStoredTags() {
    return readJsonStorage('custom_tags_list', [...defaultTags]);
}

function saveStoredTags(tags) {
    localStorage.setItem('custom_tags_list', JSON.stringify(tags));
}

function getStoredTaggedSnippets() {
    return readJsonStorage('custom_tagged_snippets', []);
}

function saveStoredTaggedSnippets(items) {
    localStorage.setItem('custom_tagged_snippets', JSON.stringify(items));
}

function openAddTagModal() {
    const text = window.getSelection()?.toString().trim() || savedSelectionText;
    if (!text) {
        showToast("يرجى تحديد نص لتصنيفه أولاً", "fa-triangle-exclamation");
        return;
    }
    savedSelectionText = text;
    if (window.getSelection) window.getSelection().removeAllRanges();

    renderAvailableTagsSelection();
    const modal = document.getElementById('addTagModal');
    if (modal) modal.style.display = 'flex';
    document.getElementById('selectionToolbar').style.display = 'none';
}

function closeAddTagModal() {
    const modal = document.getElementById('addTagModal');
    if (modal) modal.style.display = 'none';
}

function renderAvailableTagsSelection() {
    const container = document.getElementById('availableTagsList');
    if (!container) return;

    const tags = getStoredTags();
    container.innerHTML = '';

    tags.forEach(t => {
        const btn = document.createElement('div');
        btn.className = 'tag-badge-select tactile-btn';
        btn.style.backgroundColor = t.color;
        btn.innerHTML = `<i class="fas fa-tag"></i> ${escapeHtml(t.name)}`;
        attachTactilePhysics(btn);
        btn.onclick = () => assignTagToSelection(t.name, t.color);
        container.appendChild(btn);
    });
}

function createNewCustomTag() {
    const nameInput = document.getElementById('newTagNameInput');
    const colorInput = document.getElementById('newTagColorInput');
    const name = nameInput.value.trim();
    const color = colorInput.value;

    if (!name) {
        showToast("يرجى كتابة اسم للوسم أولاً", "fa-triangle-exclamation");
        return;
    }

    const tags = getStoredTags();
    if (!tags.some(t => t.name === name)) {
        tags.push({ name, color });
        saveStoredTags(tags);
    }

    nameInput.value = '';
    assignTagToSelection(name, color);
}

function assignTagToSelection(tagName, tagColor) {
    if (!savedSelectionText) return;

    let pageData = currentBookPages[currentPageIndex - 1];
    let pageNum = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;

    const taggedItems = getStoredTaggedSnippets();
    taggedItems.unshift({
        id: 'tag_' + Date.now(),
        tagName: tagName,
        tagColor: tagColor,
        text: savedSelectionText,
        bookId: currentBookId,
        bookTitle: currentBookTitle,
        pageNum: pageNum,
        pageIndex: currentPageIndex,
        date: new Date().toLocaleDateString('ar-IQ')
    });

    saveStoredTaggedSnippets(taggedItems);
    closeAddTagModal();
    showToast(`تم تصنيف النص تحت وسم [${tagName}]`, "fa-tag");
}

function renderTagsView(filterTag = 'all') {
    currentTagFilter = filterTag;
    const pillsContainer = document.getElementById('tagsFilterPillsContainer');
    const listContainer = document.getElementById('taggedItemsListContainer');
    if (!pillsContainer || !listContainer) return;

    const tags = getStoredTags();
    const items = getStoredTaggedSnippets();

    pillsContainer.innerHTML = `
        <button class="filter-pill ${currentTagFilter === 'all' ? 'active' : ''} tactile-btn" onclick="renderTagsView('all')">
            <i class="fas fa-layer-group"></i> كل الوسوم (${items.length})
        </button>
    `;

    tags.forEach(t => {
        const count = items.filter(i => i.tagName === t.name).length;
        const btn = document.createElement('button');
        btn.className = `filter-pill ${currentTagFilter === t.name ? 'active' : ''} tactile-btn`;
        btn.style.borderColor = t.color;
        btn.innerHTML = `<span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${t.color}; margin-left:4px;"></span> ${escapeHtml(t.name)} (${count})`;
        btn.onclick = () => renderTagsView(t.name);
        pillsContainer.appendChild(btn);
    });

    const filteredItems = (currentTagFilter === 'all')
        ? items
        : items.filter(i => i.tagName === currentTagFilter);

    listContainer.innerHTML = '';

    if (filteredItems.length === 0) {
        listContainer.innerHTML = `
            <div class="search-empty-state">
                <div class="empty-icon-box"><i class="fas fa-tags text-gold"></i></div>
                <h4>لا توجد نصوص موسومة في هذا التصنيف</h4>
                <p>حدد أي نص أثناء قراءة الكتب واضغط على «وسم» لإضافته هنا.</p>
            </div>
        `;
        return;
    }

    filteredItems.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'tagged-item-card';
        card.innerHTML = `
            <div class="tagged-card-header">
                <span class="tag-pill-badge" style="background-color: ${item.tagColor || '#D4AF37'};">
                    <i class="fas fa-tag"></i> ${escapeHtml(item.tagName)}
                </span>
                <span style="font-size: 10px; color: var(--text-muted);">${escapeHtml(item.date || '')}</span>
            </div>
            <p class="tagged-quote-text">«${escapeHtml(item.text)}»</p>
            <div class="tagged-card-footer">
                <div>
                    <i class="fas fa-book-bookmark text-gold"></i> ${escapeHtml(item.bookTitle)} (صـ ${escapeHtml(item.pageNum)})
                </div>
                <div class="tagged-actions">
                    <button class="tactile-btn mini-action-btn" title="انتقال للموضع في الكتاب" onclick="jumpToTaggedSnippet('${escapeJsAttr(item.bookId)}', '${escapeJsAttr(item.bookTitle)}', ${JSON.stringify(item.pageNum ?? null)}, ${JSON.stringify(item.pageIndex ?? null)})">
                        <i class="fas fa-arrow-up-right-from-square"></i>
                    </button>
                    <button class="tactile-btn mini-action-btn" title="مشاركة" onclick="shareTaggedSnippet('${escapeJsAttr(item.id)}')">
                        <i class="fas fa-share-nodes"></i>
                    </button>
                    <button class="tactile-btn mini-action-btn" title="حذف" style="color:#ff5252;" onclick="deleteTaggedSnippet('${escapeJsAttr(item.id)}')">
                        <i class="fas fa-trash-can"></i>
                    </button>
                </div>
            </div>
        `;
        attachTactilePhysics(card);
        listContainer.appendChild(card);
    });
}

async function jumpToTaggedSnippet(bookId, bookTitle, pageNumber, pageIndex) {
    const book = allBooksManifest[bookId] || {};
    if (book.pdf_url) {
        window.open(book.pdf_url, '_blank');
        return;
    }
    const printedPage = pageNumber !== null && pageNumber !== undefined && pageNumber !== ''
        ? toWesternDigits(String(pageNumber))
        : null;
    await loadAndOpenBook(bookId, bookTitle || book.title, book.toc, book.total_pages, printedPage, '', pageIndex);
}

function shareTaggedSnippet(itemId) {
    const items = getStoredTaggedSnippets();
    const target = items.find(i => i.id === itemId);
    if (!target) return;

    const shareContent = `✦ [${target.tagName}] من علوم آل محمد:\n\n«${target.text}»\n\n📖 المصدر: ${target.bookTitle} (صـ ${target.pageNum})\n✦ خزانة علوم العترة: https://t.me/Jali4s`;

    if (navigator.share) {
        navigator.share({ title: target.bookTitle, text: shareContent }).catch(() => {});
    } else {
        navigator.clipboard.writeText(shareContent);
        showToast("تم نسخ النص الموسوم مع المصدر", "fa-clipboard-check");
    }
}

function deleteTaggedSnippet(itemId) {
    showConfirm("هل أنت متأكد من رغبتك في إزالة هذا الشاهد من الوسوم؟", () => {
        let items = getStoredTaggedSnippets();
        items = items.filter(i => i.id !== itemId);
        saveStoredTaggedSnippets(items);
        renderTagsView(currentTagFilter);
        showToast("تمت إزالة الشاهد من الوسوم", "fa-trash-can");
    });
}

function exportTaggedSnippetsAsReport() {
    const items = getStoredTaggedSnippets();
    if (!items.length) {
        showToast("لا توجد شواهد موسومة لتصديرها", "fa-triangle-exclamation");
        return;
    }
    let txt = "=== تقرير الشواهد الموسومة — خزانة علوم العترة (صُحُف المطهَّرين) ===\n\n";
    items.forEach((item, idx) => {
        txt += `${idx + 1}. [${item.tagName}] (${item.date || ''})\n«${item.text}»\nالمصدر: ${item.bookTitle} — ص ${item.pageNum}\n----------------------------------------\n`;
    });
    downloadPlainTextFile(txt, 'tagged-research-snippets.txt');
    showToast("تم تصدير الشواهد الموسومة كملف نصي", "fa-file-export");
}

function downloadPlainTextFile(content, filename) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ==================== الإشارات المرجعية وفهرس الكتاب ====================
function getStoredBookmarks() {
    return readJsonStorage(`bookmarks_${currentBookId}`, []);
}

function toggleBookmark() {
    if (!currentBookId) return;

    let bookmarks = getStoredBookmarks();
    let curPageData = currentBookPages[currentPageIndex - 1];
    let curPageNum = curPageData ? (curPageData.page_number || currentPageIndex) : currentPageIndex;

    const existingIndex = bookmarks.findIndex(b => b.pageIndex === currentPageIndex);

    if (existingIndex !== -1) {
        bookmarks.splice(existingIndex, 1);
        showToast("تمت إزالة الإشارة المرجعية", "fa-bookmark");
    } else {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = curPageData ? curPageData.content : '';
        const preview = (tempDiv.textContent || '').trim().substring(0, 55) + '...';

        bookmarks.push({
            pageIndex: currentPageIndex,
            pageNum: curPageNum,
            preview: preview,
            date: new Date().toLocaleDateString('ar-IQ')
        });
        showToast(`تم حفظ الإشارة المرجعية (صـ ${curPageNum})`, "fa-bookmark");
    }

    try {
        localStorage.setItem(`bookmarks_${currentBookId}`, JSON.stringify(bookmarks));
    } catch (e) {}
    updateBookmarkIconState();
    renderBookmarksList();
}

function updateBookmarkIconState() {
    const btn = document.getElementById('bookmarkBtn');
    if (!btn || !currentBookId) return;
    let bookmarks = getStoredBookmarks();
    const isBookmarked = bookmarks.some(b => b.pageIndex === currentPageIndex);
    btn.innerHTML = isBookmarked ? '<i class="fas fa-bookmark" style="color:var(--gold-main);"></i>' : '<i class="far fa-bookmark"></i>';
}

function renderBookmarksList() {
    const container = document.getElementById('bookmarksListContainer');
    if (!container || !currentBookId) return;

    const bookmarks = getStoredBookmarks();
    container.innerHTML = '';

    if (bookmarks.length === 0) {
        container.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding: 25px; font-size:12px;">لا توجد إشارات مرجعية محفوظة في هذا الكتاب.</div>';
        return;
    }

    bookmarks.forEach((b, bIdx) => {
        const div = document.createElement('div');
        div.className = 'toc-item tactile-btn';
        div.innerHTML = `
            <div style="flex:1; overflow:hidden;">
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span class="toc-item-page">صفحة ${escapeHtml(b.pageNum)}</span>
                    <span style="font-size:10px; color:var(--text-muted);">${escapeHtml(b.date || '')}</span>
                </div>
                <p style="font-size:11px; color:var(--text-muted); margin:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(b.preview)}</p>
            </div>
            <button style="background:none; border:none; color:#ff5252; margin-right:8px; cursor:pointer;" onclick="deleteBookmark(${bIdx}, event)"><i class="fas fa-trash-can"></i></button>
        `;
        attachTactilePhysics(div);
        div.onclick = () => {
            currentPageIndex = b.pageIndex;
            renderCurrentPage();
            closeTocModal();
        };
        container.appendChild(div);
    });
}

function deleteBookmark(idx, event) {
    event.stopPropagation();
    let bookmarks = getStoredBookmarks();
    bookmarks.splice(idx, 1);
    try {
        localStorage.setItem(`bookmarks_${currentBookId}`, JSON.stringify(bookmarks));
    } catch (e) {}
    updateBookmarkIconState();
    renderBookmarksList();
    showToast("تم حذف الإشارة المرجعية", "fa-trash-can");
}

function switchModalTab(tab) {
    const tocTab = document.getElementById('tabTocBtn');
    const bmarksTab = document.getElementById('tabBookmarksBtn');
    const tocList = document.getElementById('tocListContainer');
    const bmarksList = document.getElementById('bookmarksListContainer');
    const filterWrap = document.getElementById('tocFilterBoxWrap');

    if (tab === 'toc') {
        tocTab?.classList.add('active');
        bmarksTab?.classList.remove('active');
        if (tocList) tocList.style.display = 'flex';
        if (bmarksList) bmarksList.style.display = 'none';
        if (filterWrap) filterWrap.style.display = 'flex';
    } else {
        bmarksTab?.classList.add('active');
        tocTab?.classList.remove('active');
        if (tocList) tocList.style.display = 'none';
        if (bmarksList) bmarksList.style.display = 'flex';
        if (filterWrap) filterWrap.style.display = 'none';
    }
}

function renderTocList(filterQuery = '') {
    const tocContainer = document.getElementById('tocListContainer');
    if (!tocContainer) return;
    tocContainer.innerHTML = '';

    if (currentBookToc.length === 0) {
        tocContainer.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding: 20px;">لا يوجد فهرس تفصيلي مسجل لهذا الكتاب.</div>';
        return;
    }

    const normFilter = normalizeArabicText(filterQuery);
    const filteredToc = normFilter
        ? currentBookToc.filter(item => normalizeArabicText(item.title || '').includes(normFilter))
        : currentBookToc;

    if (filteredToc.length === 0) {
        tocContainer.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding: 20px;">لا توجد أبواب مطابقة للتصفية.</div>';
        return;
    }

    filteredToc.forEach(item => {
        const div = document.createElement('div');
        div.className = 'toc-item tactile-btn';
        div.innerHTML = `
            <span class="toc-item-title">${escapeHtml(item.title)}</span>
            <span class="toc-item-page">ص ${escapeHtml(item.page_number)}</span>
        `;
        attachTactilePhysics(div);
        div.onclick = () => {
            const targetIdx = getPageIndexByPrintedNumber(item.page_number);
            currentPageIndex = targetIdx !== -1 ? (targetIdx + 1) : 1;
            currentActiveSearchHighlight = "";
            renderCurrentPage();
            closeTocModal();
        };
        tocContainer.appendChild(div);
    });
}

function filterReaderTocList(val) {
    renderTocList(val);
}

function openTocModal() {
    const book = allBooksManifest[currentBookId];
    if (!book) return;
    const volumes = (allBookGroupsMap[book._groupName] || [book]).filter(item => !item.pdf_url);
    const select = document.getElementById('tocVolume');
    select.replaceChildren(...volumes.map(item => new Option(item.title, item.id)));
    select.value = currentBookId;
    select.hidden = volumes.length < 2;
    document.getElementById('tocJumpInput').value = '';
    resetJumpPicker('toc');
    const m = document.getElementById('tocModal');
    if (m) m.style.display = 'flex';
}
function closeTocModal() {
    const m = document.getElementById('tocModal');
    if (m) m.style.display = 'none';
}

// ==================== استوديو المظهر والألوان (8 ثيمات متناسقة + تخصيص) ====================
const APPEARANCE_KEY = 'library_appearance_v3';
const APPEARANCE_PRESETS = {
    royal:     { accent: '#D4AF37', bg: '#030705', text: '#F8F9FA', brightness: 100 },
    emerald:   { accent: '#2E8B57', bg: '#05110C', text: '#F3F7F2', brightness: 100 },
    navy:      { accent: '#5B86E5', bg: '#060D1A', text: '#F2F5F8', brightness: 100 },
    burgundy:  { accent: '#C49A6C', bg: '#16070B', text: '#F8F1EC', brightness: 100 },
    turquoise: { accent: '#26C6DA', bg: '#041216', text: '#ECFAFC', brightness: 100 },
    amethyst:  { accent: '#AB47BC', bg: '#100716', text: '#F7EEF9', brightness: 100 },
    slate:     { accent: '#AAB7C4', bg: '#0B0F14', text: '#EEF2F6', brightness: 100 },
    paper:     { accent: '#8C6239', bg: '#F4ECD8', text: '#2B2118', brightness: 100 }
};

function setReadingTheme(themeName) {
    const appBody = document.getElementById('appBody');
    if (!appBody) return;
    appBody.classList.remove('theme-royal', 'theme-sepia', 'theme-dark', 'theme-light');
    appBody.classList.add(themeName);
    try {
        localStorage.setItem('reading_theme', themeName);
    } catch (e) {}
}

function openSettings() {
    const m = document.getElementById('settingsModal');
    if (m) m.style.display = 'flex';
}
function closeSettings() {
    const m = document.getElementById('settingsModal');
    if (m) m.style.display = 'none';
}
function openAppearanceSettings() {
    const m = document.getElementById('appearanceModal');
    if (m) {
        m.style.display = 'flex';
        syncAppearanceControls();
    }
}
function closeAppearanceSettings() {
    const m = document.getElementById('appearanceModal');
    if (m) m.style.display = 'none';
}

function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(h)) return { r: 212, g: 175, b: 55 };
    return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16)
    };
}

function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function mixHex(a, b, t = 0.5) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex(x.r + (y.r - x.r) * t, x.g + (y.g - x.g) * t, x.b + (y.b - x.b) * t);
}

function luminance(hex) {
    const c = hexToRgb(hex);
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

function contrastRatio(a, b) {
    const l1 = luminance(a), l2 = luminance(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function setCssVar(name, value) {
    document.documentElement.style.setProperty(name, value);
}

function applyAppearance(data, save = true) {
    const d = { ...APPEARANCE_PRESETS.royal, ...(data || {}) };
    const dark = luminance(d.bg) < 0.45;
    const surface = mixHex(d.bg, dark ? '#FFFFFF' : '#000000', dark ? 0.075 : 0.045);
    const surface2 = mixHex(d.bg, dark ? '#FFFFFF' : '#000000', dark ? 0.125 : 0.075);
    const border = mixHex(d.bg, d.accent, 0.46);
    const muted = mixHex(d.text, d.bg, 0.45);

    setCssVar('--bg-dark', d.bg);
    setCssVar('--gold-main', d.accent);
    setCssVar('--gold-bright', mixHex(d.accent, d.text, 0.28));
    setCssVar('--gold-dim', `rgba(${hexToRgb(d.accent).r}, ${hexToRgb(d.accent).g}, ${hexToRgb(d.accent).b}, 0.15)`);
    setCssVar('--gold-border', border);
    setCssVar('--surface-glass', surface);
    setCssVar('--surface-glass-strong', surface2);
    setCssVar('--surface-border', `rgba(${hexToRgb(d.text).r},${hexToRgb(d.text).g},${hexToRgb(d.text).b},0.09)`);
    setCssVar('--text-white', d.text);
    setCssVar('--text-muted', muted);
    setCssVar('--text-gold', mixHex(d.accent, d.text, 0.22));
    const brVal = Math.max(75, Math.min(125, Number(d.brightness) || 100));
    setCssVar('--appearance-brightness', brVal / 100);
    const brOverlay = document.getElementById('brightnessOverlay');
    if (brOverlay) {
        if (brVal < 100) {
            brOverlay.style.background = `rgba(0, 0, 0, ${((100 - brVal) / 100 * 0.72).toFixed(3)})`;
        } else if (brVal > 100) {
            brOverlay.style.background = `rgba(255, 255, 255, ${((brVal - 100) / 100 * 0.22).toFixed(3)})`;
        } else {
            brOverlay.style.background = 'transparent';
        }
    }

    const badge = document.getElementById('appearanceContrastBadge');
    if (badge) {
        const ratio = contrastRatio(d.text, d.bg);
        badge.textContent = ratio >= 4.5 ? 'متناسق ومريح' : ratio >= 3 ? 'جيد' : 'يحتاج موازنة';
        badge.classList.toggle('is-warning', ratio < 4.5);
    }

    document.querySelectorAll('.palette-preset').forEach(b => b.classList.toggle('active', b.dataset.preset === d.preset));
    if (save) {
        try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(d)); } catch (e) {}
    }
}

function applyPalettePreset(name) {
    const p = APPEARANCE_PRESETS[name] || APPEARANCE_PRESETS.royal;
    const a = document.getElementById('uiAccentColor');
    const bg = document.getElementById('uiBackgroundColor');
    const t = document.getElementById('uiTextColor');
    const br = document.getElementById('uiBrightness');
    if (a) a.value = p.accent;
    if (bg) bg.value = p.bg;
    if (t) t.value = p.text;
    if (br) br.value = p.brightness;
    applyAppearance({ ...p, preset: name });
}

function applyCustomAppearance() {
    const a = document.getElementById('uiAccentColor');
    const bg = document.getElementById('uiBackgroundColor');
    const t = document.getElementById('uiTextColor');
    const br = document.getElementById('uiBrightness');
    const out = document.getElementById('uiBrightnessValue');
    const d = {
        accent: a?.value || '#D4AF37',
        bg: bg?.value || '#030705',
        text: t?.value || '#F8F9FA',
        brightness: Number(br?.value || 100),
        preset: 'custom'
    };
    if (out) out.textContent = d.brightness + '%';
    applyAppearance(d);
}

function autoBalanceAppearance() {
    const bg = document.getElementById('uiBackgroundColor')?.value || '#030705';
    let text = document.getElementById('uiTextColor')?.value || '#F8F9FA';
    const accent = document.getElementById('uiAccentColor')?.value || '#D4AF37';
    if (contrastRatio(text, bg) < 4.5) text = luminance(bg) < 0.45 ? '#F8F9FA' : '#141414';
    if (contrastRatio(accent, bg) < 3) document.getElementById('uiAccentColor').value = mixHex(accent, text, 0.42);
    document.getElementById('uiTextColor').value = text;
    applyCustomAppearance();
    showToast('تمت موازنة التباين والألوان تلقائياً', 'fa-wand-magic-sparkles');
}

function syncAppearanceControls() {
    let d = APPEARANCE_PRESETS.royal;
    try { d = { ...d, ...JSON.parse(localStorage.getItem(APPEARANCE_KEY) || '{}') }; } catch (e) {}
    const a = document.getElementById('uiAccentColor');
    const bg = document.getElementById('uiBackgroundColor');
    const t = document.getElementById('uiTextColor');
    const br = document.getElementById('uiBrightness');
    const out = document.getElementById('uiBrightnessValue');
    if (a) a.value = d.accent;
    if (bg) bg.value = d.bg;
    if (t) t.value = d.text;
    if (br) br.value = d.brightness || 100;
    if (out) out.textContent = (d.brightness || 100) + '%';
    applyAppearance(d, false);
}

function resetCustomAppearance() {
    applyPalettePreset('royal');
}

(function initAppearance() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(APPEARANCE_KEY) || 'null'); } catch (e) {}
    if (saved) applyAppearance(saved, false);

    let savedTheme;
    try { savedTheme = localStorage.getItem('reading_theme'); } catch { return; }
    if (savedTheme && ['theme-royal', 'theme-sepia', 'theme-dark', 'theme-light'].includes(savedTheme)) {
        setReadingTheme(savedTheme);
    }
})();

function adjustFontSize(delta) {
    let content = document.getElementById('pageContent');
    if (content) {
        let currentSize = parseInt(window.getComputedStyle(content).fontSize, 10) || 18;
        let newSize = Math.min(Math.max(currentSize + delta, 12), 38);
        content.style.fontSize = newSize + 'px';
        const display = document.getElementById('fontSizeDisplay');
        if (display) display.innerText = newSize;
        try { localStorage.setItem('reader_font_size', String(newSize)); } catch (e) {}
    }
}

function adjustLineHeight(delta) {
    let content = document.getElementById('pageContent');
    if (content) {
        let currentLh = parseFloat(content.style.lineHeight) || 2.1;
        let newLh = Math.min(Math.max(Number((currentLh + delta).toFixed(2)), 1.4), 3.0);
        content.style.lineHeight = String(newLh);
        const display = document.getElementById('lineHeightDisplay');
        if (display) display.innerText = newLh;
        try { localStorage.setItem('reader_line_height', String(newLh)); } catch (e) {}
    }
}

function changeFontFamily(font) {
    const content = document.getElementById('pageContent');
    if (!content) return;
    if (font === 'Amiri') content.style.fontFamily = "'Amiri', serif";
    else if (font === 'Naskh') content.style.fontFamily = "'Noto Naskh Arabic', 'Amiri', serif";
    else content.style.fontFamily = "'Cairo', sans-serif";
    try { localStorage.setItem('reader_font_family', font); } catch (e) {}
}

(function restoreReaderTypography() {
    const applySaved = () => {
        const content = document.getElementById('pageContent');
        if (!content) return;
        try {
            const fs = parseInt(localStorage.getItem('reader_font_size') || '', 10);
            if (fs >= 12 && fs <= 38) {
                content.style.fontSize = fs + 'px';
                const d = document.getElementById('fontSizeDisplay');
                if (d) d.innerText = fs;
            }
            const lh = parseFloat(localStorage.getItem('reader_line_height') || '');
            if (lh >= 1.4 && lh <= 3.0) {
                content.style.lineHeight = String(lh);
                const d = document.getElementById('lineHeightDisplay');
                if (d) d.innerText = lh;
            }
            const ff = localStorage.getItem('reader_font_family');
            if (ff) changeFontFamily(ff);
        } catch (e) {}
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applySaved, { once: true });
    else applySaved();
})();

// دعم السحب الأفقي لتقليب الصفحات بسلاسة على الجوال (مع حماية تحديد النص)
(function initReaderTouchSwipe() {
    let sx = 0, sy = 0, st = 0;
    const area = () => document.getElementById('readerTapArea');
    const bind = () => {
        const el = area();
        if (!el || el.dataset.swipeReady === '1') return;
        el.dataset.swipeReady = '1';
        el.addEventListener('touchstart', (e) => {
            if (e.touches.length !== 1) return;
            sx = e.touches[0].clientX;
            sy = e.touches[0].clientY;
            st = Date.now();
        }, { passive: true });
        el.addEventListener('touchend', (e) => {
            if (!st || !e.changedTouches.length) return;
            if (window.getSelection && window.getSelection().toString().trim().length > 0) return;
            const dx = e.changedTouches[0].clientX - sx;
            const dy = e.changedTouches[0].clientY - sy;
            const dt = Date.now() - st;
            st = 0;
            if (dt < 550 && Math.abs(dx) > 75 && Math.abs(dx) > Math.abs(dy) * 1.8) {
                if (dx > 0) nextPage();
                else prevPage();
            }
        }, { passive: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
    else bind();
})();

// ==================== البحث الداخلي في الكتاب المفتوح ====================
function openInBookSearch() {
    const modal = document.getElementById('inBookSearchModal');
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => {
            const input = document.getElementById('inBookSearchInput');
            if (input) input.focus();
        }, 150);
    }
}

function closeInBookSearch() {
    const modal = document.getElementById('inBookSearchModal');
    if (modal) modal.style.display = 'none';
}

function executeInBookSearch(val) {
    const query = val.trim();
    const container = document.getElementById('inBookSearchResults');
    const countBar = document.getElementById('inBookSearchCountBar');
    if (!container) return;

    if (!query) {
        if (countBar) countBar.style.display = 'none';
        container.innerHTML = '<p style="text-align:center; color:var(--text-muted); padding:20px;">اكتب كلمة أو جملة للبحث داخل صفحات هذا الكتاب...</p>';
        return;
    }

    container.innerHTML = '';
    let found = 0;
    const matcher = createSearchMatcher(query);

    currentBookPages.forEach((page, idx) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = page.content || '';
        const rawText = tempDiv.textContent || '';

        if (matcher(rawText)) {
            found++;
            const snippet = generateSearchSnippet(rawText, query);
            const chap = getCurrentChapterForPage(page.page_number || (idx + 1));
            const item = document.createElement('div');
            item.className = 'toc-item tactile-btn';
            item.innerHTML = `
                <div style="flex:1; min-width:0;">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--gold-main); font-size:12px; font-weight:bold;">صفحة ${escapeHtml(page.page_number)}</span>
                        ${chap ? `<span style="font-size:10px; color:var(--text-muted); max-width:65%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(chap)}</span>` : ''}
                    </div>
                    <p style="font-size:12.5px; color:var(--text-white); margin:4px 0 0; line-height:1.65; font-family:'Amiri',serif;">${snippet}</p>
                </div>
            `;
            attachTactilePhysics(item);
            item.onclick = () => {
                currentActiveSearchHighlight = query;
                currentPageIndex = idx + 1;
                renderCurrentPage();
                closeInBookSearch();
            };
            container.appendChild(item);
        }
    });

    if (countBar) {
        countBar.style.display = 'block';
        countBar.textContent = `تم العثور على (${found}) موضع في هذا الكتاب`;
    }

    if (found === 0) {
        container.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:20px;">لا توجد نتائج مطابقة لـ «${escapeHtml(query)}» في هذا الكتاب.</p>`;
    }
}

function generateSearchSnippet(fullText, rawQuery) {
    if (!fullText || !rawQuery) return escapeHtml(fullText || "");
    let regex = createArabicSearchRegex(rawQuery);
    if (!regex) return escapeHtml(fullText.substring(0, 120) + '...');

    let match = regex.exec(fullText);
    let snippet = "";

    if (match) {
        let matchIdx = match.index;
        let start = Math.max(0, matchIdx - 45);
        let end = Math.min(fullText.length, matchIdx + match[0].length + 75);
        snippet = fullText.substring(start, end);
        if (start > 0) snippet = '...' + snippet;
        if (end < fullText.length) snippet = snippet + '...';
    } else {
        snippet = fullText.substring(0, 120) + '...';
    }

    return highlightArabicText(escapeHtml(snippet), rawQuery);
}

// ==================== تصدير الكتاب كـ PDF ====================
async function downloadBookAsPDF() {
    const book = getBookById(currentBookId);
    if (!book) {
        showToast("لا يوجد كتاب مفتوح", "fa-triangle-exclamation");
        return;
    }

    const fileName = sanitizeFileName(book.title || currentBookTitle || 'book') + '.pdf';

    if (book.pdf_url) {
        showToast("جاري تجهيز ملف PDF...", "fa-file-pdf");
        try {
            const response = await fetch(book.pdf_url, { mode: 'cors', cache: 'no-store' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const blob = await response.blob();
            if (!blob.size) throw new Error("empty PDF");

            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = fileName;
            a.rel = 'noopener';
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
            showToast("تم تنزيل الكتاب بصيغة PDF", "fa-circle-check");
            return;
        } catch (error) {
            window.open(book.pdf_url, '_blank', 'noopener,noreferrer');
            showToast("تم فتح ملف PDF الأصلي", "fa-file-pdf");
            return;
        }
    }

    if (!currentBookPages || currentBookPages.length === 0) {
        showToast("لا توجد صفحات متاحة للتصدير", "fa-triangle-exclamation");
        return;
    }

    showToast("جاري تجهيز الكتاب للحفظ كـ PDF...", "fa-file-pdf");

    const printIframe = document.createElement('iframe');
    printIframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0;opacity:0;';
    document.body.appendChild(printIframe);

    const doc = printIframe.contentWindow.document;
    const safeTitle = escapeHtml(currentBookTitle || 'كتاب');

    let fullContent = `
        <!doctype html>
        <html dir="rtl" lang="ar">
        <head>
            <meta charset="utf-8">
            <title>${safeTitle}</title>
            <style>
                @page { size:A4; margin:16mm 14mm; }
                @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
                body { font-family:'Amiri',serif; line-height:1.9; color:#111; background:#fff; }
                .cover { text-align:center; min-height:240mm; display:flex; flex-direction:column; justify-content:center; page-break-after:always; }
                .cover h1 { font-size:30px; margin:0 0 16px; }
                .cover p { font-family:Arial,sans-serif; font-size:12px; color:#666; }
                .page { page-break-after:always; }
                .page-num { text-align:center; font:12px Arial,sans-serif; color:#777; margin-top:14px; }
                .watermark { text-align:center; margin-top:22px; padding-top:8px; border-top:1px solid #ddd; font:10px Arial,sans-serif; color:#777; }
                img { max-width:100%; }
            </style>
        </head>
        <body>
            <section class="cover">
                <h1>${safeTitle}</h1>
                <p>تم التصدير من خزانة علوم العترة — صُحُف المطهَّرين</p>
            </section>`;

    currentBookPages.forEach((page, index) => {
        const content = page?.content || '';
        const pageNumber = escapeHtml(String(page?.page_number ?? index + 1));
        fullContent += `
            <section class="page">
                <div>${content}</div>
                <div class="page-num">صـ ${pageNumber}</div>
                <div class="watermark">صُحُف المطهَّرين | Jali4s</div>
            </section>`;
    });

    fullContent += '</body></html>';

    doc.open();
    doc.write(fullContent);
    doc.close();

    setTimeout(() => {
        printIframe.contentWindow.focus();
        printIframe.contentWindow.print();
        setTimeout(() => printIframe.remove(), 2000);
    }, 700);
}

function sanitizeFileName(name) {
    return String(name || 'book').replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim().slice(0, 140) || 'book';
}

// ==================== الحقيبة البحثية والمكتبة الشخصية V2 ====================
function readJsonStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        const value = raw ? JSON.parse(raw) : fallback;
        return Array.isArray(fallback) && !Array.isArray(value) ? fallback : value ?? fallback;
    } catch (_) { return fallback; }
}

function writeJsonStorage(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
}

function getFavoriteBookIds() { return readJsonStorage(FAVORITE_BOOKS_KEY, []); }
function isFavoriteBook(id) { return getFavoriteBookIds().includes(id); }

function toggleFavoriteBook(id, event) {
    if (event) event.stopPropagation();
    const list = getFavoriteBookIds();
    const idx = list.indexOf(id);
    if (idx >= 0) {
        list.splice(idx, 1);
        showToast('أزيل الكتاب من المفضلة', 'fa-star');
    } else {
        list.unshift(id);
        showToast('أضيف الكتاب إلى المفضلة', 'fa-star');
    }
    writeJsonStorage(FAVORITE_BOOKS_KEY, list.slice(0, 150));
    if (Object.keys(allBooksManifest).length) {
        processAndRenderBooks(allBooksManifest);
    }
    renderPersonalLibrary();
}

function rememberRecentBook(id, title, totalPages) {
    if (!id || !title) return;
    const history = readJsonStorage(READING_HISTORY_KEY, []).filter(x => x.id !== id);
    const page = Number(readJsonStorage(`last_page_${id}`, 0)) || 1;
    const item = { id, title, totalPages: totalPages || 1, page, updatedAt: Date.now() };
    history.unshift(item);
    writeJsonStorage(READING_HISTORY_KEY, history.slice(0, 20));
    renderContinueReading();
    window.dispatchEvent(new CustomEvent('jal5is:book-opened', { detail: { id, title } }));
}

function getBookProgressPercent(id) {
    const page = Number(readJsonStorage(`last_page_${id}`, 0)) || 0;
    if (!page) return 0;
    const total = Number(readJsonStorage(READING_HISTORY_KEY, []).find(x => x.id === id)?.totalPages) || Number(allBooksManifest[id]?.total_pages) || 1;
    return Math.min(100, Math.max(0, Math.round((page / total) * 100)));
}

function getBookById(id) {
    return allBooksManifest[id] || null;
}

function renderContinueReading() {
    const section = document.getElementById('continueReadingSection');
    const card = document.getElementById('continueReadingCard');
    if (!section || !card) return;
    const history = readJsonStorage(READING_HISTORY_KEY, []).filter(x => getBookById(x.id));
    if (!history.length) {
        section.style.display = 'none';
        return;
    }
    const item = history[0];
    const book = getBookById(item.id);
    const group = getGroupName(book, item.id);
    const total = item.totalPages || Number(book.total_pages) || 1;
    const page = Number(readJsonStorage(`last_page_${item.id}`, 0)) || item.page || 1;
    const pct = Math.min(100, Math.max(0, Math.round((page / total) * 100)));
    section.style.display = 'block';
    card.innerHTML = `
        <div class="continue-reading-main">
            <i class="fas fa-book-open continue-reading-icon" aria-hidden="true"></i>
            <div class="continue-reading-copy">
                <h4>${escapeHtml(book.title || group)}</h4>
                <p>${page} / ${total} · ${pct}%</p>
            </div>
            <button class="continue-reading-action tactile-btn" onclick="resumeRecentBook('${escapeJsAttr(item.id)}', event)">متابعة <i class="fas fa-arrow-left"></i></button>
            <div class="continue-reading-progress" aria-hidden="true"><span style="width:${pct}%"></span></div>
        </div>`;
    attachTactilePhysics(card.querySelector('.continue-reading-action'));
}

function resumeRecentBook(id, event) {
    if (event) event.stopPropagation();
    const book = getBookById(id);
    if (!book) return;
    loadAndOpenBook(id, book.title || getGroupName(book, id), book.toc, book.total_pages);
}

function getRecentSearches() { return readJsonStorage(RECENT_SEARCH_KEY, []); }
function rememberSearchQuery(query) {
    const q = query.trim();
    if (!q) return;
    const next = [q, ...getRecentSearches().filter(x => x !== q)].slice(0, 10);
    writeJsonStorage(RECENT_SEARCH_KEY, next);
}

function renderSmartSearchPanel(query = '') {
    const panel = document.getElementById('searchSmartPanel');
    if (!panel) return;
    const q = query.trim();
    if (!q) {
        const recent = getRecentSearches();
        if (!recent.length) { panel.style.display = 'none'; panel.innerHTML = ''; return; }
        panel.innerHTML = `<div class="smart-panel-head"><span>عمليات بحثك الأخيرة</span><button class="tactile-btn" onclick="clearRecentSearches()">مسح السجل</button></div><div class="smart-chip-row">${recent.map(x => `<button class="smart-search-chip tactile-btn" onclick="useSmartSearch(this.dataset.q)" data-q="${escapeHtml(x)}"><i class="fas fa-clock"></i>${escapeHtml(x)}</button>`).join('')}</div>`;
        panel.style.display = 'block';
        return;
    }
    const matcher = createSearchMatcher(q);
    const suggestions = [];
    getScopedSearchIndex().forEach(item => {
        if (suggestions.length >= 8) return;
        if (matcher(item.title) || matcher(item.group)) suggestions.push({ label: item.title || item.group, icon: 'fa-book' });
        if (suggestions.length >= 8) return;
        for (const t of item.toc || []) {
            if (matcher(t.title || '')) {
                suggestions.push({ label: t.title, icon: 'fa-bookmark' });
                if (suggestions.length >= 8) break;
            }
        }
    });
    panel.innerHTML = suggestions.length ? `<div class="smart-panel-head"><span>اقتراحات فورية من الفهارس</span></div><div class="smart-chip-row">${suggestions.map(x => `<button class="smart-search-chip tactile-btn" onclick="useSmartSearch(this.dataset.q)" data-q="${escapeHtml(x.label)}"><i class="fas ${x.icon}"></i>${escapeHtml(x.label)}</button>`).join('')}</div>` : '';
    panel.style.display = suggestions.length ? 'block' : 'none';
}

function useSmartSearch(query) {
    const input = document.getElementById('searchInput');
    if (!input) return;
    input.value = query;
    rememberSearchQuery(query);
    handleSearchInput(query);
    setTimeout(() => { document.getElementById('searchSmartPanel')?.style.setProperty('display', 'none'); }, 50);
}

function clearRecentSearches() {
    writeJsonStorage(RECENT_SEARCH_KEY, []);
    renderSmartSearchPanel('');
}

function getSavedQuotes() { return readJsonStorage(SAVED_QUOTES_KEY, []); }
function saveSelectedQuote() {
    const text = (window.getSelection()?.toString().trim() || savedSelectionText).trim();
    if (!text) { showToast('حدد نصاً أولاً لحفظه في الشواهد', 'fa-text-height'); return; }
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNum = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    const quotes = getSavedQuotes();
    const key = `${currentBookId}|${getHighlightPageKey(pageData)}|${text}`;
    if (quotes.some(q => q.key === key)) { showToast('الشاهد محفوظ مسبقاً في حقيبتك', 'fa-bookmark'); return; }
    quotes.unshift({
        id: 'q_' + Date.now(),
        key,
        text,
        bookId: currentBookId,
        bookTitle: currentBookTitle,
        pageNum,
        pageIndex: currentPageIndex,
        date: new Date().toLocaleDateString('ar-IQ')
    });
    writeJsonStorage(SAVED_QUOTES_KEY, quotes.slice(0, 400));
    hideSelectionToolbar();
    showToast('تم حفظ الشاهد في حقيبتك البحثية', 'fa-bookmark');
}

function getCurrentRealPageNumber(pageIndex = currentPageIndex) {
    const page = currentBookPages?.[Math.max(0, Number(pageIndex) - 1)];
    const n = page ? printedPageNumber(page) : NaN;
    return Number.isFinite(n) ? n : Number(pageIndex) || 1;
}

function syncReaderUrl(pageIndex = currentPageIndex, replace = true) {
    if (!currentBookId) return;
    const url = buildDeepLink(pageIndex);

    try {
        const state = {
            ...(window.history.state || {}),
            view: 'readerView',
            book: currentBookId,
            page: getCurrentRealPageNumber(pageIndex), pageIndex
        };
        if (replace) window.history.replaceState(state, '', url);
        else window.history.pushState(state, '', url);
    } catch (e) {}
    return url;
}

function buildDeepLink(pageIndex = currentPageIndex, quote = '') {
    const url = new URL(window.location.href);
    const pageNumber = getCurrentRealPageNumber(pageIndex);
    let first = pageIndex;
    while (first > 1 && getCurrentRealPageNumber(first - 1) === pageNumber) first--;
    const repeated = first < pageIndex || (pageIndex < currentBookPages.length && getCurrentRealPageNumber(pageIndex + 1) === pageNumber);
    url.searchParams.set('book', currentBookId);
    url.searchParams.set('page', String(pageNumber));
    if (repeated) url.searchParams.set('occ', String(pageIndex - first + 1));
    else url.searchParams.delete('occ');
    if (quote) url.searchParams.set('quote', quote.slice(0, 1200));
    else url.searchParams.delete('quote');
    return url.toString();
}

async function shareSelectedQuote() {
    const selectedText = (window.getSelection()?.toString().trim() || savedSelectionText).trim();
    if (!selectedText || !currentBookId) return;
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNum = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    const deepLink = buildDeepLink(currentPageIndex, selectedText);
    const quoteFormatted = `«${selectedText}»\n\n📖 ${currentBookTitle} — صـ ${pageNum}\n🔗 فتح الموضع مباشرة: ${deepLink}\n✦ صُحُف المطهَّرين | Jali4s`;

    try {
        if (navigator.share) {
            await navigator.share({ title: `شاهد من ${currentBookTitle}`, text: quoteFormatted, url: deepLink });
            showToast('تمت مشاركة الشاهد مع رابط الموضع', 'fa-share-nodes');
        } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(quoteFormatted);
            showToast('تم نسخ الشاهد مع رابط الصفحة', 'fa-link');
        }
    } catch (_) {}
    hideSelectionToolbar();
}

function hideSelectionToolbar() {
    const tb = document.getElementById('selectionToolbar');
    if (tb) tb.style.display = 'none';
    window.getSelection()?.removeAllRanges();
}

function getSavedNotes() { return readJsonStorage(SAVED_NOTES_KEY, []); }
function saveSelectedNote() {
    const text = (window.getSelection()?.toString().trim() || savedSelectionText).trim();
    if (!text) { showToast('حدد نصاً أولاً لإضافة تعليق بحثي', 'fa-note-sticky'); return; }
    savedSelectionText = text;
    const preview = document.getElementById('selectedTextPreview');
    if (preview) preview.textContent = `«${text.slice(0, 420)}${text.length > 420 ? '…' : ''}»`;
    const input = document.getElementById('noteEditorInput');
    if (input) input.value = '';
    document.getElementById('noteEditorModal').style.display = 'flex';
    hideSelectionToolbar();
    setTimeout(() => input?.focus(), 80);
}

function closeNoteEditor() {
    const m = document.getElementById('noteEditorModal');
    if (m) m.style.display = 'none';
}

function commitNote() {
    const note = (document.getElementById('noteEditorInput')?.value || '').trim();
    if (!note) { showToast('اكتب التعليق أولاً', 'fa-triangle-exclamation'); return; }
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNum = pageData ? (pageData.page_number || currentPageIndex) : currentPageIndex;
    const notes = getSavedNotes();
    notes.unshift({
        id: 'n_' + Date.now(),
        note,
        text: savedSelectionText,
        bookId: currentBookId,
        bookTitle: currentBookTitle,
        pageNum,
        pageIndex: currentPageIndex,
        date: new Date().toLocaleDateString('ar-IQ')
    });
    writeJsonStorage(SAVED_NOTES_KEY, notes.slice(0, 400));
    closeNoteEditor();
    showToast('تم حفظ التعليق البحثي', 'fa-note-sticky');
}

function deleteSavedQuote(id) {
    writeJsonStorage(SAVED_QUOTES_KEY, getSavedQuotes().filter(x => x.id !== id));
    renderPersonalLibrary();
    showToast('تم حذف الشاهد', 'fa-trash-can');
}

function deleteSavedNote(id) {
    writeJsonStorage(SAVED_NOTES_KEY, getSavedNotes().filter(x => x.id !== id));
    renderPersonalLibrary();
    showToast('تم حذف التعليق', 'fa-trash-can');
}

function copyCurrentCitation() {
    const pageData = currentBookPages[currentPageIndex - 1];
    if (!pageData) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = cleanPageWatermarkHtml(pageData.content || '');
    const text = (tmp.textContent || '').trim();
    if (!text) return;
    const pageNum = pageData.page_number || currentPageIndex;
    const citation = `${text}\n\n📖 المصدر: ${currentBookTitle} — صـ ${pageNum}\n✦ خزانة علوم العترة | صُحُف المطهَّرين`;
    navigator.clipboard?.writeText(citation)
        .then(() => showToast('تم نسخ نص الصفحة مع المصدر', 'fa-copy'))
        .catch(() => showToast('تعذر النسخ التلقائي', 'fa-triangle-exclamation'));
}

async function shareCurrentPage() {
    if (!currentBookId) return;
    const pageData = currentBookPages[currentPageIndex - 1];
    const pageNum = pageData?.page_number || currentPageIndex;
    const url = buildDeepLink(currentPageIndex);
    const data = { title: currentBookTitle, text: `${currentBookTitle} — صـ ${pageNum}\nفتح هذه الصفحة مباشرة:`, url };
    try {
        if (navigator.share) {
            await navigator.share(data);
        } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(`${currentBookTitle} — صـ ${pageNum}\n${url}`);
            showToast('تم نسخ رابط الموضع', 'fa-link');
        }
    } catch (_) {}
}

function renderPersonalLibraryDashboard() {
    const el = document.getElementById('personalLibraryDashboard');
    if (!el) return;
    const recent = readJsonStorage(READING_HISTORY_KEY, []).filter(x => getBookById(x.id)).length;
    const fav = getFavoriteBookIds().filter(id => getBookById(id)).length;
    const quotes = getSavedQuotes().length;
    const notes = getSavedNotes().length;
    el.innerHTML = `<div class="v2-stat"><b>${recent}</b><span>مطالعات</span></div><div class="v2-stat"><b>${fav}</b><span>مفضلة</span></div><div class="v2-stat"><b>${quotes}</b><span>شواهد</span></div><div class="v2-stat"><b>${notes}</b><span>تعليقات</span></div>`;
}

function openPersonalLibrary(initialTab = null) {
    const modal = document.getElementById('personalLibraryModal');
    if (!modal) return;
    if (initialTab) {
        currentPersonalLibraryTab = initialTab;
        document.querySelectorAll('.v2-library-tab').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === initialTab);
        });
    }
    modal.style.display = 'flex';
    renderPersonalLibraryDashboard();
    renderPersonalLibrary();
}

function closePersonalLibrary() {
    const m = document.getElementById('personalLibraryModal');
    if (m) m.style.display = 'none';
}

function openLibraryCommandCenter() {
    const m = document.getElementById('libraryCommandCenterModal');
    if (m) m.style.display = 'flex';
}

function closeLibraryCommandCenter() {
    const m = document.getElementById('libraryCommandCenterModal');
    if (m) m.style.display = 'none';
}

function switchPersonalLibraryTab(tab, btn) {
    currentPersonalLibraryTab = tab;
    document.querySelectorAll('.v2-library-tab').forEach(x => x.classList.remove('active'));
    if (btn) btn.classList.add('active');
    else document.querySelector(`.v2-library-tab[data-tab="${tab}"]`)?.classList.add('active');
    renderPersonalLibrary();
}

function renderPersonalLibrary() {
    const container = document.getElementById('personalLibraryList');
    if (!container) return;
    renderPersonalLibraryDashboard();
    let items = [];
    if (currentPersonalLibraryTab === 'favorites') items = getFavoriteBookIds().map(id => ({ ...getBookById(id), id })).filter(x => x.title);
    else if (currentPersonalLibraryTab === 'bookmarks') {
        Object.keys(localStorage).filter(k => k.startsWith('bookmarks_')).forEach(k => {
            const id = k.replace(/^bookmarks_/, '');
            const book = getBookById(id);
            if (!book) return;
            readJsonStorage(k, []).forEach(b => items.push({ ...b, id, book }));
        });
    } else if (currentPersonalLibraryTab === 'quotes') items = getSavedQuotes();
    else if (currentPersonalLibraryTab === 'notes') items = getSavedNotes();
    else if (currentPersonalLibraryTab === 'tags') items = getStoredTaggedSnippets();
    else items = readJsonStorage(READING_HISTORY_KEY, []).filter(x => getBookById(x.id));

    if (!items.length) {
        const titles = {
            recent: 'ابدأ القراءة لتظهر مطالعاتك هنا',
            favorites: 'لا توجد كتب مفضلة بعد',
            bookmarks: 'لا توجد علامات مرجعية محفوظة بعد',
            quotes: 'لم تحفظ شواهد نصية بعد',
            notes: 'لا توجد تعليقات بحثية بعد',
            tags: 'لا توجد نصوص موسومة بعد'
        };
        const icons = {
            recent: 'fa-book-open',
            favorites: 'fa-star',
            bookmarks: 'fa-bookmark',
            quotes: 'fa-quote-right',
            notes: 'fa-note-sticky',
            tags: 'fa-tags'
        };
        container.innerHTML = `<div class="v2-empty"><i class="fas ${icons[currentPersonalLibraryTab] || 'fa-book-open'}"></i><h4>${titles[currentPersonalLibraryTab] || titles.recent}</h4><p>جميع بياناتك البحثية تحفظ تلقائياً على جهازك ويمكنك تصديرها.</p></div>`;
        return;
    }

    container.innerHTML = '';
    items.slice(0, 60).forEach(item => {
        const row = document.createElement('div');
        row.className = 'v2-library-row';
        if (currentPersonalLibraryTab === 'quotes') {
            row.innerHTML = `<div class="v2-library-icon"><i class="fas fa-quote-right"></i></div><div class="v2-library-row-main"><b>${escapeHtml(item.bookTitle || 'كتاب')}</b><span>«${escapeHtml(item.text.slice(0, 150))}${item.text.length > 150 ? '…' : ''}» · صـ ${escapeHtml(item.pageNum)}</span></div><button class="mini-action-btn tactile-btn" title="حذف" onclick="deleteSavedQuote('${escapeJsAttr(item.id)}')"><i class="fas fa-trash-can"></i></button>`;
            row.onclick = (e) => { if (e.target.closest('button')) return; closePersonalLibrary(); jumpToTaggedSnippet(item.bookId, item.bookTitle, item.pageNum, item.pageIndex); };
        } else if (currentPersonalLibraryTab === 'notes') {
            row.innerHTML = `<div class="v2-library-icon"><i class="fas fa-note-sticky"></i></div><div class="v2-library-row-main"><b>${escapeHtml(item.bookTitle || 'كتاب')} · صـ ${escapeHtml(item.pageNum)}</b><span>${escapeHtml(item.note.slice(0, 150))}${item.note.length > 150 ? '…' : ''}</span></div><button class="mini-action-btn tactile-btn" title="حذف" onclick="deleteSavedNote('${escapeJsAttr(item.id)}')"><i class="fas fa-trash-can"></i></button>`;
            row.onclick = (e) => { if (e.target.closest('button')) return; closePersonalLibrary(); jumpToTaggedSnippet(item.bookId, item.bookTitle, item.pageNum, item.pageIndex); };
        } else if (currentPersonalLibraryTab === 'tags') {
            row.innerHTML = `<div class="v2-library-icon"><i class="fas fa-tag"></i></div><div class="v2-library-row-main"><b>[${escapeHtml(item.tagName || 'وسم')}] ${escapeHtml(item.bookTitle || 'كتاب')}</b><span>«${escapeHtml((item.text || '').slice(0, 120))}» · صـ ${escapeHtml(item.pageNum)}</span></div><i class="fas fa-chevron-left text-gold"></i>`;
            row.onclick = () => { closePersonalLibrary(); jumpToTaggedSnippet(item.bookId, item.bookTitle, item.pageNum, item.pageIndex); };
        } else {
            const id = item.id;
            const book = item.book || getBookById(id);
            const title = book?.title || getGroupName(book || {}, id);
            const group = getGroupName(book || {}, id);
            const page = currentPersonalLibraryTab === 'bookmarks' ? (item.pageNum || item.pageIndex || 1) : (Number(readJsonStorage(`last_page_${id}`, 0)) || item.page || 1);
            row.innerHTML = `<div class="v2-library-icon"><i class="fas ${currentPersonalLibraryTab === 'favorites' ? 'fa-star' : 'fa-book'}"></i></div><div class="v2-library-row-main"><b>${escapeHtml(group)}</b><span>${escapeHtml(title)} · صـ ${escapeHtml(page)}</span></div><i class="fas fa-chevron-left text-gold"></i>`;
            row.onclick = () => {
                closePersonalLibrary();
                if (currentPersonalLibraryTab === 'bookmarks') jumpToTaggedSnippet(id, title, item.pageNum, item.pageIndex);
                else if (book) loadAndOpenBook(id, title, book.toc, book.total_pages);
            };
        }
        container.appendChild(row);
    });
}

function exportPersonalLibrary() {
    const data = {
        version: 12,
        exportedAt: new Date().toISOString(),
        favorites: getFavoriteBookIds(),
        history: readJsonStorage(READING_HISTORY_KEY, []),
        quotes: getSavedQuotes(),
        notes: getSavedNotes(),
        tags: getStoredTaggedSnippets(),
        customTags: getStoredTags()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'jalis-research-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    showToast('تم تصدير النسخة الاحتياطية لحقيبتك البحثية', 'fa-download');
}

function triggerImportPersonalLibrary() {
    document.getElementById('importLibraryFileInput')?.click();
}

function handleImportPersonalLibraryFile(event) {
    const file = event.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            if (Array.isArray(parsed.favorites)) writeJsonStorage(FAVORITE_BOOKS_KEY, parsed.favorites);
            if (Array.isArray(parsed.history)) writeJsonStorage(READING_HISTORY_KEY, parsed.history);
            if (Array.isArray(parsed.quotes)) writeJsonStorage(SAVED_QUOTES_KEY, parsed.quotes);
            if (Array.isArray(parsed.notes)) writeJsonStorage(SAVED_NOTES_KEY, parsed.notes);
            if (Array.isArray(parsed.tags)) saveStoredTaggedSnippets(parsed.tags);
            if (Array.isArray(parsed.customTags)) saveStoredTags(parsed.customTags);
            renderPersonalLibrary();
            renderContinueReading();
            showToast('تم استيراد الحقيبة البحثية بنجاح', 'fa-circle-check');
        } catch (err) {
            showToast('ملف النسخة الاحتياطية غير صالح', 'fa-triangle-exclamation');
        }
    };
    reader.readAsText(file);
}

function exportResearchReportText() {
    const quotes = getSavedQuotes();
    const notes = getSavedNotes();
    const tags = getStoredTaggedSnippets();
    if (!quotes.length && !notes.length && !tags.length) {
        showToast('لا توجد شواهد أو تعليقات محفوظة للتصدير', 'fa-triangle-exclamation');
        return;
    }
    let out = "========================================================\n";
    out += "   المسودة البحثية المستخرجة — خزانة علوم العترة (صُحُف المطهَّرين)\n";
    out += "========================================================\n\n";

    if (quotes.length) {
        out += ` أولاً: الشواهد والاقتباسات المحفوظة (${quotes.length})\n--------------------------------------------------------\n`;
        quotes.forEach((q, i) => {
            out += `[${i + 1}] «${q.text}»\n    المصدر: ${q.bookTitle} — ص ${q.pageNum} (${q.date || ''})\n\n`;
        });
    }
    if (notes.length) {
        out += `\n ثانياً: التعليقات والحواشي التحقيقية (${notes.length})\n--------------------------------------------------------\n`;
        notes.forEach((n, i) => {
            out += `[${i + 1}] التعليق: ${n.note}\n    على النص: «${n.text}»\n    المصدر: ${n.bookTitle} — ص ${n.pageNum} (${n.date || ''})\n\n`;
        });
    }
    if (tags.length) {
        out += `\n ثالثاً: النصوص الموسومة (${tags.length})\n--------------------------------------------------------\n`;
        tags.forEach((t, i) => {
            out += `[${i + 1}] [${t.tagName}] «${t.text}»\n    المصدر: ${t.bookTitle} — ص ${t.pageNum}\n\n`;
        });
    }

    downloadPlainTextFile(out, 'jalis-research-draft.txt');
    showToast('تم تصدير المسودة البحثية كملف نصي', 'fa-file-lines');
}

// ============================================================================
// محرك البحث العلمي الفائق (Ultra Research Search Engine)
// يدعم: كل المكتبة، مجموعة كتب مخصصة، البحث داخل باب موضوعي، وتناظر الأبواب
// ============================================================================
function openSearch() {
    showView('searchView');
    setTimeout(() => {
        const input = document.getElementById('searchInput');
        if (input && document.getElementById('searchView').classList.contains('active')) input.focus();
    }, 150);
}

function openSearchWithMode(mode) {
    openSearch();
    setSearchTargetMode(mode);
}

function closeSearch() {
    if (activeTextSearch) stopGlobalSearch();
    if (history.state && history.state.view === 'searchView') {
        history.back();
    } else {
        showView('homeView', false);
    }
}

function setSearchTargetMode(mode) {
    currentSearchTarget = ['toc', 'fulltext', 'topics'].includes(mode) ? mode : 'toc';
    document.getElementById('searchTargetTocBtn')?.classList.toggle('active', currentSearchTarget === 'toc');
    document.getElementById('searchTargetTextBtn')?.classList.toggle('active', currentSearchTarget === 'fulltext');
    document.getElementById('searchTargetTopicsBtn')?.classList.toggle('active', currentSearchTarget === 'topics');
    refreshSearch();
}

function setSearchMatchType(type) {
    currentSearchMatchType = ['exact', 'all', 'any', 'smart'].includes(type) ? type : 'exact';
    document.getElementById('searchMatchTypeExact')?.classList.toggle('active', currentSearchMatchType === 'exact');
    document.getElementById('searchMatchTypeAll')?.classList.toggle('active', currentSearchMatchType === 'all');
    document.getElementById('searchMatchTypeAny')?.classList.toggle('active', currentSearchMatchType === 'any');
    document.getElementById('searchMatchTypeSmart')?.classList.toggle('active', currentSearchMatchType === 'smart');
    refreshSearch();
}

function clearChapterTopicFilter() {
    const input = document.getElementById('chapterTopicFilterInput');
    if (input) input.value = '';
    const btn = document.getElementById('clearChapterScopeBtn');
    if (btn) btn.style.display = 'none';
    refreshSearch();
}

function renderSearchFilterPills(groups) {
    const container = document.getElementById('searchFilterPills');
    if (!container) return;

    let html = `
        <button class="filter-pill ${currentSearchScope === 'all' ? 'active' : ''} tactile-btn" onclick="setSearchScope('all', this)">
            <i class="fas fa-globe"></i> كل المكتبة
        </button>
        <button class="filter-pill ${currentSearchScope === 'custom' ? 'active' : ''} tactile-btn" onclick="openCustomBooksScopeModal()">
            <i class="fas fa-list-check"></i> مجموعة مخصصة (${customSelectedGroups.size || 'اختر'})
        </button>
    `;

    Object.keys(groups).sort((a, b) => a.localeCompare(b, 'ar')).forEach(gName => {
        const active = currentSearchScope === 'group:' + gName ? 'active' : '';
        html += `<button class="filter-pill ${active} tactile-btn" onclick="setSearchScope('group:${escapeJsAttr(gName)}', this)"><i class="fas fa-book"></i> ${escapeHtml(gName)}</button>`;
    });

    container.innerHTML = html;
}

function setSearchScope(scopeKey, element) {
    currentSearchScope = scopeKey;
    currentSearchBookFilter = 'all';
    document.querySelectorAll('#searchFilterPills .filter-pill').forEach(el => el.classList.remove('active'));
    if (element) element.classList.add('active');
    updateCustomScopeBadge();
    refreshSearch();
}

// نافذة اختيار مجموعة كتب مخصصة للبحث فيها معاً
let shouldOpenSearchAfterScopeModal = false;
function openCustomBooksScopeModal(openSearchAfter = false) {
    shouldOpenSearchAfterScopeModal = openSearchAfter;
    const modal = document.getElementById('customBookScopeModal');
    if (!modal) return;
    renderCustomScopeBooksList(document.getElementById('scopeModalFilterInput')?.value || '');
    modal.style.display = 'flex';
}

function closeCustomBooksScopeModal() {
    const modal = document.getElementById('customBookScopeModal');
    if (modal) modal.style.display = 'none';
}

function renderCustomScopeBooksList(filterVal = '') {
    const container = document.getElementById('customScopeBooksContainer');
    const summaryEl = document.getElementById('selectedScopeSummaryText');
    if (!container) return;

    const norm = normalizeArabicText(filterVal);
    const groupNames = Object.keys(allBookGroupsMap).sort((a, b) => a.localeCompare(b, 'ar'));

    container.innerHTML = '';
    groupNames.forEach(gName => {
        const books = allBookGroupsMap[gName] || [];
        const mainBook = books[0] || {};
        const cat = getBookCategory(mainBook);
        if (norm && !normalizeArabicText(gName + ' ' + cat).includes(norm)) return;

        const isSelected = customSelectedGroups.has(gName);
        const row = document.createElement('div');
        row.className = `scope-book-row tactile-btn ${isSelected ? 'selected' : ''}`;
        row.innerHTML = `
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <i class="fas ${isSelected ? 'fa-square-check text-gold' : 'fa-square text-muted'}" style="font-size:15px;"></i>
                <div style="min-width:0;">
                    <div style="font-size:12.5px; font-weight:700; color:var(--text-white); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(gName)}</div>
                    <div style="font-size:10px; color:var(--text-muted);">${escapeHtml(cat)} · ${books.length} مجلد/جزء</div>
                </div>
            </div>
            <span class="search-page-badge">${isSelected ? 'محدد' : 'تحديد'}</span>
        `;
        row.onclick = () => {
            if (customSelectedGroups.has(gName)) customSelectedGroups.delete(gName);
            else customSelectedGroups.add(gName);
            renderCustomScopeBooksList(filterVal);
        };
        container.appendChild(row);
    });

    if (summaryEl) {
        summaryEl.textContent = customSelectedGroups.size > 0
            ? `تم تحديد (${customSelectedGroups.size}) كتاب/موسوعة للبحث المشترك`
            : 'لم يتم التحديد (سيتم البحث في كل المكتبة)';
    }
}

function selectAllScopeBooks() {
    Object.keys(allBookGroupsMap).forEach(g => customSelectedGroups.add(g));
    renderCustomScopeBooksList(document.getElementById('scopeModalFilterInput')?.value || '');
}

function clearAllScopeBooks() {
    customSelectedGroups.clear();
    renderCustomScopeBooksList(document.getElementById('scopeModalFilterInput')?.value || '');
}

function selectCategoryScopePreset(catName) {
    customSelectedGroups.clear();
    Object.keys(allBookGroupsMap).forEach(gName => {
        const mainBook = allBookGroupsMap[gName]?.[0];
        if (mainBook && getBookCategory(mainBook) === catName) {
            customSelectedGroups.add(gName);
        }
    });
    renderCustomScopeBooksList(document.getElementById('scopeModalFilterInput')?.value || '');
}

function updateCustomScopeBadge() {
    const badge = document.getElementById('customScopeCountBadge');
    if (!badge) return;
    if (currentSearchScope === 'custom' && customSelectedGroups.size > 0) {
        badge.textContent = `${customSelectedGroups.size} كتب`;
    } else if (currentSearchScope.startsWith('group:')) {
        badge.textContent = currentSearchScope.replace(/^group:/, '');
    } else {
        badge.textContent = 'الكل';
    }
}

function applyCustomBooksScope() {
    if (customSelectedGroups.size > 0) {
        currentSearchScope = 'custom';
    } else {
        currentSearchScope = 'all';
    }
    currentSearchBookFilter = 'all';
    updateCustomScopeBadge();
    renderSearchFilterPills(allBookGroupsMap);
    closeCustomBooksScopeModal();
    if (shouldOpenSearchAfterScopeModal || !document.getElementById('searchView')?.classList.contains('active')) {
        openSearch();
    }
    refreshSearch();
}

function searchTokens(value) {
    return normalizeArabicText(value).split(/\s+/).filter(Boolean);
}

function createSearchMatcher(query) {
    const normalized = normalizeArabicText(query);
    const tokens = searchTokens(query);
    const smartTokens = tokens.map(stripArabicAffixes).filter(Boolean);

    return text => {
        const hay = normalizeArabicText(text);
        if (!hay || !normalized) return false;
        if (currentSearchMatchType === 'exact') return hay.includes(normalized);
        if (currentSearchMatchType === 'all') return tokens.every(t => hay.includes(t));
        if (currentSearchMatchType === 'any') return tokens.some(t => hay.includes(t));
        if (currentSearchMatchType === 'smart') return smartTokens.every(st => hay.includes(st));
        return hay.includes(normalized);
    };
}

function handleSearchInput(val) {
    const chapInput = document.getElementById('chapterTopicFilterInput');
    const clearChapBtn = document.getElementById('clearChapterScopeBtn');
    if (clearChapBtn && chapInput) {
        clearChapBtn.style.display = chapInput.value.trim() ? 'block' : 'none';
    }

    renderSmartSearchPanel(val);
    const clearBtn = document.getElementById('searchClearBtn');
    if (clearBtn) clearBtn.style.display = val.trim() ? 'block' : 'none';

    cancelSearchRequest();
    if (currentSearchTarget === 'fulltext') {
        resetTextResults();
        return;
    }
    searchDebounceTimer = setTimeout(() => refreshSearch(true), 110);
}

function cancelSearchRequest() {
    clearTimeout(searchDebounceTimer);
    searchRequestId++;
    activeTextSearch?.abort();
    activeTextSearch = null;
    document.getElementById('runSearch').hidden = false;
    document.getElementById('stopSearch').hidden = true;
}

function resetTextResults(message = 'اضغط «بحث» لفحص نصوص الصفحات.') {
    lastSearchResultsCache = [];
    document.getElementById('searchStatusInfo').style.display = 'none';
    document.getElementById('searchBookDistributionBar').style.display = 'none';
    const hint = document.createElement('p');
    hint.className = 'search-empty-state';
    hint.textContent = message;
    document.getElementById('searchResultsContainer').replaceChildren(hint);
}

window.addEventListener('pagehide', () => {
    clearTimeout(searchDebounceTimer);
    if (activeTextSearch) stopGlobalSearch();
});

function stopGlobalSearch() {
    cancelSearchRequest();
    resetTextResults('توقف البحث. يمكنك تعديل العبارة أو بدء بحث جديد.');
}

function refreshSearch(remember = false) {
    cancelSearchRequest();
    if (currentSearchTarget === 'fulltext') return resetTextResults();
    if (remember) rememberSearchQuery(document.getElementById('searchInput').value);
    executeGlobalSearch(searchRequestId);
}

function submitGlobalSearch() {
    cancelSearchRequest();
    rememberSearchQuery(document.getElementById('searchInput').value);
    document.activeElement?.blur();
    executeGlobalSearch(searchRequestId, true);
}

function clearSearch() {
    const input = document.getElementById('searchInput');
    if (input) { input.value = ''; input.focus(); }
    handleSearchInput('');
}

function getScopedSearchIndex() {
    const items = searchIndex;
    if (currentSearchScope === 'all') return items;
    if (currentSearchScope === 'custom' && customSelectedGroups.size > 0) {
        return items.filter(x => customSelectedGroups.has(x.group));
    }
    if (currentSearchScope.startsWith('group:')) {
        const group = currentSearchScope.replace(/^group:/, '');
        return items.filter(x => x.group === group);
    }
    return items;
}

// حساب نطاقات صفحات الأبواب المطابقة لشرط الباب الموضوعي داخل الكتاب
function getMatchingChapterRanges(toc, chapterFilterQuery, totalPages = 99999) {
    if (!chapterFilterQuery || !Array.isArray(toc) || toc.length === 0) return null;
    const normChapQ = normalizeArabicText(chapterFilterQuery);
    const chapTokens = normChapQ.split(/\s+/).filter(Boolean).map(stripArabicAffixes);

    const ranges = [];
    for (let i = 0; i < toc.length; i++) {
        const titleNorm = normalizeArabicText(toc[i].title || '');
        const matches = chapTokens.every(t => titleNorm.includes(t));
        if (matches) {
            const startPage = Number(toc[i].page_number) || 1;
            const endPage = (i + 1 < toc.length) ? (Number(toc[i + 1].page_number) || totalPages) : totalPages;
            ranges.push({ start: startPage, end: Math.max(startPage, endPage), title: toc[i].title });
        }
    }
    return ranges;
}

async function executeGlobalSearch(requestId, submitted = false) {
    if (currentSearchTarget === 'fulltext' && !submitted) return;
    const input = document.getElementById('searchInput');
    const chapInput = document.getElementById('chapterTopicFilterInput');
    const query = input ? input.value.trim() : '';
    const chapterQuery = chapInput ? chapInput.value.trim() : '';

    const container = document.getElementById('searchResultsContainer');
    const statusInfo = document.getElementById('searchStatusInfo');
    const distBar = document.getElementById('searchBookDistributionBar');
    if (!container) return;
    if (requestId !== searchRequestId) return;

    // إذا لم يكتب كلمة بحث ولكنه كتب عنوان باب في خانة الباب الموضوعي، نبحث عن ذلك الباب
    const effectiveQuery = query || chapterQuery;

    if (!effectiveQuery) {
        lastSearchResultsCache = [];
        if (statusInfo) statusInfo.style.display = 'none';
        if (distBar) distBar.style.display = 'none';
        container.innerHTML = `
            <div class="search-empty-state search-start-state">
                <div class="empty-icon-box"><i class="fas fa-compass-drafting text-gold"></i></div>
                <h4>محرك التحقيق والبحث العلمي المتقدم</h4>
                <p>ابحث في كامل الخزانة، أو خصص مجموعة كتب، أو اشترط عنوان باب موضوعي للبحث داخل صفحاته عبر الكتب.</p>
            </div>`;
        return;
    }

    currentSearchBookFilter = 'all';
    lastSearchResultsCache = [];
    searchVisibleCount = 0;
    topicSearchClusters = [];
    topicVisibleClusterCount = 0;
    failedSearchBookIds = new Set();
    const matcher = query ? createSearchMatcher(query) : (() => true);
    const items = getScopedSearchIndex();

    container.innerHTML = '';

    // ==================== 1. نمط مستكشف تناظر الأبواب الموضوعية (Topic Clusters) ====================
    if (currentSearchTarget === 'topics') {
        const topicMatcher = createSearchMatcher(effectiveQuery);
        const clustersMap = new Map();

        for (const item of items) {
            for (const tocItem of item.toc || []) {
                const title = (tocItem.title || '').trim();
                if (!title || !topicMatcher(title)) continue;
                if (chapterQuery && query && !normalizeArabicText(title).includes(normalizeArabicText(chapterQuery))) continue;

                // استخراج المحور الموضوعي للباب لتجميع الأبواب المتناظرة
                const words = normalizeArabicText(title)
                    .replace(/\b(باب|كتاب|فصل|في|من|عن|ذكر|بيان|حكم|فضل|ما|جاء|ان|انه|قوله|تعالي)\b/g, ' ')
                    .trim()
                    .split(/\s+/)
                    .filter(w => w.length > 2)
                    .slice(0, 3)
                    .join(' ');

                const clusterKey = words || normalizeArabicText(title).slice(0, 25);
                if (!clustersMap.has(clusterKey)) {
                    clustersMap.set(clusterKey, { heading: title, entries: [] });
                }
                clustersMap.get(clusterKey).entries.push({
                    type: 'toc',
                    bookId: item.id,
                    bookTitle: item.title || item.group,
                    group: item.group,
                    chapterTitle: title,
                    pageNum: tocItem.page_number ?? 1
                });
            }
        }

        topicSearchClusters = Array.from(clustersMap.values()).sort((a, b) => b.entries.length - a.entries.length);
        topicSearchClusters.forEach(cluster => cluster.entries.forEach(entry => lastSearchResultsCache.push(entry)));
        const totalMatchedChapters = topicSearchClusters.reduce((total, cluster) => total + cluster.entries.length, 0);
        renderTopicSearchClusters(effectiveQuery, false);
        renderSearchDistributionBar(effectiveQuery);
        if (!totalMatchedChapters) renderEmptySearchState(effectiveQuery);
        return;
    }

    // ==================== 2. نمط البحث في العناوين والأبواب (TOC & Books) ====================
    if (currentSearchTarget === 'toc') {
        const chapMatcher = chapterQuery ? createSearchMatcher(chapterQuery) : null;

        for (const item of items) {
            if (requestId !== searchRequestId) return;

            if (!chapterQuery && matcher(`${item.title} ${item.author || ''} ${item.category || ''} ${item.group}`)) {
                lastSearchResultsCache.push({
                    type: 'book',
                    bookId: item.id,
                    bookTitle: item.title || item.group,
                    group: item.group,
                    author: item.author || item.category,
                    tocCount: item.toc.length,
                    pdf: item.pdf
                });
            }

            for (const tocItem of item.toc) {
                const tTitle = tocItem.title || '';
                if (query && !matcher(tTitle)) continue;
                if (chapMatcher && !chapMatcher(tTitle)) continue;

                lastSearchResultsCache.push({
                    type: 'toc',
                    bookId: item.id,
                    bookTitle: item.title || item.group,
                    group: item.group,
                    chapterTitle: tTitle,
                    pageNum: tocItem.page_number ?? 1
                });
            }
        }

        updateSearchStatusHeader(lastSearchResultsCache.length, effectiveQuery, Math.min(lastSearchResultsCache.length, SEARCH_RESULTS_PAGE_SIZE));
        renderSearchDistributionBar(effectiveQuery);
        renderSearchResultsList(effectiveQuery);
        return;
    }

    // ==================== 3. نمط البحث في نصوص الصفحات (مع دعم حصر الباب الموضوعي!) ====================
    const progress = document.createElement('div');
    progress.className = 'search-progress-card';
    progress.innerHTML = `<i class="fas fa-bolt"></i><span>جاري الفحص العلمي في متون الصفحات${chapterQuery ? ` (ضمن أبواب: ${escapeHtml(chapterQuery)})` : ''}...</span><b id="deepSearchProgress">0%</b>`;
    container.appendChild(progress);
    const controller = new AbortController();
    activeTextSearch = controller;
    document.getElementById('runSearch').hidden = true;
    document.getElementById('stopSearch').hidden = false;
    statusInfo.style.display = 'none';
    distBar.style.display = 'none';

    const total = items.length;
    let processed = 0;
    const batchSize = 5;

    for (let i = 0; i < items.length; i += batchSize) {
        if (requestId !== searchRequestId) return;
        const batch = items.slice(i, i + batchSize);

        await Promise.all(batch.map(async item => {
            if (requestId !== searchRequestId || item.pdf) return;

            // إذا اشترط الباحث باباً معيناً، نفحص أولاً هل هذا الكتاب يحتوي على باب يطابق الشرط
            let allowedRanges = null;
            if (chapterQuery) {
                allowedRanges = getMatchingChapterRanges(item.toc, chapterQuery, bookTotal(item.id));
                if (!allowedRanges || allowedRanges.length === 0) return;
            }

            try {
                const bookData = await fetchBookData(item.id, { forSearch: true, signal: controller.signal });
                if (controller.signal.aborted) return;
                if (!Array.isArray(bookData?.pages)) {
                    if (requestId === searchRequestId) failedSearchBookIds.add(item.id);
                    return;
                }

                const pages = sortedBookPages(bookData.pages);
                for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
                    if (requestId !== searchRequestId) return;
                    if (pageIndex > 0 && pageIndex % 100 === 0) {
                        await new Promise(resolve => setTimeout(resolve, 0));
                        if (controller.signal.aborted) return;
                    }
                    const page = pages[pageIndex];
                    const pNum = printedPageNumber(page) || 1;

                    let matchedChapterName = "";
                    if (allowedRanges) {
                        const hitRange = allowedRanges.find(r => pNum >= r.start && pNum <= r.end);
                        if (!hitRange) continue;
                        matchedChapterName = hitRange.title;
                    }

                    const temp = document.createElement('div');
                    temp.innerHTML = page.content || '';
                    const raw = temp.textContent || '';
                    if (!matcher(raw)) continue;

                    if (!matchedChapterName && Array.isArray(item.toc) && item.toc.length) {
                        for (const t of item.toc) {
                            if ((Number(t.page_number) || 0) <= pNum) matchedChapterName = t.title || "";
                            else break;
                        }
                    }

                    lastSearchResultsCache.push({
                        type: 'text',
                        bookId: item.id,
                        bookTitle: item.title || item.group,
                        group: item.group,
                        chapterTitle: matchedChapterName,
                        pageNum: pNum,
                        pageIndex: pageIndex + 1,
                        snippet: generateSearchSnippet(raw, effectiveQuery)
                    });
                }
            } catch (_) {
                if (requestId === searchRequestId) failedSearchBookIds.add(item.id);
            }
        }));

        if (controller.signal.aborted) return;
        processed += batch.length;
        const p = document.getElementById('deepSearchProgress');
        if (p) p.textContent = `${Math.round((processed / Math.max(total, 1)) * 100)}%`;
    }

    progress.remove();
    if (requestId !== searchRequestId) return;
    activeTextSearch = null;
    document.getElementById('runSearch').hidden = false;
    document.getElementById('stopSearch').hidden = true;
    updateSearchStatusHeader(lastSearchResultsCache.length, effectiveQuery, Math.min(lastSearchResultsCache.length, SEARCH_RESULTS_PAGE_SIZE));
    renderSearchDistributionBar(effectiveQuery);
    renderSearchResultsList(effectiveQuery);
}

function renderTopicSearchClusters(query, append) {
    const container = document.getElementById('searchResultsContainer');
    if (!container) return;
    if (!append) {
        container.innerHTML = '';
        topicVisibleClusterCount = 0;
    }
    container.querySelector('.search-show-more')?.remove();
    const start = topicVisibleClusterCount;
    const end = Math.min(topicSearchClusters.length, start + 8);
    const fragment = document.createDocumentFragment();
    for (let index = start; index < end; index++) {
        const cluster = topicSearchClusters[index];
        const card = document.createElement('div');
        card.className = 'topic-cluster-card';
        card.innerHTML = `
            <div class="topic-cluster-head">
                <h4><i class="fas fa-sitemap text-gold"></i> محور موضوعي: ${highlightArabicText(escapeHtml(cluster.heading), query)}</h4>
                <span class="results-badge">${cluster.entries.length} باب مناظر</span>
            </div>
            <div class="topic-cluster-items">
                ${cluster.entries.map(e => `
                    <div class="topic-branch-item tactile-btn" onclick="loadAndOpenBook('${escapeJsAttr(e.bookId)}', '${escapeJsAttr(e.bookTitle)}', null, null, ${Number(e.pageNum) || 1}, '${escapeJsAttr(query)}')">
                        <div style="min-width:0; flex:1;">
                            <div style="font-size:12px; font-weight:700; color:var(--text-white);">${highlightArabicText(escapeHtml(e.chapterTitle), query)}</div>
                            <div style="font-size:10px; color:var(--gold-main); margin-top:2px;"><i class="fas fa-book"></i> ${escapeHtml(e.bookTitle)}</div>
                        </div>
                        <span class="search-page-badge">ص ${escapeHtml(e.pageNum)}</span>
                    </div>
                `).join('')}
            </div>`;
        fragment.appendChild(card);
    }
    container.appendChild(fragment);
    topicVisibleClusterCount = end;
    const total = topicSearchClusters.reduce((count, cluster) => count + cluster.entries.length, 0);
    const shown = topicSearchClusters.slice(0, end).reduce((count, cluster) => count + cluster.entries.length, 0);
    updateSearchStatusHeader(total, query, shown);
    addSearchFailureNote(container);
    if (end < topicSearchClusters.length) {
        const button = createShowMoreButton(topicSearchClusters.length - end, () => renderTopicSearchClusters(query, true));
        container.appendChild(button);
    }
}

function createShowMoreButton(remaining, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'search-show-more';
    button.textContent = `عرض المزيد (${remaining})`;
    button.addEventListener('click', onClick, { once: true });
    return button;
}

function addSearchFailureNote(container) {
    container.querySelector('.search-failure-note')?.remove();
    if (!failedSearchBookIds.size) return;
    const note = document.createElement('div');
    note.className = 'search-failure-note';
    note.textContent = `تعذر تحميل ${failedSearchBookIds.size} ${failedSearchBookIds.size === 1 ? 'كتاب' : 'كتب'} أثناء البحث؛ قد تكون بعض النتائج غير مكتملة.`;
    container.prepend(note);
}

function updateSearchStatusHeader(count, query, visibleCount = count) {
    const statusInfo = document.getElementById('searchStatusInfo');
    const countBadge = document.getElementById('searchResultCount');
    const filterBadge = document.getElementById('searchFilterName');
    const chapterQuery = document.getElementById('chapterTopicFilterInput')?.value.trim() || '';

    if (statusInfo) statusInfo.style.display = 'flex';
    if (countBadge) countBadge.textContent = `عرض ${visibleCount} من ${count} نتيجة`;

    let scopeLabel = 'كل المكتبة';
    if (currentSearchScope === 'custom' && customSelectedGroups.size > 0) {
        scopeLabel = `${customSelectedGroups.size} كتب مختارة`;
    } else if (currentSearchScope.startsWith('group:')) {
        scopeLabel = currentSearchScope.replace(/^group:/, '');
    }
    if (chapterQuery) scopeLabel += ` · باب: ${chapterQuery}`;
    if (filterBadge) filterBadge.textContent = scopeLabel;
}

function renderSearchDistributionBar(query) {
    const distBar = document.getElementById('searchBookDistributionBar');
    if (!distBar) return;

    if (!lastSearchResultsCache.length) {
        distBar.style.display = 'none';
        return;
    }

    const countsByGroup = {};
    lastSearchResultsCache.forEach(r => {
        const g = r.group || r.bookTitle;
        countsByGroup[g] = (countsByGroup[g] || 0) + 1;
    });

    const entries = Object.entries(countsByGroup).sort((a, b) => b[1] - a[1]);
    let html = `<button class="dist-book-chip ${currentSearchBookFilter === 'all' ? 'active' : ''}" onclick="filterResultsByBook('all', '${escapeJsAttr(query)}')">كل النتائج <b>${lastSearchResultsCache.length}</b></button>`;
    entries.forEach(([gName, cnt]) => {
        const active = currentSearchBookFilter === gName ? 'active' : '';
        html += `<button class="dist-book-chip ${active}" onclick="filterResultsByBook('${escapeJsAttr(gName)}', '${escapeJsAttr(query)}')">${escapeHtml(gName)} <b>${cnt}</b></button>`;
    });

    distBar.innerHTML = html;
    distBar.style.display = 'flex';
}

function filterResultsByBook(groupName, query) {
    currentSearchBookFilter = groupName;
    renderSearchDistributionBar(query);
    renderSearchResultsList(query);
}

function toggleSearchResultsGrouping() {
    isSearchGroupedByBook = !isSearchGroupedByBook;
    const btn = document.getElementById('groupResultsToggleBtn');
    if (btn) btn.style.color = isSearchGroupedByBook ? 'var(--gold-bright)' : '';
    const q = document.getElementById('searchInput')?.value.trim() || document.getElementById('chapterTopicFilterInput')?.value.trim() || '';
    renderSearchResultsList(q);
}

function renderSearchResultsList(query, append = false) {
    const container = document.getElementById('searchResultsContainer');
    if (!container) return;
    if (!append) {
        container.innerHTML = '';
        container.classList.toggle('grouped-mode', isSearchGroupedByBook);
        searchVisibleCount = 0;
        searchRenderedGroupBlocks = new Map();
    }

    const filtered = currentSearchBookFilter === 'all'
        ? lastSearchResultsCache
        : lastSearchResultsCache.filter(r => (r.group || r.bookTitle) === currentSearchBookFilter);

    if (!filtered.length) {
        renderEmptySearchState(query);
        addSearchFailureNote(container);
        return;
    }

    container.querySelector('.search-show-more')?.remove();
    const start = searchVisibleCount;
    const end = Math.min(filtered.length, start + SEARCH_RESULTS_PAGE_SIZE);
    if (isSearchGroupedByBook) {
        const countsByGroup = new Map();
        filtered.forEach(item => {
            const group = item.group || item.bookTitle;
            countsByGroup.set(group, (countsByGroup.get(group) || 0) + 1);
        });
        for (const item of filtered.slice(start, end)) {
            const group = item.group || item.bookTitle;
            let block = searchRenderedGroupBlocks.get(group);
            if (!block) {
                block = document.createElement('div');
                block.className = 'search-group-block';
                block.innerHTML = `
                    <div class="search-group-header">
                        <span><i class="fas fa-book-bookmark"></i> ${escapeHtml(group)}</span>
                        <span class="results-badge">${countsByGroup.get(group)} موضع</span>
                    </div>
                    <div class="search-group-items"></div>`;
                searchRenderedGroupBlocks.set(group, block);
                container.appendChild(block);
            }
            block.querySelector('.search-group-items').appendChild(createResultCardNode(item, query));
        }
    } else {
        const fragment = document.createDocumentFragment();
        filtered.slice(start, end).forEach(item => fragment.appendChild(createResultCardNode(item, query)));
        container.appendChild(fragment);
    }
    searchVisibleCount = end;
    updateSearchStatusHeader(filtered.length, query, end);
    addSearchFailureNote(container);
    if (end < filtered.length) {
        container.appendChild(createShowMoreButton(filtered.length - end, () => renderSearchResultsList(query, true)));
    }
}

function createResultCardNode(item, query) {
    const card = document.createElement('div');
    card.className = 'search-result-card tactile-btn';

    if (item.type === 'book') {
        const book = allBooksManifest[item.bookId];
        card.innerHTML = `
            <div class="search-result-icon"><i class="fas ${item.pdf ? 'fa-file-pdf' : 'fa-book-open'}"></i></div>
            <div class="search-result-main">
                <div class="search-card-header">
                    <h4>${highlightArabicText(escapeHtml(item.bookTitle), query)}</h4>
                    <span class="search-page-badge">${item.pdf ? 'مخطوط PDF' : 'متن'}</span>
                </div>
                <div class="search-result-meta">
                    <span>${escapeHtml(item.group)}</span>
                    <span>${item.tocCount || 0} باب مفهرس</span>
                </div>
            </div>
        `;
        card.onclick = () => item.pdf ? window.open(book.pdf_url, '_blank') : loadAndOpenBook(item.bookId, book.title, book.toc, book.total_pages, null, query);
        return card;
    }

    if (item.type === 'toc') {
        const book = allBooksManifest[item.bookId] || {};
        card.innerHTML = `
            <div class="search-result-icon"><i class="fas fa-bookmark"></i></div>
            <div class="search-result-main">
                <div class="search-card-header">
                    <h4>${highlightArabicText(escapeHtml(item.chapterTitle), query)}</h4>
                    <span class="search-page-badge">صـ ${escapeHtml(item.pageNum)}</span>
                </div>
                <div class="search-result-meta">
                    <span><i class="fas fa-book text-gold"></i> ${escapeHtml(item.bookTitle)}</span>
                    <span>${escapeHtml(item.group)}</span>
                </div>
                <div class="search-result-actions">
                    <button class="search-action-chip" onclick="openQuickPreviewModal('${escapeJsAttr(item.bookId)}', ${Number(item.pageNum) || 1}, '${escapeJsAttr(query)}', event)">
                        <i class="fas fa-eye"></i> معاينة السياق
                    </button>
                    <button class="search-action-chip" onclick="loadAndOpenBook('${escapeJsAttr(item.bookId)}', '${escapeJsAttr(item.bookTitle)}', null, ${bookTotal(item.bookId)}, ${Number(item.pageNum) || 1}, '${escapeJsAttr(query)}')">
                        <i class="fas fa-book-open"></i> فتح الباب
                    </button>
                </div>
            </div>
        `;
        card.onclick = (e) => {
            if (e.target.closest('button')) return;
            loadAndOpenBook(item.bookId, item.bookTitle, book.toc, bookTotal(item.bookId), item.pageNum, query);
        };
        return card;
    }

    // نتيجة نصية داخل الصفحات
    const book = allBooksManifest[item.bookId] || {};
    card.className = 'search-result-card search-text-result tactile-btn';
    card.innerHTML = `
        <div class="search-result-icon"><i class="fas fa-align-right"></i></div>
        <div class="search-result-main">
            <div class="search-card-header">
                <h4>${escapeHtml(item.bookTitle)}</h4>
                <span class="search-page-badge">صـ ${escapeHtml(item.pageNum)}</span>
            </div>
            ${item.chapterTitle ? `<div class="search-chapter-badge"><i class="fas fa-sitemap"></i> ${highlightArabicText(escapeHtml(item.chapterTitle), query)}</div>` : ''}
            <p class="search-snippet">${item.snippet}</p>
            <div class="search-result-actions">
                <button class="search-action-chip" onclick="openQuickPreviewModal('${escapeJsAttr(item.bookId)}', ${Number(item.pageNum) || 1}, '${escapeJsAttr(query)}', event, ${Number(item.pageIndex) || null})">
                    <i class="fas fa-eye"></i> معاينة سريعة
                </button>
                <button class="search-action-chip" onclick="quickSaveSearchResultSnippet('${escapeJsAttr(item.bookId)}', ${Number(item.pageNum) || 1}, event, ${Number(item.pageIndex) || null})">
                    <i class="fas fa-bookmark"></i> حفظ شاهد
                </button>
                <button class="search-action-chip" onclick="loadAndOpenBook('${escapeJsAttr(item.bookId)}', '${escapeJsAttr(item.bookTitle)}', null, ${bookTotal(item.bookId)}, ${Number(item.pageNum) || 1}, '${escapeJsAttr(query)}', ${Number(item.pageIndex) || null})">
                    <i class="fas fa-arrow-up-right-from-square"></i> فتح الموضع
                </button>
            </div>
        </div>
    `;
    card.onclick = (e) => {
        if (e.target.closest('button')) return;
        loadAndOpenBook(item.bookId, item.bookTitle, book.toc, bookTotal(item.bookId), item.pageNum, query, item.pageIndex);
    };
    return card;
}

function renderEmptySearchState(query) {
    const container = document.getElementById('searchResultsContainer');
    if (!container) return;
    container.innerHTML = `
        <div class="search-empty-state">
            <div class="empty-icon-box"><i class="fas fa-magnifying-glass-minus text-gold"></i></div>
            <h4>لا توجد نتائج مطابقة لـ «${escapeHtml(query)}»</h4>
            <p>جرّب اختيار «جذور مرنة» أو «كل الكلمات» أو توسيع نطاق الكتب المحددة.</p>
        </div>`;
}

// ==================== نافذة المعاينة الفورية للسياق من داخل البحث ====================
async function openQuickPreviewModal(bookId, pageNum, query = '', event = null, pageIndex = null) {
    if (event) event.stopPropagation();
    const modal = document.getElementById('quickPreviewModal');
    const bodyEl = document.getElementById('previewModalContent');
    const titleEl = document.getElementById('previewModalBookTitle');
    if (!modal || !bodyEl) return;
    const request = ++previewRequest;
    currentPreviewState = null;

    const book = allBooksManifest[bookId] || {};
    if (titleEl) titleEl.textContent = book.title || getGroupName(book, bookId);
    bodyEl.innerHTML = '<div style="text-align:center; padding:30px;"><i class="fas fa-spinner fa-spin text-gold"></i> جاري جلب الصفحة...</div>';
    modal.style.display = 'flex';

    try {
        const data = await fetchBookData(bookId);
        if (request !== previewRequest || modal.style.display !== 'flex') return;
        const pages = sortedBookPages(data.pages || []);
        const idx = Math.max(0, getPageIndexByPrintedNumber(pageNum, 1, pages, pageIndex));

        currentPreviewState = {
            bookId,
            bookTitle: book.title || getGroupName(book, bookId),
            pages,
            toc: data.toc || book.toc || [],
            pageIndex: idx,
            query
        };
        renderQuickPreviewModalContent();
    } catch (e) {
        if (request !== previewRequest) return;
        bodyEl.innerHTML = '<div style="text-align:center; color:#ff6b6b; padding:25px;">تعذر تحميل محتوى الصفحة للمعاينة.</div>';
    }
}

function renderQuickPreviewModalContent() {
    if (!currentPreviewState) return;
    const bodyEl = document.getElementById('previewModalContent');
    const metaEl = document.getElementById('previewModalMetaTag');
    const pageObj = currentPreviewState.pages[currentPreviewState.pageIndex];
    if (!pageObj || !bodyEl) return;

    const pNum = pageObj.page_number || (currentPreviewState.pageIndex + 1);
    if (metaEl) metaEl.innerHTML = `<svg class="inline-ornament" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 14.8 9.2 22.5 12l-7.7 2.8L12 22.5l-2.8-7.7L1.5 12l7.7-2.8z"/></svg> معاينة السياق — صفحة ${pNum} من ${currentPreviewState.pages.length}`;

    const cleaned = cleanPageWatermarkHtml(pageObj.content || '');
    bodyEl.innerHTML = currentPreviewState.query
        ? highlightArabicText(cleaned, currentPreviewState.query)
        : cleaned;
    bodyEl.scrollTop = 0;
}

function previewModalAdjacentPage(delta) {
    if (!currentPreviewState) return;
    const nextIdx = currentPreviewState.pageIndex + delta;
    if (nextIdx >= 0 && nextIdx < currentPreviewState.pages.length) {
        currentPreviewState.pageIndex = nextIdx;
        renderQuickPreviewModalContent();
    }
}

function copyPreviewModalCitation() {
    if (!currentPreviewState) return;
    const pageObj = currentPreviewState.pages[currentPreviewState.pageIndex];
    if (!pageObj) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = cleanPageWatermarkHtml(pageObj.content || '');
    const text = (tmp.textContent || '').trim();
    const pNum = pageObj.page_number || (currentPreviewState.pageIndex + 1);
    const out = `«${text}»\n\n📖 المصدر: ${currentPreviewState.bookTitle} — صـ ${pNum}\n✦ خزانة علوم العترة | صُحُف المطهَّرين`;
    navigator.clipboard?.writeText(out).then(() => showToast('تم نسخ الصفحة مع توثيقها الكامل', 'fa-copy'));
}

function pinPreviewModalPage() {
    if (!currentPreviewState) return;
    const pageObj = currentPreviewState.pages[currentPreviewState.pageIndex];
    if (!pageObj) return;
    const pNum = pageObj.page_number || (currentPreviewState.pageIndex + 1);
    pinnedComparisonData = {
        bookId: currentPreviewState.bookId,
        bookTitle: currentPreviewState.bookTitle,
        pageIndex: currentPreviewState.pageIndex + 1,
        pageNum: pNum,
        content: cleanPageWatermarkHtml(pageObj.content || '')
    };
    try { localStorage.setItem(PINNED_COMPARE_KEY, JSON.stringify(pinnedComparisonData)); } catch (e) {}
    showToast('تم تثبيت الصفحة في درج المقارنة المرجعية داخل القارئ', 'fa-columns');
}

function openPreviewModalInFullReader() {
    if (!currentPreviewState) return;
    const pageObj = currentPreviewState.pages[currentPreviewState.pageIndex];
    const pNum = pageObj ? (pageObj.page_number || (currentPreviewState.pageIndex + 1)) : 1;
    closeQuickPreviewModal();
    loadAndOpenBook(
        currentPreviewState.bookId,
        currentPreviewState.bookTitle,
        currentPreviewState.toc,
        currentPreviewState.pages.length,
        pNum,
        currentPreviewState.query,
        currentPreviewState.pageIndex + 1
    );
}

function closeQuickPreviewModal() {
    const modal = document.getElementById('quickPreviewModal');
    if (modal) modal.style.display = 'none';
}

async function quickSaveSearchResultSnippet(bookId, pageNum, event, targetPageIndex = null) {
    if (event) event.stopPropagation();
    try {
        const data = await fetchBookData(bookId);
        const pages = sortedBookPages(data.pages || []);
        const pageIndex = getPageIndexByPrintedNumber(pageNum, 1, pages, targetPageIndex);
        const page = pages[pageIndex] || pages[0];
        if (!page) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = cleanPageWatermarkHtml(page.content || '');
        const text = (tmp.textContent || '').trim().slice(0, 350);
        const bTitle = allBooksManifest[bookId]?.title || bookId;
        const quotes = getSavedQuotes();
        quotes.unshift({
            id: 'q_' + Date.now(),
            key: `${bookId}|${pageNum}|${text}`,
            text,
            bookId,
            bookTitle: bTitle,
            pageNum,
            pageIndex: pageIndex >= 0 ? pageIndex + 1 : 1,
            date: new Date().toLocaleDateString('ar-IQ')
        });
        writeJsonStorage(SAVED_QUOTES_KEY, quotes.slice(0, 400));
        showToast('تم حفظ الموضع في دفتر الشواهد', 'fa-bookmark');
    } catch (e) {}
}

function exportCurrentSearchResults() {
    if (!lastSearchResultsCache.length) {
        showToast('لا توجد نتائج حالية لتصديرها', 'fa-triangle-exclamation');
        return;
    }
    const q = document.getElementById('searchInput')?.value.trim() || '';
    let txt = `=== تقرير نتائج البحث العلمي عن: «${q}» ===\nعدد النتائج: ${lastSearchResultsCache.length}\n\n`;
    lastSearchResultsCache.forEach((r, idx) => {
        const cleanSnip = (r.snippet || '').replace(/<[^>]+>/g, '');
        txt += `${idx + 1}. الكتاب: ${r.bookTitle} — ص ${r.pageNum || '-'}\n`;
        if (r.chapterTitle) txt += `   الباب: ${r.chapterTitle}\n`;
        if (cleanSnip) txt += `   النص: «${cleanSnip}»\n`;
        txt += `--------------------------------------------\n`;
    });
    downloadPlainTextFile(txt, `search-results-${Date.now()}.txt`);
    showToast('تم تصدير نتائج البحث كملف نصي', 'fa-download');
}

function bookTotal(id) {
    return allBooksManifest[id]?.total_pages || 1;
}

// ==================== محرك الإشراقات اليومية ====================
function initDailyHadithSystem() {
    dailyHadithCollection = fallbackHadithCollection;
    loadRandomDailyHadith();

    if (hadithIntervalTimer) clearInterval(hadithIntervalTimer);
    hadithIntervalTimer = setInterval(() => {
        if (dailyHadithCollection.length > 0 && document.getElementById('homeView')?.classList.contains('active')) {
            loadRandomDailyHadith();
        }
    }, 12000);
}

function loadRandomDailyHadith() {
    const textEl = document.getElementById('dailyHadithText');
    const sourceEl = document.getElementById('dailyHadithSource');
    if (!textEl || !sourceEl || dailyHadithCollection.length === 0) return;

    if (dailyHadithCollection.length === 1 && currentDailyHadith === dailyHadithCollection[0]) return;
    const randomIndex = Math.floor(Math.random() * dailyHadithCollection.length);
    currentDailyHadith = dailyHadithCollection[randomIndex];

    textEl.style.opacity = '0';
    setTimeout(() => {
        textEl.innerText = currentDailyHadith.text || "";
        sourceEl.innerHTML = `<i class="fas fa-feather-pointed text-gold"></i> المصدر: ${escapeHtml(currentDailyHadith.source || "غير محدد")}`;
        textEl.style.transition = 'opacity 0.3s ease';
        textEl.style.opacity = '1';
    }, 150);
}

function searchCurrentHadithInLibrary() {
    if (!currentDailyHadith) return;
    const q = currentDailyHadith.searchKey || currentDailyHadith.text.slice(0, 35);
    const input = document.getElementById('searchInput');
    if (input) input.value = q;
    openSearch();
    setSearchTargetMode('fulltext');
}

function sendDailyHadithToStudio() {
    if (!currentDailyHadith) return;
    try {
        localStorage.setItem('jal5is_studio_payload', JSON.stringify({
            text: currentDailyHadith.text || "",
            bookTitle: currentDailyHadith.source || "مصدر غير محدد",
            returnUrl: window.location.href
        }));
    } catch (error) {
        showToast('تعذر حفظ الإشراقة لفتح الاستوديو', 'fa-triangle-exclamation');
        return;
    }
    window.location.href = './studio.html';
}

function shareDailyHadith() {
    if (!currentDailyHadith) return;
    const shareContent = `✦ إشراقة النور من علوم آل محمد:\n\n${currentDailyHadith.text}\n\n📖 ${currentDailyHadith.source}\n✦ خزانة علوم العترة: https://t.me/Jali4s`;

    if (navigator.share) {
        navigator.share({ title: "إشراقة علوم العترة", text: shareContent }).catch(() => {});
    } else {
        navigator.clipboard.writeText(shareContent);
        showToast("تم نسخ الإشراقة المباركة مع التوثيق والمصدر", "fa-clipboard-check");
    }
}

// ==================== نظام الحواشي المنبثقة الذكي ====================
let footnoteTimeout;
function showFootnoteToast(text) {
    let toast = document.getElementById('footnoteToast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'footnoteToast';
        toast.className = 'footnote-toast';
        document.body.appendChild(toast);
    }
    toast.innerHTML = text;
    toast.classList.add('show');

    clearTimeout(footnoteTimeout);
    footnoteTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 7500);

    toast.onclick = () => toast.classList.remove('show');
}

document.addEventListener('click', function (e) {
    let target = e.target.closest('a');
    if (!target) return;
    let href = target.getAttribute('href');
    if (href && href.startsWith('#') && (target.classList.contains('footnote-ref') || target.classList.contains('note') || href.includes('fn'))) {
        e.preventDefault();
        let footnoteId = href.substring(1);
        let footnoteElement = document.getElementById(footnoteId);
        if (footnoteElement) {
            showFootnoteToast(footnoteElement.innerHTML);
        }
    }
});

// ==================== التهيئة والاختصارات وطبقة الأداء V12 ====================

// ==================== طي وفتح خيارات البحث المتقدمة وإغلاق النوافذ بالضغط خارجها ====================
function toggleAdvancedSearchOptions() {
    const panel = document.getElementById('advancedSearchPanel');
    const chevron = document.getElementById('advSearchChevron');
    if (!panel) return;
    const isHidden = panel.style.display === 'none' || !panel.style.display;
    panel.style.display = isHidden ? 'block' : 'none';
    if (chevron) chevron.className = isHidden ? 'fas fa-chevron-up' : 'fas fa-chevron-down';
}

document.addEventListener('click', (e) => {
    const modal = e.target;
    if (modal && modal.classList && modal.classList.contains('glass-modal')) {
        if (modal.id === 'customConfirmModal') {
            closeConfirmModal(false);
        } else {
            modal.style.display = 'none';
        }
    }
});

document.querySelectorAll('.tactile-btn').forEach(btn => attachTactilePhysics(btn));
initDailyHadithSystem();

document.addEventListener('keydown', (event) => {
    const tag = (event.target?.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable;
    if (event.key === 'Escape') {
        ['personalLibraryModal', 'libraryCommandCenterModal', 'noteEditorModal', 'customBookScopeModal', 'quickPreviewModal', 'citationModal', 'appearanceModal', 'volumesModal', 'tocModal', 'settingsModal', 'inBookSearchModal', 'addTagModal'].forEach(id => {
            const m = document.getElementById(id);
            if (m) m.style.display = 'none';
        });
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openLibraryCommandCenter();
        return;
    }
    if (event.key === '/' && !typing) {
        event.preventDefault();
        openSearch();
    }
});

/* ============================================================================
   JALIS AL-KULAYNI — PERFORMANCE V12
   ========================================================================== */
function whenReaderIdle(callback) {
    if (window.requestIdleCallback) window.requestIdleCallback(callback, { timeout: 1500 });
    else setTimeout(callback, 0);
}

(() => {
    'use strict';

    function setLibraryStats() {
        const count = Object.keys(allBooksManifest || {}).length;
        document.querySelectorAll('[data-library-book-count]').forEach(el => {
            el.textContent = count.toLocaleString('ar-IQ');
        });
    }

    let pageFrame = 0;
    const originalRenderCurrentPage = renderCurrentPage;
    renderCurrentPage = function () {
        cancelAnimationFrame(pageFrame);
        const request = readerRequest;
        pageFrame = requestAnimationFrame(() => {
            if (request !== readerRequest) return;
            try { originalRenderCurrentPage(); }
            catch (error) {
                console.error('[Reader] renderCurrentPage failed', error);
            }
        });
    };

    document.addEventListener('keydown', event => {
        const tag = String(event.target?.tagName || '').toLowerCase();
        const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable;
        if (typing) return;
        if (document.getElementById('readerView')?.classList.contains('active')) {
            if (event.key === 'ArrowRight') { event.preventDefault(); prevPage(); }
            else if (event.key === 'ArrowLeft') { event.preventDefault(); nextPage(); }
        }
    }, { passive: false });

    const start = async () => {
        await loadLibraryManifest();
        setLibraryStats();
        if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
            whenReaderIdle(() => {
                navigator.serviceWorker.register('./sw.js', { scope: './' })
                    .catch(error => console.warn('Service worker registration failed:', error));
            });
        }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
})();
