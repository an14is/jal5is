const cards = [
    ['مرحبًا بك في مكتبة سيد الساجدين', 'تصفّح الكتب في الرواق، أو افتح التصنيفات لاختيار موضوع. اضغط غلاف الكتاب لتبدأ القراءة.', 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
    ['المساعد البحثي الذكي', 'اضغط زر المساعد واسأله عن «حقوق الجار»، ثم اكتب «المصادر فقط». اسحب الزر لتغيير مكانه.', 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6'],
    ['الصوتيات', 'اختر مقطعًا من أعلى الرواق. يمكنك متابعة الاستماع في الخلفية أو أثناء قراءة كتاب.', 'M3 15v-3a9 9 0 0 1 18 0v3M3 14h4v7H6a3 3 0 0 1-3-3zm18 0h-4v7h1a3 3 0 0 0 3-3z'],
    ['حقيبة البحث واستوديو البطاقات', 'حدّد فقرة في الكتاب. اختر «شاهد» لحفظها في حقيبة البحث أو «بطاقة للمحدّد» لتصميمها في استوديو البطاقات.', 'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-9-1v3'],
    ['الإعدادات', 'اضغط الترس أعلى الرواق لفتح الدليل الشامل أو إعادة الجولة أو ضبط حفظ موضع الاستماع وإدارة الكتب للقراءة بدون إنترنت.', 'M4 7h7m4 0h5M4 17h4m4 0h8M11 4v6h4V4zM8 14v6h4v-6z']
];

export function showTour() {
    if (document.getElementById('welcomeTour')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'welcomeTour';
    dialog.setAttribute('aria-labelledby', 'tourTitle');
    dialog.insertAdjacentHTML('afterbegin', `
        <style>
            #welcomeTour {
                box-sizing:border-box; width:min(90%,390px); margin:auto; padding:20px;
                background:var(--bg-dark); color:var(--text-white); border:1px solid var(--gold-main);
                border-radius:22px; text-align:center; font:16px/1.9 Cairo,sans-serif; touch-action:pan-y
            }
            #welcomeTour::backdrop {background:#000a}
            #welcomeTour h2 {font-size:19px; color:var(--gold-main); margin:8px 0}
            #welcomeTour p {margin:0 0 18px}
            #welcomeTour svg {color:var(--gold-main); margin-top:8px}
            #welcomeTour footer {display:flex; justify-content:space-between; align-items:center}
            #welcomeTour button {font:inherit; cursor:pointer; color:inherit; border:none;
                padding:6px 16px; min-height:44px; background:none; border-radius:12px}
            #welcomeTour button:last-child {background:var(--gold-main); color:var(--bg-dark); font-weight:bold}
            #welcomeTour span {font-size:14px; opacity:.8}
        </style>
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>
        <div aria-live="polite" aria-atomic="true"><h2 id="tourTitle"></h2><p></p></div>
        <footer><button>تخطي</button><span></span><button autofocus>التالي</button></footer>
    `);
    const [skip, next] = dialog.querySelectorAll('button');
    let index = 0;
    function render() {
        const [title, text, icon] = cards[index];
        dialog.querySelector('path').setAttribute('d', icon);
        dialog.querySelector('h2').textContent = title;
        dialog.querySelector('p').textContent = text;
        dialog.querySelector('span').textContent = (index + 1) + ' من ' + cards.length;
        next.textContent = index === cards.length - 1 ? 'إنهاء' : 'التالي';
    }
    skip.onclick = () => dialog.close();
    next.onclick = () => ++index < cards.length ? render() : dialog.close();
    let start;
    dialog.onpointerdown = event => {
        if (!event.target.closest('button')) {
            start = event.clientX;
            dialog.setPointerCapture(event.pointerId);
        }
    };
    dialog.onpointercancel = () => { start = undefined; };
    dialog.onpointerup = event => {
        const dx = event.clientX - start;
        start = undefined;
        if (dx > 45) next.click();
        if (dx < -45 && index > 0) { index--; render(); }
    };
    dialog.onclose = () => dialog.remove();
    render();
    document.body.append(dialog);
    dialog.showModal();
    try { localStorage.setItem('jal5is_tour_seen', '1'); } catch { /* Manual replay still works. */ }
}
