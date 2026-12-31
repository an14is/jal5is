// Local book scopes and lexical tables, initialized only on the first question.
const AssistantLibrary = (() => {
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
        return item.author || AUTHORS_BY_WORK.get(item.id.replace(/_\d+$/, ''));
    }

    let catalog;
    const names = new Map();

    async function load(signal) {
        if (catalog) return;
        const books = await fetchWithTimeout('./assets/assistant-books.json', { signal, cache: 'no-store' },
            7000, response => response.ok ? response.json() : null);
        signal.throwIfAborted();
        if (!Array.isArray(books) || !books.length) throw Error('Missing book metadata');
        const config = readJsonStorage('jal5is_remote_config_cache', {});
        const hidden = new Set(Array.isArray(config.hiddenBooks) ? config.hiddenBooks.map(normalizedBookTitle) : []);
        const overrides = indexOverrides(config.bookTitleOverrides || {});

        function addName(name, item) {
            const key = words(name).join(' ');
            if (!key) return;
            if (!names.has(key)) names.set(key, { label: cleanBookTitle(name), books: new Set() });
            names.get(key).books.add(item);
        }
        catalog = books.filter(item => {
            item.group = getGroupName(item, item.id);
            return !hidden.has(normalizedBookTitle(item.title)) && !hidden.has(normalizedBookTitle(item.group));
        });
        for (const item of catalog) {
            const author = authorOf(item);
            const override = getBookOverrideValue(overrides, [item.group, item.title]);
            for (const title of [item.group, item.series, item.title, override]) {
                addName(title, item);
            }
            if (item.group === 'الكافي الشريف') addName('الكافي', item);
            if (author) {
                addName(author, item);
                addName(String(author).replace(/^(الشيخ|العلامة|السيد) /, ''), item);
            }
        }
    }

    function parseQuestion(question) {
        const tokens = words(question);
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

    return { load, parseQuestion, authorOf, stop };
})();
