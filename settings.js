"use strict";

const aboutDefaults = {
    dedication: "بسم الله، وباسم محمّدٍ وآل محمّد، وببركةِ وجودِ مولانا بقيّةِ اللهِ الأعظم صاحبِ العصرِ والزمان (صلوات الله وسلامه عليه). نضعُ هذا الجهدَ المتواضع في «مكتبة سيد الساجدين» هديةً خالصةً وخدمةً صغيرةً بين يدي إمامِ زماننا (عجّل الله تعالى فرجه الشريف)، وإلى المقامِ الشريف لمولانا الإمام عليّ بن الحسين زينِ العابدين وسيّد الساجدين (عليه السلام)، وإلى الصدّيقةِ الطاهرة فاطمةَ الزهراء (عليها السلام)، وإلى أرواح العلماءِ والمحدّثين الأبرار الذين أفنَوا أعمارَهم ليصلَ إلينا حديثُ آل محمّدٍ (صلوات الله عليهم) نقياً كما نطقوا به، وإلى أرواح والدَينا وكلّ من أعان أو دعا أو انتفعَ بحرفٍ من هذه المكتبة. نسأله تعالى أن يجعلنا من خُدّام حديثِهم، وأن يتقبّل هذا اليسير بقبولٍ حسن.",
    disclaimer: "أيّها القارئ الكريم، نبرّئُ ذمّتنا أمامَ الله وأمامَ إمامِ زماننا وأمامك بكلّ صراحةٍ ووضوح: هذه المكتبة مجرّد خادمٍ تقنيٍّ يقرّب إليك كتبَ التراث والحديث كما طُبعت وتُودولت؛ فما فيها من كلام آل محمّدٍ (صلوات الله عليهم) فهو النورُ والأصل، وأمّا ما قد يقع في الرقمنة من خطأٍ مطبعيٍّ أو سقطِ حرفٍ أو اشتباهٍ في رقمِ صفحةٍ فهو من قصورِ اليدِ والتقنية، ونبرأ إلى الله منه، ونرجو من كلّ باحثٍ ومنصفٍ أن يعود إلى الأصول المطبوعة عند التحقيق والاستشهاد، وأن ينبّهنا مشكوراً لنُصلح ما نقدر عليه. «المساعد البحثي الذكي» وأدوات البحث في المكتبة إنّما هي وسائلُ فهرسةٍ وبحثٍ نصّيٍّ محليٍّ فحسب؛ لا يُفتي ولا يُؤلّف من عنده، بل يُحيلك إلى الكتاب والجزء والصفحة لتقرأ بعينك وتتثبّت بنفسك، ولسنا بمقام الفتوى أو الاستنباط. وجودُ أيّ كتابٍ في المكتبة هو لغرض البحث والمراجعة العلمية، وتبقى مسؤوليةُ التحقيق في الأسانيد والمتون على القارئ والباحث وأهل الاختصاص.",
    privacy: "أمانةُ الكلمة: هذه المكتبة متاحةٌ مجاناً لكلّ طالبِ حقٍّ وباحثٍ ومحبٍّ لحديث أهل البيت (عليهم السلام)، وكلّ ما نرجوه عند النقل أو الاقتباس هو مراعاة الأمانة العلمية وذكر المصدر والجزء والصفحة. الخصوصية: لا نطلب منك تسجيلَ دخولٍ ولا نجمع بياناتك الشخصية؛ كلّ ما تحفظه في مفضّلتك أو حقيبةِ بحثك أو تحمّله للقراءة بدون إنترنت يبقى في جهازك وحدك، والإشعارات بيدك تفعّلها أو توقفها متى شئت، وتقتصر الإحصاءات العامة على تحسين أداء المكتبة وجودتها. التواصل والتصحيح: نحترم جهدَ كلّ مؤلّفٍ ومحقّقٍ وناشر، وأبوابنا مفتوحةٌ لأيّ ملاحظةٍ علميةٍ أو طلبِ تصحيحٍ ومراجعةٍ بروح الأخوّة والإنصاف."
};

function saved(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function applyTheme() {
    const palette = saved('library_appearance_v3');
    const root = document.documentElement;
    if (palette) {
        for (const [field, variable] of [['bg', '--bg-dark'], ['text', '--text-white'], ['accent', '--gold-main']]) {
            if (/^#[\da-f]{6}$/i.test(palette[field])) root.style.setProperty(variable, palette[field]);
        }
    } else {
        let theme;
        try { theme = localStorage.getItem('reading_theme'); } catch { /* Use royal. */ }
        if (['theme-dark', 'theme-light', 'theme-sepia'].includes(theme)) root.className = theme;
    }
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg-dark').trim();
}
applyTheme();

// Preserve the library history entry, including the Android appVersion query.
document.getElementById('back').onclick = event => {
    if (!document.referrer || history.length < 2) return;
    const from = new URL(document.referrer);
    if (['./', 'index.html'].some(path => new URL(path, location.href).href === from.origin + from.pathname)) {
        event.preventDefault();
        history.back();
    }
};

const resume = document.getElementById('resumeAudio');
resume.checked = saved('jal5is_audio_resume') !== false;
resume.onchange = () => {
    try {
        localStorage.setItem('jal5is_audio_resume', JSON.stringify(resume.checked));
    } catch {
        resume.checked = !resume.checked;
        document.getElementById('audioHint').textContent = 'تعذّر حفظ هذا الخيار على الجهاز.';
    }
};

const sheet = document.getElementById('sheet');
const guide = document.getElementById('guide');
const about = document.getElementById('aboutText');
const replay = document.getElementById('replayTour');
let config = OfflineStore.cachedConfig();
let currentPage;

const aboutButtons = [...document.querySelectorAll('[data-about]')];
const originalTitles = new Map(aboutButtons.map(button => [button.dataset.about, button.textContent]));
const { plain, applyUi } = window.Jal5isRemoteConfig;

function renderConfig() {
    applyUi(config);
    replay.hidden ||= config?.tour?.enabled === false;
    renderSheet();
}

function renderSheet() {
    for (const button of aboutButtons) {
        const key = button.dataset.about;
        const page = config?.policiesAndAbout?.[key];
        button.hidden = config?.uiVisibility?.[key] === false || page?.hidden === true;
        button.textContent = plain(page?.title, 120) || originalTitles.get(key);
        if (currentPage !== key) continue;
        if (button.hidden) {
            sheet.close();
            currentPage = null;
            continue;
        }
        document.getElementById('sheetTitle').textContent = button.textContent;
        const legacy = config?.aboutPages?.[key];
        const body = plain(page?.body, 12000, true);
        if (!body) {
            about.textContent = typeof legacy === 'string' && legacy.trim() ? legacy : aboutDefaults[key];
            continue;
        }
        about.replaceChildren();
        for (const line of body.split(/\r\n?|\n/)) {
            const paragraph = document.createElement('p');
            paragraph.textContent = line;
            about.append(paragraph);
        }
    }
    aboutButtons[0].closest('section').hidden = aboutButtons.every(button => button.hidden);
    if (!currentPage) document.getElementById('sheetTitle').textContent =
        document.querySelector('[data-ui="guideTitle"]').textContent.trim();
}

for (const button of document.querySelectorAll('#openGuide, [data-about]')) {
    button.onclick = () => {
        if (button.hidden) return;
        currentPage = button.dataset.about;
        guide.hidden = !!currentPage;
        about.hidden = !currentPage;
        renderSheet();
        sheet.showModal();
        sheet.scrollTop = 0;
    };
}
document.getElementById('closeSheet').onclick = () => sheet.close();

renderConfig();
// Read settings without starting reader services. Leave reader startup and analytics on index.
const configReady = OfflineStore.loadConfig().then(data => {
    config = data;
    renderConfig();
});

replay.onclick = async () => {
    const error = document.getElementById('tourError');
    error.hidden = true;
    replay.disabled = true;
    try {
        await configReady;
        if (!replay.hidden) (await import('./tour.js')).showTour();
    } catch {
        error.hidden = false;
    } finally {
        replay.disabled = false;
    }
};
