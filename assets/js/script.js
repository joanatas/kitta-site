(function () {
    'use strict';
    var currentLang = 'pt-BR';

    function getInitialLanguage() {
        // 1. parametro query url ?lang=...
        const urlParams = new URLSearchParams(window.location.search);
        const langParam = urlParams.get('lang');
        if (langParam && typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[langParam]) {
            return langParam;
        }

        // 2. localstorage
        try {
            const stored = localStorage.getItem('kitta_lang');
            if (stored && typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[stored]) {
                return stored;
            }
        } catch (e) { }

        // 3. idioma do navegador
        const browserLangs = navigator.languages || [navigator.language || ''];
        for (const bl of browserLangs) {
            if (!bl) continue;
            const normalized = bl.toLowerCase();
            if (normalized === 'pt-pt') return 'pt-PT';
            if (normalized.startsWith('pt')) return 'pt-BR';
            if (normalized === 'en-gb') return 'en-GB';
            if (normalized.startsWith('en')) return 'en-US';
            if (normalized === 'es-es') return 'es-ES';
            if (normalized.startsWith('es')) return 'es';
            if (normalized.startsWith('fr')) return 'fr';
            if (normalized.startsWith('de')) return 'de';
            if (normalized.startsWith('it')) return 'it';
            if (normalized.startsWith('nl')) return 'nl';
            if (normalized.startsWith('pl')) return 'pl';
        }

        return 'pt-BR';
    }

    function applyLanguage(lang) {
        if (lang === 'en') lang = 'en-US';
        if (typeof TRANSLATIONS === 'undefined' || !TRANSLATIONS[lang]) {
            lang = 'pt-BR';
        }
        const t = TRANSLATIONS[lang];
        if (!t) return;

        currentLang = lang;
        document.documentElement.lang = lang;
        updateLanguageDisplay(lang);

        if (t.meta_title) document.title = t.meta_title;
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc && t.meta_desc) {
            metaDesc.setAttribute('content', t.meta_desc);
        }

        document.querySelectorAll('[data-i18n]').forEach(function (el) {
            const key = el.getAttribute('data-i18n');
            if (t[key] !== undefined) {
                el.textContent = t[key];
            }
        });

        document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-html');
            if (t[key] !== undefined) {
                el.innerHTML = t[key];
            }
        });

        document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-aria');
            if (t[key] !== undefined) {
                el.setAttribute('aria-label', t[key]);
            }
        });

        const select = document.getElementById('lang-select');
        if (select && select.value !== lang) {
            select.value = lang;
        }

        renderDemo();

        try {
            localStorage.setItem('kitta_lang', lang);
        } catch (e) { }
    }

    const LANG_SHORT_NAMES = {
        'pt-BR': 'PT-BR',
        'pt-PT': 'PT-PT',
        'en-US': 'EN-US',
        'en-GB': 'EN-UK',
        'en': 'EN-US',
        'es-ES': 'ES-ES',
        'es': 'ES',
        'fr': 'FR',
        'de': 'DE',
        'it': 'IT',
        'nl': 'NL',
        'pl': 'PL'
    };

    const LANG_FULL_NAMES = {
        'pt-BR': 'Português (BR)',
        'pt-PT': 'Português (PT)',
        'en-US': 'English (US)',
        'en-GB': 'English (UK)',
        'en': 'English (US)',
        'es': 'Español (LA)',
        'es-ES': 'Español (ES)',
        'fr': 'Français',
        'de': 'Deutsch',
        'it': 'Italiano',
        'nl': 'Nederlands',
        'pl': 'Polski'
    };

    function updateLanguageDisplay(lang) {
        if (!lang || typeof lang !== 'string') {
            const sel = document.getElementById('lang-select');
            lang = (sel && sel.value) ? sel.value : 'pt-BR';
        }
        const full = document.getElementById('lang-text-full');
        const short = document.getElementById('lang-text-short');
        if (full) {
            full.textContent = LANG_FULL_NAMES[lang] || 'Português (BR)';
        }
        if (short) {
            short.textContent = LANG_SHORT_NAMES[lang] || 'PT-BR';
        }
    }

    // ------------------------------------------------------------------
    // demo interativa: arrastar <- para pagar/desfazer, -> para ignorar/reativar
    // (ou tocar no circulo). numeros e prazos sao formatados com intl.
    // ------------------------------------------------------------------
    const DEMO_CURRENCIES = {
        'pt-BR': 'BRL',
        'pt-PT': 'EUR',
        'en-US': 'USD',
        'en-GB': 'GBP',
        'es': 'USD',
        'es-ES': 'EUR',
        'fr': 'EUR',
        'de': 'EUR',
        'it': 'EUR',
        'nl': 'EUR',
        'pl': 'PLN'
    };

    function formatDemoDayMonth(date) {
        var dd = String(date.getDate()).padStart(2, '0');
        var mm = String(date.getMonth() + 1).padStart(2, '0');
        return currentLang === 'en-US' ? (mm + '/' + dd) : (dd + '/' + mm);
    }

    function renderDemo() {
        const root = document.querySelector('[data-demo]');
        if (!root) return;

        const currency = DEMO_CURRENCIES[currentLang] || 'BRL';
        let nf;
        try {
            nf = new Intl.NumberFormat(currentLang, { style: 'currency', currency: currency });
        } catch (e) {
            nf = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
        }

        const t = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[currentLang]) || {};
        const hoje = new Date();
        const hojeTexto = formatDemoDayMonth(hoje);
        let total = 0;
        let paid = 0;

        root.querySelectorAll('.bill').forEach(function (bill) {
            const amount = parseFloat(bill.getAttribute('data-amount')) || 0;
            const offset = parseInt(bill.getAttribute('data-offset'), 10) || 0;
            const amountEl = bill.querySelector('.bill__amount');
            const dueEl = bill.querySelector('.bill__due');
            const statusEl = bill.querySelector('.bill__status');
            const status = bill.getAttribute('data-status') || 'pending';
            const isPaid = status === 'paid';
            const isIgnored = status === 'ignored';
            const isOverdue = !isPaid && !isIgnored && offset < 0;
            const isToday = !isPaid && !isIgnored && offset === 0;

            bill.classList.toggle('bill--paid', isPaid);
            bill.classList.toggle('bill--ignored', isIgnored);
            bill.classList.toggle('bill--overdue', isOverdue);
            bill.classList.toggle('bill--today', isToday);

            if (!isIgnored) {
                total += amount;
                if (isPaid) paid += amount;
            }

            const dueDate = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + offset);
            const dueDateStr = formatDemoDayMonth(dueDate);

            if (amountEl) amountEl.textContent = nf.format(amount);
            if (dueEl) {
                dueEl.textContent = (t.demo_due_short || 'Vencimento {{date}}').replace('{{date}}', dueDateStr);
            }
            if (statusEl) {
                if (isPaid) {
                    statusEl.textContent = (t.demo_status_paid_short || 'Pago {{date}}').replace('{{date}}', hojeTexto);
                } else if (isIgnored) {
                    statusEl.textContent = t.demo_status_ignored || 'Ignorado este mês';
                } else if (isOverdue) {
                    statusEl.textContent = t.demo_status_overdue || 'Vencida';
                } else if (isToday) {
                    statusEl.textContent = t.demo_status_today || 'Vence hoje!';
                } else {
                    statusEl.textContent = t.demo_status_waiting || 'Aguardando pagamento';
                }
            }

            // atualiza rotulos/icones de swipe conforme o estado da conta
            const item = bill.closest('.bills__item');
            if (item) {
                const bgPay = item.querySelector('.bill-swipe__bg--pay');
                const bgIgnore = item.querySelector('.bill-swipe__bg--ignore');
                if (bgPay) {
                    bgPay.classList.toggle('is-undo', isPaid);
                    const lbl = bgPay.querySelector('[data-swipe-label]');
                    const use = bgPay.querySelector('use');
                    if (lbl) lbl.textContent = isPaid ? (t.demo_action_undo || 'Desfazer') : (t.demo_action_pay || 'Pagar');
                    if (use) use.setAttribute('href', isPaid ? '#i-undo' : '#i-check');
                }
                if (bgIgnore) {
                    bgIgnore.classList.toggle('is-reactivate', isIgnored);
                    const lbl = bgIgnore.querySelector('[data-swipe-label]');
                    const use = bgIgnore.querySelector('use');
                    if (lbl) lbl.textContent = isIgnored ? (t.demo_action_reactivate || 'Reativar') : (t.demo_action_ignore || 'Ignorar');
                    if (use) use.setAttribute('href', isIgnored ? '#i-eye' : '#i-eye-off');
                }
            }
        });

        const set = function (name, value) {
            const el = root.querySelector('[data-stat="' + name + '"]');
            if (el) el.textContent = nf.format(value);
        };
        set('total', total);
        set('paid', paid);
        set('pending', Math.max(0, total - paid));

        root.style.setProperty('--progress', (total ? Math.round((paid / total) * 100) : 0) + '%');
    }

    function initDemo() {
        const root = document.querySelector('[data-demo]');
        if (!root) return;

        var SWIPE_THRESHOLD = 55;
        var MAX_DRAG = 96;
        var interacted = false;

        function setBillStatus(bill, nextStatus) {
            interacted = true;
            bill.setAttribute('data-status', nextStatus);
            renderDemo();
        }

        root.querySelectorAll('.bill').forEach(function (bill) {
            var item = bill.closest('.bills__item');
            var startX = 0;
            var startY = 0;
            var currentX = 0;
            var dragging = false;
            var moved = false;
            var activePointerId = null;

            function resetSwipe() {
                bill.classList.remove('is-dragging');
                bill.style.transform = '';
                if (item) {
                    item.classList.remove('is-swiping-left', 'is-swiping-right');
                }
                currentX = 0;
                dragging = false;
                activePointerId = null;
            }

            bill.addEventListener('pointerdown', function (e) {
                if (e.button && e.button !== 0) return;
                interacted = true;
                activePointerId = e.pointerId;
                startX = e.clientX;
                startY = e.clientY;
                currentX = 0;
                dragging = true;
                moved = false;
                bill.classList.add('is-dragging');
                if (bill.setPointerCapture) {
                    try { bill.setPointerCapture(e.pointerId); } catch (err) { }
                }
            });

            bill.addEventListener('pointermove', function (e) {
                if (!dragging || e.pointerId !== activePointerId) return;
                var dx = e.clientX - startX;
                var dy = e.clientY - startY;

                // se o movimento inicial for mais vertical, libera para scroll
                if (!moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
                    resetSwipe();
                    return;
                }

                if (Math.abs(dx) > 6) moved = true;
                if (!moved) return;

                var status = bill.getAttribute('data-status') || 'pending';
                var canSwipeLeft = status !== 'ignored';
                var canSwipeRight = status !== 'paid';

                if (dx < 0 && !canSwipeLeft) dx = 0;
                if (dx > 0 && !canSwipeRight) dx = 0;

                currentX = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, dx));
                bill.style.transform = 'translateX(' + currentX + 'px)';

                if (item) {
                    item.classList.toggle('is-swiping-left', currentX < -8);
                    item.classList.toggle('is-swiping-right', currentX > 8);
                }
            });

            function finishDrag(e) {
                if (!dragging || (e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
                var dx = currentX;
                var wasMoved = moved;
                var status = bill.getAttribute('data-status') || 'pending';

                resetSwipe();

                if (!wasMoved) return;

                // evita clique sintetico logo apos um arraste real
                bill.setAttribute('data-just-swiped', '1');
                setTimeout(function () { bill.removeAttribute('data-just-swiped'); }, 80);

                if (dx <= -SWIPE_THRESHOLD && status !== 'ignored') {
                    setBillStatus(bill, status === 'paid' ? 'pending' : 'paid');
                } else if (dx >= SWIPE_THRESHOLD && status !== 'paid') {
                    setBillStatus(bill, status === 'ignored' ? 'pending' : 'ignored');
                }
            }

            bill.addEventListener('pointerup', finishDrag);
            bill.addEventListener('pointercancel', resetSwipe);

            bill.addEventListener('click', function (e) {
                e.preventDefault();
            });
        });

        // micro-animacao inicial no 1o item para mostrar que e arrastavel
        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var firstItem = root.querySelector('.bills__item');
        var firstBill = firstItem && firstItem.querySelector('.bill');
        if (!reduceMotion && firstItem && firstBill) {
            setTimeout(function () {
                if (interacted) return;
                firstItem.classList.add('is-swiping-left');
                firstBill.style.transform = 'translateX(-58px)';
                setTimeout(function () {
                    firstBill.style.transform = '';
                    firstItem.classList.remove('is-swiping-left');
                    setTimeout(function () {
                        if (interacted) return;
                        firstItem.classList.add('is-swiping-right');
                        firstBill.style.transform = 'translateX(54px)';
                        setTimeout(function () {
                            firstBill.style.transform = '';
                            firstItem.classList.remove('is-swiping-right');
                        }, 650);
                    }, 300);
                }, 650);
            }, 1000);
        }
    }

    // ------------------------------------------------------------------
    // cabecalho: menu mobile e estado de rolagem
    // ------------------------------------------------------------------
    function initHeader() {
        const header = document.querySelector('.site-header');
        if (!header) return;

        const toggle = header.querySelector('.menu-toggle');
        const nav = document.getElementById('site-nav');

        function isOpen() {
            return !!toggle && toggle.getAttribute('aria-expanded') === 'true';
        }

        function setOpen(open) {
            if (!toggle) return;
            header.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', String(open));
        }

        if (toggle && nav) {
            toggle.addEventListener('click', function () {
                setOpen(!isOpen());
            });

            // fecha ao escolher um link do painel
            nav.addEventListener('click', function (e) {
                if (e.target.closest('a')) setOpen(false);
            });

            // fecha com esc (devolvendo o foco ao botao) e ao clicar fora
            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && isOpen()) {
                    setOpen(false);
                    toggle.focus();
                }
            });
            document.addEventListener('click', function (e) {
                if (isOpen() && !header.contains(e.target)) setOpen(false);
            });

            // ao voltar para desktop, garante o painel fechado
            if (window.matchMedia) {
                const mq = window.matchMedia('(min-width: 900px)');
                const onChange = function (e) { if (e.matches) setOpen(false); };
                if (mq.addEventListener) mq.addEventListener('change', onChange);
                else if (mq.addListener) mq.addListener(onChange);
            }
        }

        const onScroll = function () {
            header.classList.toggle('is-scrolled', window.scrollY > 8);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    // ------------------------------------------------------------------
    // inicializacao
    // ------------------------------------------------------------------
    function init() {
        // redirecionamento retrocompativel para links com hash (#privacidade ou #privacy)
        if (window.location.hash === '#privacidade' || window.location.hash === '#privacy') {
            window.location.replace('privacy/index.html');
            return;
        }
        initHeader();
        initDemo();
        const initialLang = getInitialLanguage();
        applyLanguage(initialLang);
        updateLanguageDisplay(initialLang);
        const select = document.getElementById('lang-select');
        if (select && !select.dataset.listenerBound) {
            select.dataset.listenerBound = 'true';
            select.addEventListener('change', function (e) {
                applyLanguage(e.target.value);
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
