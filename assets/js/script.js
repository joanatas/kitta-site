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
    // demo interativa: marcar contas como pagas atualiza total/pago/pendente.
    // numeros e prazos sao formatados com intl no idioma ativo.
    // ------------------------------------------------------------------
    function renderDemo() {
        const root = document.querySelector('[data-demo]');
        if (!root) return;

        let nf, rtf;
        try {
            nf = new Intl.NumberFormat(currentLang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            rtf = new Intl.RelativeTimeFormat(currentLang, { numeric: 'always' });
        } catch (e) {
            nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            rtf = null;
        }

        const t = (typeof TRANSLATIONS !== 'undefined' && TRANSLATIONS[currentLang]) || {};
        let total = 0;
        let paid = 0;

        root.querySelectorAll('.bill').forEach(function (bill) {
            const amount = parseFloat(bill.getAttribute('data-amount')) || 0;
            const days = parseInt(bill.getAttribute('data-days'), 10) || 0;
            const input = bill.querySelector('.bill__input');
            const amountEl = bill.querySelector('.bill__amount');
            const dueEl = bill.querySelector('.bill__due');
            const isPaid = !!(input && input.checked);

            total += amount;
            if (isPaid) paid += amount;

            if (amountEl) amountEl.textContent = nf.format(amount);
            if (dueEl) {
                if (isPaid) {
                    dueEl.textContent = t.demo_paid || '';
                } else {
                    dueEl.textContent = rtf ? rtf.format(days, 'day') : '';
                }
            }
        });

        const set = function (name, value) {
            const el = root.querySelector('[data-stat="' + name + '"]');
            if (el) el.textContent = nf.format(value);
        };
        set('total', total);
        set('paid', paid);
        set('pending', total - paid);

        root.style.setProperty('--progress', (total ? Math.round((paid / total) * 100) : 0) + '%');
    }

    function initDemo() {
        const root = document.querySelector('[data-demo]');
        if (!root) return;
        root.addEventListener('change', function (e) {
            if (e.target && e.target.classList.contains('bill__input')) {
                renderDemo();
            }
        });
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
