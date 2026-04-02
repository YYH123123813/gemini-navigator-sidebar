/**
 * Gemini Navigator v4.0 — Content Script
 * Right Panel: Shadow DOM (TOC, Export, Tools)
 * Left Panel: Native Light DOM Injection (Folders)
 */
(function () {
    'use strict';
    if (document.getElementById('gemini-nav-host')) return;

    /* ── 1. Right Sidebar (Shadow DOM) ── */
    const host = document.createElement('div');
    host.id = 'gemini-nav-host';
    host.style.cssText = 'position:fixed;top:0;right:0;z-index:2147483647;pointer-events:none;';
    document.documentElement.appendChild(host);
    const shadow = host.attachShadow({ mode: 'closed' });

    const styleEl = document.createElement('style');
    shadow.appendChild(styleEl);
    fetch(chrome.runtime.getURL('styles.css')).then(r => r.text()).then(css => { styleEl.textContent = css; });

    const IC = {
        chevron: `<svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>`,
        search: `<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`,
        close: `<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`,
        arrowUp: `<svg viewBox="0 0 24 24"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>`,
        arrowDown: `<svg viewBox="0 0 24 24"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>`,
        export: `<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`,
        keyboard: `<svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 12H4V7h16v10zm-9-9H9v2h2V8zm-4 0H5v2h2V8zm2 4H5v2h6v-2zm8-4h-2v2h2V8zm-4 0h-2v2h2V8zm4 4h-6v2h6v-2z"/></svg>`,
        collapse: `<svg viewBox="0 0 24 24"><path d="M12 5.83L15.17 9l1.41-1.41L12 3 7.41 7.59 8.83 9 12 5.83zm0 12.34L8.83 15l-1.41 1.41L12 21l4.59-4.59L15.17 15 12 18.17z"/></svg>`,
        chat: `<svg viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/></svg>`,
        folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>`,
        folderPlus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line></svg>`
    };

    const wrap = document.createElement('div');
    wrap.innerHTML = `
    <div class="gn-edge-trigger" title="展开上下文 (Alt+S)">
        <div class="gn-trigger-icon">${IC.chevron}</div>
        <span class="gn-trigger-hint">Nav</span>
    </div>
    <div class="gn-sidebar" id="gn-sidebar">
        <div class="gn-rp-header">
            <div class="gn-rp-title-row">
                <div class="gn-rp-title">≡ 上下文</div>
                <button class="gn-icon-btn" id="gn-close-btn" title="收起 (Alt+S)">${IC.close}</button>
            </div>
            <div class="gn-rp-search">
                <div class="gn-search-icon">${IC.search}</div>
                <input type="text" id="gn-search-input" placeholder="搜索当前对话…" autocomplete="off">
                <button id="gn-search-clear" title="清除">${IC.close}</button>
            </div>
        </div>
        <div class="gn-rp-body">
            <ul class="gn-list" id="gn-list"></ul>
            <div class="gn-empty-state" id="gn-empty" style="display:none">
                <div class="gn-empty-icon">${IC.chat}</div>
                <p>还没有内容</p><span>发送消息后自动提取</span>
            </div>
        </div>
        <div class="gn-deck">
            <div class="gn-tools-grid">
                <button class="gn-tool-btn" id="gn-scroll-top" title="顶部">${IC.arrowUp}</button>
                <button class="gn-tool-btn" id="gn-scroll-bottom" title="底部">${IC.arrowDown}</button>
                <button class="gn-tool-btn" id="gn-focus-input" title="聚焦输入 (Alt+I)">${IC.keyboard}</button>
                <button class="gn-tool-btn" id="gn-export" title="导出 (Alt+E)">${IC.export}</button>
                <button class="gn-tool-btn" id="gn-collapse-all" title="折叠回复">${IC.collapse}</button>
                <button class="gn-tool-btn" id="gn-autoscroll" title="锁定滚动"><span class="gn-btn-label">Lock</span></button>
            </div>
            <div class="gn-sliders">
                <div class="gn-slider-group">
                    <div class="gn-slider-label"><span>宽度</span><span id="gn-width-val" class="gn-slider-val">100%</span></div>
                    <input type="range" id="gn-width-slider" min="50" max="100" value="100" step="5">
                </div>
                <div class="gn-slider-group">
                    <div class="gn-slider-label"><span>字号</span><span id="gn-font-val" class="gn-slider-val">默认</span></div>
                    <input type="range" id="gn-font-slider" min="12" max="24" value="16" step="1">
                </div>
            </div>
            
            <div class="gn-metrics-panel">
                <div class="gn-metric-item"><div class="gn-metric-val" id="gn-stat-turns">0</div><div class="gn-metric-lbl">回合数</div></div>
                <div class="gn-metric-item"><div class="gn-metric-val" id="gn-stat-words">0k</div><div class="gn-metric-lbl">总字数</div></div>
                <div class="gn-metric-item"><div class="gn-metric-val" id="gn-stat-time">0m</div><div class="gn-metric-lbl">阅读时长</div></div>
            </div>

            <div class="gn-footer-info"><span class="gn-ver">Gemini Navigator v4.0</span></div>
        </div>
    </div>`;
    while (wrap.firstChild) shadow.appendChild(wrap.firstChild);

    const $ = id => shadow.getElementById(id);
    const $q = s => shadow.querySelector(s);
    const rightSidebar = $q('.gn-sidebar');
    const toggleRightBtn = $q('.gn-edge-trigger');
    const listEl = $('gn-list');
    const emptyState = $('gn-empty');
    const searchInput = $('gn-search-input');
    const searchClear = $('gn-search-clear');

    /* ── Right Panel Toggles ── */
    let isRightOpen = false;
    function toggleRightSidebar() {
        isRightOpen = !isRightOpen;
        rightSidebar.classList.toggle('open', isRightOpen);
        toggleRightBtn.classList.toggle('open', isRightOpen);
        host.style.pointerEvents = isRightOpen ? 'auto' : 'none';
        toggleRightBtn.style.pointerEvents = 'auto';
        if (isRightOpen) { renderTOC(extractPrompts()); updateStats(); injectCopyButtons(); }
    }
    toggleRightBtn.style.pointerEvents = 'auto';
    toggleRightBtn.addEventListener('click', toggleRightSidebar);
    $('gn-close-btn').addEventListener('click', toggleRightSidebar);

    /* ── TOC Search ── */
    let Q_RP = '';
    function highlightText(raw, query) {
        const escaped = esc(raw);
        if (!query) return escaped;
        const safeQ = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return escaped.replace(new RegExp(`(${safeQ})`, 'gi'), '<mark class="gn-hl-match">$1</mark>');
    }
    function filterRight() {
        listEl.querySelectorAll('.gn-item').forEach(el => {
            const matches = !Q_RP || (el.dataset.fulltext || '').toLowerCase().includes(Q_RP);
            el.style.display = matches ? '' : 'none';
            if (matches) {
                const span = el.querySelector('.gn-item-text');
                if (span) span.innerHTML = highlightText(span.dataset.raw || span.textContent, Q_RP);
            }
        });
        searchClear.style.display = Q_RP ? 'flex' : 'none';
    }
    searchInput.addEventListener('input', () => { Q_RP = searchInput.value.trim().toLowerCase(); filterRight(); });
    searchClear.addEventListener('click', () => { searchInput.value = ''; Q_RP = ''; filterRight(); searchInput.focus(); });

    /* ── Keybindings ── */
    document.addEventListener('keydown', e => {
        if (e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); toggleRightSidebar(); return; }
        if (!isRightOpen && !e.altKey) return;
        let navIdx = -1;
        if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); navTo(navIdx - 1); return; }
        if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); navTo(navIdx + 1); return; }
        if (e.altKey && (e.key === 'e' || e.key === 'E')) { e.preventDefault(); exportConv(); return; }
        if (e.altKey && (e.key === 'i' || e.key === 'I')) { e.preventDefault(); focusInput(); return; }

        // Quick Prompts Shortcut
        if (e.altKey && (e.key === 'p' || e.key === 'P')) {
            e.preventDefault();
            toggleQuickPanel();
            return;
        }
        // Catch '/' key if not typing in input
        if (e.key === '/' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA' && !e.target.isContentEditable) {
            e.preventDefault();
            toggleQuickPanel();
            return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key === 'f' && isRightOpen) setTimeout(() => searchInput.focus(), 10);
        if (e.key === 'Escape') {
            if (searchInput.value) { searchInput.value = ''; Q_RP = ''; filterRight(); }
            else if (isRightOpen) toggleRightSidebar();
            hideQuickPanel();
        }
        function navTo(idx) {
            const items = [...listEl.querySelectorAll('.gn-item')].filter(el => el.style.display !== 'none');
            if (!items.length) return;
            idx = idx < 0 ? items.length - 1 : idx >= items.length ? 0 : idx;
            items[idx].click(); items[idx].scrollIntoView({ block: 'nearest' });
        }
    });

    /* ── Quick Prompts System ── */
    const PRESET_PROMPTS = [
        { label: '🇬🇧 翻译成英文', text: '请将这段内容翻译成流畅、地道的英文：\n\n' },
        { label: '🇨🇳 翻译成中文', text: '请将这段内容翻译成流畅、自然的中文：\n\n' },
        { label: '📝 总结核心观点', text: '请帮我总结以下内容的核心观点，使用要点项目符号：\n\n' },
        { label: '💻 代码解释', text: '请仔细解释以下代码的逻辑和作用，如果发现潜在问题请指出：\n\n' },
        { label: '🐛 代码纠偏/优化', text: '请帮我检查并优化这段代码，提高它的性能和可读性，修复所有Bug：\n\n' },
        { label: '📖 润色文章主体', text: '请帮我润色这段文字，使其表达更专业、更有说服力，同时保持原意不变：\n\n' }
    ];

    let quickPanel = null;
    function hideQuickPanel() {
        if (quickPanel) quickPanel.style.display = 'none';
    }

    function insertPrompt(text) {
        hideQuickPanel();
        let tf = document.querySelector('rich-textarea [contenteditable="true"], .ql-editor[contenteditable="true"], textarea');
        if (!tf) return;

        tf.focus();
        // Modern approach to insert text in React/Quill styled editors
        // using execCommand is deprecated but it perfectly triggers React's internal onChange event most of the time
        if (!document.execCommand('insertText', false, text)) {
            // fallback
            tf.innerText = text;
            tf.dispatchEvent(new Event('input', { bubbles: true }));
        }
        // Move cursor to end
        try {
            const range = document.createRange();
            const sel = window.getSelection();
            range.selectNodeContents(tf);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
        } catch (e) { }
    }

    function toggleQuickPanel() {
        if (!quickPanel) {
            quickPanel = document.createElement('div');
            quickPanel.className = 'gn-quick-panel';
            quickPanel.innerHTML = '<div class="gn-quick-lbl">快捷指令库 (Alt+P) / (/)</div>';
            PRESET_PROMPTS.forEach(p => {
                const btn = document.createElement('button');
                btn.className = 'gn-quick-btn';
                btn.innerHTML = `<span>${p.label}</span><span class="gn-quick-btn-sub">${p.text.substring(0, 20)}...</span>`;
                btn.onclick = () => insertPrompt(p.text);
                quickPanel.appendChild(btn);
            });
            document.body.appendChild(quickPanel);

            // Close when clicking outside
            document.addEventListener('click', (e) => {
                if (!quickPanel.contains(e.target) && e.target.className !== 'gn-quick-panel') hideQuickPanel();
            });
        }

        if (quickPanel.style.display === 'block') {
            hideQuickPanel();
        } else {
            quickPanel.style.display = 'block';
            // Align near the center window bottom to be near input box
            quickPanel.style.left = '50%';
            quickPanel.style.transform = 'translateX(-50%)';
            quickPanel.style.bottom = '120px';
        }
    }

    /* ── Scroll Helpers ── */
    let scrollCache = null;
    function getScroller() {
        if (scrollCache?.isConnected) return scrollCache;
        for (const s of ['infinite-scroller.chat-history', '.chat-history', 'main', '[role="main"]']) {
            const el = document.querySelector(s); if (el) { scrollCache = el; return el; }
        }
        return document.scrollingElement || document.documentElement;
    }
    function scrollTop() { getScroller().scrollTo({ top: 0, behavior: 'smooth' }); }
    function scrollBottom() { const s = getScroller(); s.scrollTo({ top: s.scrollHeight, behavior: 'smooth' }); }
    $('gn-scroll-top').addEventListener('click', scrollTop);
    $('gn-scroll-bottom').addEventListener('click', scrollBottom);

    /* ── Export ── */
    function buildTurns() {
        const result = [];
        document.querySelectorAll('user-query,model-response,.conversation-container .user-message,.conversation-container .model-response').forEach(el => {
            const text = el.innerText.trim(); if (!text) return;
            result.push({ isUser: el.tagName.toLowerCase() === 'user-query' || el.classList.contains('user-message'), text });
        });
        return result;
    }
    function exportConv() {
        const turns = buildTurns();
        const title = document.title.replace(/ - Gemini$/, '').trim() || 'Gemini Chat';
        const date = new Date().toLocaleString('zh-CN');
        const md = `# ${title}\n\n> 导出时间：${date}\n\n---\n\n` + turns.map(t => `## ${t.isUser ? '🧑 用户' : '🤖 Gemini'}\n\n${t.text}`).join('\n\n---\n\n');
        const a = Object.assign(document.createElement('a'), {
            href: URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' })),
            download: title.replace(/[/\\?%*:|"<>]/g, '-') + '.md'
        });
        document.body.appendChild(a); a.click(); setTimeout(() => document.body.removeChild(a), 100);
    }
    $('gn-export').addEventListener('click', exportConv);

    function updateStats() {
        const scroller = getScroller();
        if (!scroller) return;
        const text = scroller.innerText || '';
        const words = text.length;

        // Calculate Turns (User + Model pairs roughly match DOM elements)
        const turnsCount = document.querySelectorAll('user-query, .user-message, model-response, .model-response').length;
        $('gn-stat-turns').textContent = Math.ceil(turnsCount / 2);

        // Format words
        let rawWords = (words / 1000).toFixed(1) + 'k';
        if (words < 1000) rawWords = words;
        $('gn-stat-words').textContent = rawWords;

        // Reading Time (Assume 400 characters per minute reading speed)
        const readTimeMins = Math.max(1, Math.round(words / 400));
        $('gn-stat-time').textContent = readTimeMins + 'm';
    }

    /* ── Tools (Sliders & Locks) ── */
    const widthSlider = $('gn-width-slider'), widthVal = $('gn-width-val');
    function applyWidth(pct) {
        let s = document.getElementById('gn-wide');
        if (!s && pct > 0) { s = document.createElement('style'); s.id = 'gn-wide'; document.head.appendChild(s); }
        if (pct <= 0) { s?.remove(); widthVal.textContent = '默认'; return; }
        s.textContent = `.conversation-container,.chat-container,main>div,[class*="conversation"]{max-width:${pct}%!important;width:${pct}%!important;}`;
        widthVal.textContent = pct + '%';
    }
    widthSlider.addEventListener('input', () => applyWidth(parseInt(widthSlider.value)));

    const fontSlider = $('gn-font-slider'), fontVal = $('gn-font-val');
    fontSlider.addEventListener('input', () => {
        const sz = parseInt(fontSlider.value);
        let s = document.getElementById('gn-font');
        if (!s) { s = document.createElement('style'); s.id = 'gn-font'; document.head.appendChild(s); }
        if (sz === 16) { s.remove(); fontVal.textContent = '默认'; return; }
        s.textContent = `model-response,.model-response,user-query,.user-message,.conversation-container{font-size:${sz}px!important;line-height:1.6!important;}`;
        fontVal.textContent = sz + 'px';
    });

    let autoScrollOn = false;
    $('gn-autoscroll').addEventListener('click', function () {
        autoScrollOn = !autoScrollOn;
        let s = document.getElementById('gn-noscroll');
        if (autoScrollOn) {
            if (!s) { s = document.createElement('style'); s.id = 'gn-noscroll'; document.head.appendChild(s); }
            s.textContent = `infinite-scroller,.chat-history{scroll-behavior:auto!important;overflow-anchor:none!important;}`;
            this.classList.add('gn-tool-active');
        } else {
            s?.remove(); this.classList.remove('gn-tool-active');
        }
    });

    let collapsed = false;
    $('gn-collapse-all').addEventListener('click', function () {
        collapsed = !collapsed;
        let s = document.getElementById('gn-collapse');
        if (collapsed) {
            if (!s) { s = document.createElement('style'); s.id = 'gn-collapse'; document.head.appendChild(s); }
            s.textContent = `model-response,.model-response{max-height:180px!important;overflow:hidden!important;position:relative!important;cursor:pointer!important;mask-image:linear-gradient(#000 60%,transparent)!important;}model-response::after,.model-response::after{content:'点击展开 👇'!important;position:absolute!important;bottom:0!important;height:40px!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#4285f4!important;}model-response.gn-exp,.model-response.gn-exp{max-height:none!important;mask-image:none!important;}model-response.gn-exp::after{display:none!important;}`;
            document.querySelectorAll('model-response,.model-response').forEach(el => el.onclick = () => el.classList.toggle('gn-exp'));
            this.classList.add('gn-tool-active');
        } else {
            s?.remove(); this.classList.remove('gn-tool-active');
        }
    });

    function focusInput() {
        for (const s of ['.ql-editor[contenteditable="true"]', 'rich-textarea [contenteditable="true"]', 'textarea']) {
            const el = document.querySelector(s); if (el) { el.focus(); scrollBottom(); return; }
        }
    }
    $('gn-focus-input').addEventListener('click', focusInput);

    function injectCopyButtons() {
        document.querySelectorAll('model-response,.model-response').forEach(resp => {
            if (resp.querySelector('.gn-copy-btn')) return;
            const btn = document.createElement('button');
            btn.className = 'gn-copy-btn'; btn.textContent = '📋 复制';
            btn.addEventListener('click', e => {
                e.stopPropagation();
                navigator.clipboard.writeText(resp.innerText.replace(/📋 复制/g, '').trim()).then(() => { btn.textContent = '✅'; setTimeout(() => btn.textContent = '📋 复制', 1500); });
            });
            resp.style.position = 'relative'; resp.appendChild(btn);
        });
    }
    (() => {
        if (document.getElementById('gn-copy-st')) return;
        const s = document.createElement('style'); s.id = 'gn-copy-st';
        s.textContent = `.gn-copy-btn{position:absolute;top:8px;right:8px;padding:4px 10px;font-size:11px;border:1px solid rgba(0,0,0,.1);border-radius:6px;background:rgba(255,255,255,.9);cursor:pointer;opacity:0;transition:opacity .2s;z-index:10;}model-response:hover .gn-copy-btn{opacity:1;}`;
        document.head.appendChild(s);
    })();

    const e2i = new Map(); let scrollTracker = null, activeItem = null;
    function renderTOC(prompts) {
        listEl.innerHTML = ''; e2i.clear(); activeItem = null;
        if (scrollTracker) { scrollTracker.disconnect(); scrollTracker = null; }
        if (!prompts.length) { emptyState.style.display = 'block'; listEl.style.display = 'none'; return; }
        emptyState.style.display = 'none'; listEl.style.display = 'flex';
        prompts.forEach((p, i) => {
            const li = document.createElement('button'); li.className = 'gn-item';
            li.innerHTML = `<span class="gn-item-index">${p.index}</span><span class="gn-item-text" data-raw="${esc(p.text)}">${esc(p.text)}</span>`;
            li.dataset.fulltext = p.fullText;
            li.addEventListener('click', () => { p.element.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
            listEl.appendChild(li); e2i.set(p.element, li);
        });
        scrollTracker = new IntersectionObserver(entries => {
            let best = null, bestR = 0;
            entries.forEach(e => { if (e.isIntersecting && e.intersectionRatio > bestR) { bestR = e.intersectionRatio; best = e; } });
            if (best) {
                const item = e2i.get(best.target); if (!item || item === activeItem) return;
                if (activeItem) activeItem.classList.remove('gn-item-active');
                item.classList.add('gn-item-active'); activeItem = item; item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }, { rootMargin: '0px 0px -60% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });
        prompts.forEach(p => { if (p.element?.isConnected) scrollTracker.observe(p.element); });
        if (Q_RP) filterRight();
    }

    function extractPrompts() {
        for (const s of ['.user-query', 'user-query', 'div[class*="user-query"]']) {
            const ws = document.querySelectorAll(s); if (!ws.length) continue;
            const res = [];
            ws.forEach((w, i) => {
                const src = w.querySelector('.query-content') || w;
                const raw = src?.textContent?.trim(); if (!raw) return;
                res.push({ index: i + 1, text: raw.length > 18 ? raw.slice(0, 18) + '…' : raw, fullText: raw, element: w });
            });
            if (res.length) return res;
        }
        return [];
    }

    function updateProgressBar() {
        const scroller = getScroller();
        if (!scroller) return;
        const max = scroller.scrollHeight - scroller.clientHeight;
        const pct = max <= 0 ? 0 : Math.min(100, (scroller.scrollTop / max) * 100);
        rightSidebar.style.setProperty('--gn-scroll-pct', pct.toFixed(1) + '%');
    }

    function esc(str) { const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }

    /* =========================================================================
       2. Native Light DOM Injection (Folders & Native Chats)
       ========================================================================= */

    // Global store wrapper
    const gnStore = {
        getFolders: () => new Promise(r => chrome.storage.local.get(['geminiFolders'], d => r(d.geminiFolders || {}))),
        setFolders: f => new Promise(r => chrome.storage.local.set({ geminiFolders: f }, r))
    };

    const COLORS = ['#d97706', '#ef4444', '#10b981', '#3b82f6', '#8b5cf6', '#f97316', '#06b6d4', '#ec4899'];

    // Inject styles explicitly for Light DOM
    function injectNativeStyles() {
        if (document.getElementById('gn-native-style')) return;
        const css = `
        /* ── Section Container ── */
        #gn-native-layer {
            padding: 4px 0 2px;
            font-family: "Söhne", "Segoe UI", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
        }

        /* ── Section Header: "项目" ── */
        .gn-n-label {
            font-size: 12px;
            font-weight: 600;
            color: #6e6e80;
            padding: 12px 12px 4px;
            line-height: 1.4;
            letter-spacing: 0.02em;
        }
        body.dark-theme .gn-n-label,
        html[dark] .gn-n-label { color: #8e8ea0; }

        /* ── Row (Folder / New Project) ── */
        .gn-n-row {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 12px;
            margin: 1px 8px;
            border-radius: 10px;
            cursor: pointer;
            color: #0d0d0d;
            font-size: 14px;
            line-height: 1.4;
            text-decoration: none;
            transition: background 0.15s ease;
            user-select: none;
            position: relative;
        }
        body.dark-theme .gn-n-row,
        html[dark] .gn-n-row { color: #ececf1; }

        .gn-n-row:hover, .gn-n-row.drag-over {
            background: rgba(0,0,0,0.05);
        }
        body.dark-theme .gn-n-row:hover,
        body.dark-theme .gn-n-row.drag-over,
        html[dark] .gn-n-row:hover {
            background: rgba(255,255,255,0.08);
        }

        /* ── Folder Icon ── */
        .gn-n-icon {
            width: 20px; height: 20px;
            flex-shrink: 0;
            display: flex; align-items: center; justify-content: center;
        }
        .gn-n-icon svg {
            width: 18px; height: 18px;
        }

        /* ── Folder Name ── */
        .gn-n-text {
            flex: 1;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-weight: 400;
        }

        /* ── Chat Count Badge ── */
        .gn-n-count {
            font-size: 12px;
            color: #8e8ea0;
            flex-shrink: 0;
            padding-right: 2px;
        }
        body.dark-theme .gn-n-count { color: #8e8ea0; }

        /* ── Action Buttons (delete/more) ── */
        .gn-n-btn {
            background: transparent;
            border: none;
            padding: 2px 4px;
            border-radius: 6px;
            color: #8e8ea0;
            cursor: pointer;
            opacity: 0;
            transition: opacity 0.12s, background 0.12s;
            font-size: 14px;
            line-height: 1;
            display: flex; align-items: center; justify-content: center;
        }
        .gn-n-btn:hover {
            background: rgba(0,0,0,0.08);
            color: #0d0d0d;
        }
        body.dark-theme .gn-n-btn:hover,
        html[dark] .gn-n-btn:hover {
            background: rgba(255,255,255,0.12);
            color: #ececf1;
        }
        .gn-n-row:hover .gn-n-btn,
        .gn-n-child-item:hover .gn-n-btn { opacity: 1; }

        /* ── Expanded Child List (smooth animation) ── */
        .gn-n-child-list {
            margin: 0 8px 0 28px;
            padding-left: 12px;
            border-left: 2px solid rgba(0,0,0,0.06);
            overflow: hidden;
            max-height: 0;
            opacity: 0;
            transition: max-height 0.25s ease, opacity 0.2s ease;
        }
        body.dark-theme .gn-n-child-list,
        html[dark] .gn-n-child-list {
            border-left-color: rgba(255,255,255,0.08);
        }
        .gn-n-child-list.open { max-height: 2000px; opacity: 1; }

        /* ── Time Group Header inside folder ── */
        .gn-n-time-group {
            font-size: 11px;
            font-weight: 600;
            color: #8e8ea0;
            padding: 8px 10px 2px;
            letter-spacing: 0.02em;
        }
        body.dark-theme .gn-n-time-group,
        html[dark] .gn-n-time-group { color: #6b6b80; }

        /* ── Child Chat Item ── */
        .gn-n-child-item {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 7px 10px;
            font-size: 13px;
            color: #374151;
            border-radius: 8px;
            cursor: pointer;
            margin: 1px 0;
            text-decoration: none;
            transition: background 0.12s;
        }
        body.dark-theme .gn-n-child-item,
        html[dark] .gn-n-child-item { color: #d1d5db; }
        .gn-n-child-item:hover { background: rgba(0,0,0,0.04); }
        body.dark-theme .gn-n-child-item:hover,
        html[dark] .gn-n-child-item:hover { background: rgba(255,255,255,0.06); }

        /* ── Active Chat (current page) ── */
        .gn-n-child-item.gn-active {
            background: rgba(0,0,0,0.07);
            font-weight: 500;
        }
        body.dark-theme .gn-n-child-item.gn-active,
        html[dark] .gn-n-child-item.gn-active { background: rgba(255,255,255,0.1); }

        /* ── Search Input ── */
        .gn-n-search-wrap {
            padding: 0 12px 10px;
        }
        .gn-n-search {
            width: 100%;
            padding: 6px 12px 6px 30px;
            font-size: 13px;
            border: 1px solid rgba(0,0,0,0.1);
            border-radius: 8px;
            background: rgba(0,0,0,0.02) url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="%238e8ea0"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>') no-repeat 10px center;
            color: #374151;
            transition: all 0.2s;
            box-sizing: border-box;
            outline: none;
            display: block;
        }
        body.dark-theme .gn-n-search, html[dark] .gn-n-search {
            background-color: rgba(255,255,255,0.05);
            border-color: rgba(255,255,255,0.08);
            color: #ececf1;
        }
        .gn-n-search:focus {
            background-color: transparent;
            border-color: #3b82f6;
            box-shadow: 0 0 0 2px rgba(59,130,246,0.15);
        }

        /* ── Tags ── */
        .gn-tag {
            display: inline-block;
            font-size: 10px;
            font-weight: 500;
            padding: 1px 6px;
            border-radius: 4px;
            margin-left: 6px;
            background: #e5e7eb;
            color: #4b5563;
            flex-shrink: 0;
            line-height: 1.4;
        }
        body.dark-theme .gn-tag, html[dark] .gn-tag {
            background: #374151; color: #d1d5db;
        }
        /* Tag Colors matching predefined palette indices somewhat */
        .gn-tag[data-color="1"] { background: rgba(217,119,6,0.15); color: #d97706; }
        .gn-tag[data-color="2"] { background: rgba(239,68,68,0.15); color: #ef4444; }
        .gn-tag[data-color="3"] { background: rgba(16,185,129,0.15); color: #10b981; }
        .gn-tag[data-color="4"] { background: rgba(59,130,246,0.15); color: #3b82f6; }
        
        body.dark-theme .gn-tag[data-color="1"], html[dark] .gn-tag[data-color="1"] { background: rgba(217,119,6,0.25); color: #fcd34d; }
        body.dark-theme .gn-tag[data-color="2"], html[dark] .gn-tag[data-color="2"] { background: rgba(239,68,68,0.25); color: #fca5a5; }
        body.dark-theme .gn-tag[data-color="3"], html[dark] .gn-tag[data-color="3"] { background: rgba(16,185,129,0.25); color: #6ee7b7; }
        body.dark-theme .gn-tag[data-color="4"], html[dark] .gn-tag[data-color="4"] { background: rgba(59,130,246,0.25); color: #93c5fd; }

        /* ── Chevron ── */
        .gn-n-chevron {
            width: 16px; height: 16px; flex-shrink: 0;
            color: #8e8ea0; display: flex; align-items: center; justify-content: center;
            transition: transform 0.2s ease;
        }
        .gn-n-chevron svg { width: 14px; height: 14px; fill: currentColor; }
        .gn-n-chevron.open { transform: rotate(90deg); }

        /* ── Drag Highlight ── */
        .gn-n-row.drag-over {
            outline: 2px solid #4285f4;
            outline-offset: -2px;
            background: rgba(66,133,244,0.08) !important;
        }

        /* ── Right-click Context Menu ── */
        .gn-n-ctx {
            position: fixed; min-width: 160px; background: #fff;
            border: 1px solid rgba(0,0,0,0.1); border-radius: 10px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.12); z-index: 999999;
            padding: 4px; display: none; font-family: inherit;
        }
        body.dark-theme .gn-n-ctx, html[dark] .gn-n-ctx {
            background: #2f2f2f; border-color: rgba(255,255,255,0.1);
        }
        .gn-n-ctx button {
            display: flex; align-items: center; gap: 8px;
            width: 100%; padding: 8px 12px; font-size: 13px; color: #374151;
            background: transparent; border: none; border-radius: 6px;
            cursor: pointer; text-align: left; transition: background 0.1s;
        }
        body.dark-theme .gn-n-ctx button { color: #d1d5db; }
        .gn-n-ctx button:hover { background: rgba(0,0,0,0.05); }
        body.dark-theme .gn-n-ctx button:hover { background: rgba(255,255,255,0.08); }
        .gn-n-ctx .gn-ctx-danger { color: #ef4444; }
        .gn-n-ctx .gn-ctx-sep { height: 1px; background: rgba(0,0,0,0.08); margin: 4px 8px; }
        body.dark-theme .gn-n-ctx .gn-ctx-sep { background: rgba(255,255,255,0.08); }

        /* ── Quick Prompts Panel ── */
        .gn-quick-panel {
            position: fixed; z-index: 9999999;
            width: 280px; background: #fff;
            border: 1px solid rgba(0,0,0,0.1); border-radius: 12px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.15);
            padding: 8px; display: none; font-family: inherit;
            max-height: 400px; overflow-y: auto;
        }
        body.dark-theme .gn-quick-panel, html[dark] .gn-quick-panel {
            background: #202124; border-color: rgba(255,255,255,0.1);
        }
        .gn-quick-lbl {
            font-size: 11px; font-weight: 600; color: #8e8ea0;
            padding: 8px 12px 4px; text-transform: uppercase; letter-spacing: 0.05em;
        }
        .gn-quick-btn {
            display: flex; flex-direction: column; gap: 2px;
            width: 100%; padding: 8px 12px; font-size: 13px; color: #374151;
            background: transparent; border: none; border-radius: 8px;
            cursor: pointer; text-align: left; transition: background 0.1s;
        }
        body.dark-theme .gn-quick-btn { color: #e5e7eb; }
        .gn-quick-btn:hover { background: rgba(0,0,0,0.05); }
        body.dark-theme .gn-quick-btn:hover { background: rgba(255,255,255,0.08); }
        .gn-quick-btn-sub {
            font-size: 11px; color: #6b7280; font-weight: 400;
        }
        body.dark-theme .gn-quick-btn-sub { color: #9ca3af; }

        /* ── Color Picker Modal ── */
        .gn-color-picker {
            position: fixed; z-index: 9999999;
            background: #fff; width: 220px;
            border: 1px solid rgba(0,0,0,0.1); border-radius: 12px;
            box-shadow: 0 8px 30px rgba(0,0,0,0.15); padding: 12px;
            left: 50%; top: 50%; transform: translate(-50%, -50%);
            font-family: inherit; display: none;
        }
        body.dark-theme .gn-color-picker, html[dark] .gn-color-picker { background: #202124; border-color: rgba(255,255,255,0.1); }
        .gn-cp-title { font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 10px; text-align: center; }
        body.dark-theme .gn-cp-title { color: #d1d5db; }
        .gn-cp-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
        .gn-cp-swatch { width: 32px; height: 32px; border-radius: 50%; cursor: pointer; border: 2px solid transparent; margin: 0 auto; transition: transform 0.1s; }
        .gn-cp-swatch:hover { transform: scale(1.1); }
        .gn-cp-swatch.active { border-color: #4285f4; box-shadow: 0 0 0 2px #fff inset; }
        body.dark-theme .gn-cp-swatch.active { box-shadow: 0 0 0 2px #202124 inset; }
        .gn-cp-actions { margin-top: 12px; display: flex; justify-content: flex-end; gap: 8px; }
        .gn-cp-btn { padding: 4px 12px; font-size: 12px; cursor: pointer; border-radius: 6px; border: none; background: #e5e7eb; color: #374151; font-weight: 500; }
        .gn-cp-btn.cancel { background: transparent; }
        body.dark-theme .gn-cp-btn { background: #374151; color: #e5e7eb; }
        body.dark-theme .gn-cp-btn.cancel { background: transparent; }
        .gn-cp-btn:hover { filter: brightness(0.95); }
        .gn-cp-custom { width: 100%; padding: 6px; border: 1px solid rgba(0,0,0,0.1); border-radius: 6px; font-size: 12px; outline: none; box-sizing: border-box; text-align: center; }
        body.dark-theme .gn-cp-custom { background: #303134; border-color: rgba(255,255,255,0.1); color: #fff; }
        `;
        const s = document.createElement('style');
        s.id = 'gn-native-style'; s.textContent = css;
        document.head.appendChild(s);
    }

    /**
     * Find the "Chats" section heading in Gemini's native left sidebar.
     * Strategy: scan ALL elements for text content matching known labels.
     */
    function findChatsSection() {
        // Strategy 1: look for elements whose direct text says "Chats" / "Recent" etc.
        const candidates = document.querySelectorAll('h1,h2,h3,h4,h5,h6,span,div,p');
        for (const el of candidates) {
            // Only check direct text, not children
            const directText = Array.from(el.childNodes)
                .filter(n => n.nodeType === Node.TEXT_NODE)
                .map(n => n.nodeValue.trim())
                .join('');
            if (['Chats', '聊天', 'Recent', '近期', '最近'].includes(directText)) {
                // Make sure it's in the sidebar area (left 300px of screen)
                const rect = el.getBoundingClientRect();
                if (rect.left < 300 && rect.width > 0) {
                    return el;
                }
            }
        }
        // Strategy 2: find first chat link and go up to its section
        const firstChat = document.querySelector('a[href*="/app/"]');
        if (firstChat) {
            const rect = firstChat.getBoundingClientRect();
            if (rect.left < 300) return firstChat;
        }
        return null;
    }

    // Refresh folders inside native DOM
    let renderRetries = 0;
    async function renderNativeFolders() {
        injectNativeStyles();

        let layer = document.getElementById('gn-native-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'gn-native-layer';

            const anchor = findChatsSection();
            if (anchor) {
                // Walk up to find the section-level wrapper (the block that contains "Chats" label + chat list)
                let sectionEl = anchor;
                // If anchor is the "Chats" text element, walk up until we find the section container
                // We want the topmost element that is still a sibling of "Gems" section
                let parent = sectionEl.parentElement;
                if (parent) {
                    // Check if the parent has siblings (other sections like Gems, My stuff)
                    const grandparent = parent.parentElement;
                    if (grandparent && grandparent.children.length >= 2) {
                        // Good - parent is a section-level element, insert before it
                        grandparent.insertBefore(layer, parent);
                    } else {
                        // parent is the only child, go one more level
                        if (grandparent && grandparent.parentElement && grandparent.parentElement.children.length >= 2) {
                            grandparent.parentElement.insertBefore(layer, grandparent);
                        } else {
                            // Just insert before the anchor itself
                            sectionEl.parentElement.insertBefore(layer, sectionEl);
                        }
                    }
                }
            } else {
                // Ultimate fallback: find sidebar container and append
                const sidebar = document.querySelector('nav, side-navigation, [class*="drawer"], [role="navigation"]');
                if (sidebar) {
                    // Try to insert after "Gems" if it exists
                    const allEls = sidebar.querySelectorAll('*');
                    let gemsEl = null;
                    for (const el of allEls) {
                        const t = Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.nodeValue.trim()).join('');
                        if (t === 'Gems') { gemsEl = el; break; }
                    }
                    if (gemsEl) {
                        // Insert after the Gems section
                        let section = gemsEl;
                        while (section.parentElement && section.parentElement !== sidebar) section = section.parentElement;
                        section.after(layer);
                    } else {
                        sidebar.appendChild(layer);
                    }
                }
            }
        }

        // Safety: if layer is still not in DOM, bail
        if (!layer.isConnected) {
            renderRetries++;
            if (renderRetries < 5) {
                console.warn(`[GeminiNav] Could not find injection point. Retrying (${renderRetries}/5)...`);
                setTimeout(renderNativeFolders, 2000);
            }
            return;
        }
        renderRetries = 0; // reset on success
        console.log('[GeminiNav] ✅ Folders injected. Position:', layer.getBoundingClientRect().left < 300 ? 'LEFT sidebar' : 'elsewhere');

        const folders = await gnStore.getFolders();
        const entries = Object.values(folders).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        layer.innerHTML = `
            <div class="gn-n-label">项目</div>
            <div class="gn-n-search-wrap">
                <input type="text" id="gn-n-search" class="gn-n-search" placeholder="搜索项目或对话..." autocomplete="off" />
            </div>
            <div class="gn-n-row" id="gn-n-add">
                <div class="gn-n-icon">${IC.folderPlus}</div>
                <div class="gn-n-text">新项目</div>
            </div>
        `;

        const searchInput = document.getElementById('gn-n-search');
        // Prevent Gemini hotkeys from stealing focus
        searchInput.addEventListener('keydown', e => e.stopPropagation());
        searchInput.addEventListener('click', e => e.stopPropagation());

        // Color picker helper
        const PALETTE = ['#d97706', '#ef4444', '#10b981', '#3b82f6', '#8b5cf6', '#f97316', '#06b6d4', '#ec4899', '#6366f1', '#14b8a6', '#f43f5e', '#84cc16'];

        let colorPickerEl = document.getElementById('gn-color-picker');
        function pickColorAsync(currentColor) {
            return new Promise(resolve => {
                if (!colorPickerEl) {
                    colorPickerEl = document.createElement('div');
                    colorPickerEl.id = 'gn-color-picker';
                    colorPickerEl.className = 'gn-color-picker';
                    document.body.appendChild(colorPickerEl);
                }

                let tempColor = currentColor || PALETTE[0];
                const renderPicker = () => {
                    colorPickerEl.innerHTML = `
                        <div class="gn-cp-title">💎 选择颜色</div>
                        <div class="gn-cp-grid">
                            ${PALETTE.map(c => `<div class="gn-cp-swatch ${c === tempColor ? 'active' : ''}" data-color="${c}" style="background:${c}"></div>`).join('')}
                        </div>
                        <input type="text" class="gn-cp-custom" value="${tempColor}" placeholder="Hex (如 #ff6600)">
                        <div class="gn-cp-actions">
                            <button class="gn-cp-btn cancel" id="gn-cp-cancel">取消</button>
                            <button class="gn-cp-btn" id="gn-cp-ok">确定</button>
                        </div>
                    `;
                    colorPickerEl.querySelectorAll('.gn-cp-swatch').forEach(sw => {
                        sw.onclick = () => { tempColor = sw.dataset.color; renderPicker(); };
                    });
                    colorPickerEl.querySelector('.gn-cp-custom').oninput = (e) => {
                        tempColor = e.target.value;
                    };
                    colorPickerEl.querySelector('#gn-cp-cancel').onclick = () => {
                        colorPickerEl.style.display = 'none';
                        resolve(currentColor);
                    };
                    colorPickerEl.querySelector('#gn-cp-ok').onclick = () => {
                        colorPickerEl.style.display = 'none';
                        const t = tempColor.trim();
                        if (/^#[0-9a-fA-F]{3,8}$/.test(t)) resolve(t);
                        else resolve(currentColor);
                    };
                };

                renderPicker();
                colorPickerEl.style.display = 'block';
            });
        }

        // Expand state persistence
        function getExpandState() {
            try { return JSON.parse(sessionStorage.getItem('gn-expand') || '{}'); } catch { return {}; }
        }
        function setExpandState(id, open) {
            const st = getExpandState(); st[id] = open;
            sessionStorage.setItem('gn-expand', JSON.stringify(st));
        }

        // Context menu
        let ctxMenu = document.getElementById('gn-n-ctx');
        if (!ctxMenu) {
            ctxMenu = document.createElement('div');
            ctxMenu.id = 'gn-n-ctx'; ctxMenu.className = 'gn-n-ctx';
            document.body.appendChild(ctxMenu);
        }
        function hideCtxMenu() { ctxMenu.style.display = 'none'; }
        document.addEventListener('click', hideCtxMenu);

        function showFolderCtx(e, f) {
            e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
            ctxMenu.innerHTML = `
                <button data-a="rename">✏️ 重命名</button>
                <button data-a="color">🎨 更改颜色</button>
                <button data-a="addcur">📌 添加当前对话</button>
                <div class="gn-ctx-sep"></div>
                <button data-a="delete" class="gn-ctx-danger">🗑 删除项目</button>
            `;
            ctxMenu.style.display = 'block';
            ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - 180) + 'px';
            ctxMenu.style.top = Math.min(e.clientY, window.innerHeight - 200) + 'px';

            ctxMenu.querySelector('[data-a="rename"]').onclick = async () => {
                hideCtxMenu();
                const name = prompt('重命名项目：', f.name);
                if (!name?.trim()) return;
                folders[f.id].name = name.trim();
                await gnStore.setFolders(folders); renderNativeFolders();
            };
            ctxMenu.querySelector('[data-a="color"]').onclick = async () => {
                hideCtxMenu();
                const c = await pickColorAsync(f.color);
                if (c !== f.color) { folders[f.id].color = c; await gnStore.setFolders(folders); renderNativeFolders(); }
            };
            ctxMenu.querySelector('[data-a="addcur"]').onclick = async () => {
                hideCtxMenu();
                const url = location.href; if (!url.includes('/app/')) { alert('请先打开一个对话'); return; }
                const title = document.title.replace(/ - Gemini$/, '').trim() || 'Untitled';
                if (!folders[f.id].chats.some(c => c.url === url)) {
                    folders[f.id].chats.push({ url, title, addedAt: Date.now(), timeLabel: '今天' });
                    await gnStore.setFolders(folders); renderNativeFolders();
                }
            };
            ctxMenu.querySelector('[data-a="delete"]').onclick = async () => {
                hideCtxMenu();
                if (confirm(`删除项目 "${f.name}"？`)) {
                    delete folders[f.id]; await gnStore.setFolders(folders); renderNativeFolders();
                }
            };
        }

        // New folder creation
        document.getElementById('gn-n-add').addEventListener('click', async (e) => {
            e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault();
            const name = prompt('输入项目名称：');
            if (!name?.trim()) return;
            const defaultColor = PALETTE[Object.keys(folders).length % PALETTE.length];
            const color = await pickColorAsync(defaultColor);
            const id = 'f_' + Date.now();
            folders[id] = { id, name: name.trim(), color, chats: [], createdAt: Date.now() };
            await gnStore.setFolders(folders);
            setExpandState(id, true);
            renderNativeFolders();
        });

        const folderedUrls = new Set();
        const expandStates = getExpandState();
        const currentPath = location.pathname;

        // SPA navigate helper - temporarily show the hidden native link and click it
        function spaNavigate(url) {
            const path = new URL(url, location.href).pathname;
            // Temporarily override the hide CSS to allow click
            const hideStyle = document.getElementById('gn-hidden-native');
            const oldCSS = hideStyle?.textContent || '';
            if (hideStyle) hideStyle.textContent = '';
            // Find native link
            const nativeLink = document.querySelector(`a[href*="${path}"]:not(.gn-n-child-item)`);
            if (nativeLink) {
                nativeLink.click();
            } else {
                // Fallback: history API
                history.pushState(null, '', url);
                window.dispatchEvent(new PopStateEvent('popstate'));
            }
            // Re-hide after a tick
            if (hideStyle) setTimeout(() => { hideStyle.textContent = oldCSS; }, 100);
        }

        entries.forEach(f => {
            const chatCount = (f.chats || []).length;
            const hasCurrent = (f.chats || []).some(c => new URL(c.url, location.href).pathname === currentPath);
            const isOpen = expandStates[f.id] || hasCurrent;
            const chevSVG = `<svg viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>`;

            const fRow = document.createElement('div');
            fRow.className = 'gn-n-row gn-is-folder';
            fRow.dataset.fid = f.id;
            fRow.innerHTML = `
                <div class="gn-n-chevron${isOpen ? ' open' : ''}">${chevSVG}</div>
                <div class="gn-n-icon" style="color: ${f.color}">${IC.folder}</div>
                <div class="gn-n-text gn-searchable">${esc(f.name)}</div>
                ${chatCount ? `<span class="gn-n-count">(${chatCount})</span>` : ''}
            `;

            const cList = document.createElement('div');
            cList.className = 'gn-n-child-list gn-is-child-list' + (isOpen ? ' open' : '');

            // Right-click → context menu
            fRow.addEventListener('contextmenu', (e) => showFolderCtx(e, f));

            // Expand / Collapse
            fRow.addEventListener('click', (e) => {
                e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault();
                const nowOpen = cList.classList.toggle('open');
                fRow.querySelector('.gn-n-chevron').classList.toggle('open', nowOpen);
                setExpandState(f.id, nowOpen);
            }, false);

            // Chat drag and drop target (existing logic)
            fRow.addEventListener('dragover', e => {
                e.preventDefault();
                if (!e.dataTransfer.types.includes('gn-folder-sort')) {
                    fRow.classList.add('drag-over');
                    // Only open if the user hovers over the folder for a short bit with a chat link
                    if (!cList.classList.contains('open')) {
                        cList.classList.add('open');
                        fRow.querySelector('.gn-n-chevron').classList.add('open');
                        setExpandState(f.id, true);
                    }
                }
            });
            fRow.addEventListener('dragleave', () => fRow.classList.remove('drag-over'));
            fRow.addEventListener('drop', async e => {
                if (e.dataTransfer.types.includes('gn-folder-sort')) return; // Ignore folder sorting drops
                e.preventDefault(); fRow.classList.remove('drag-over');
                const url = e.dataTransfer.getData('gn-url');
                const title = e.dataTransfer.getData('gn-title');
                if (!url) return;
                Object.values(folders).forEach(fo => { fo.chats = (fo.chats || []).filter(c => c.url !== url); });
                f.chats.push({ url, title, addedAt: Date.now() }); // removed timeLabel logic
                await gnStore.setFolders(folders);
                setExpandState(f.id, true);
                renderNativeFolders();
            });

            // ── Folder Drag Sorting Logic ──
            fRow.setAttribute('draggable', 'true');
            fRow.addEventListener('dragstart', e => {
                e.dataTransfer.setData('gn-folder-sort', f.id);
                e.dataTransfer.effectAllowed = 'move';
                setTimeout(() => fRow.style.opacity = '0.4', 0);
            });
            fRow.addEventListener('dragend', () => {
                fRow.style.opacity = '1';
                document.querySelectorAll('.gn-is-folder').forEach(r => {
                    r.style.borderTop = '';
                    r.style.borderBottom = '';
                });
            });

            // Handle hover indicators for sorting
            fRow.addEventListener('dragenter', e => {
                if (!e.dataTransfer.types.includes('gn-folder-sort')) return;
                e.preventDefault();
            });
            let sortDragCounter = 0;
            fRow.addEventListener('dragover', e => {
                if (!e.dataTransfer.types.includes('gn-folder-sort')) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                // Detect top half or bottom half
                const rect = fRow.getBoundingClientRect();
                const mid = rect.top + rect.height / 2;
                if (e.clientY < mid) {
                    fRow.style.borderTop = '2px solid #4285f4';
                    fRow.style.borderBottom = '';
                } else {
                    fRow.style.borderTop = '';
                    fRow.style.borderBottom = '2px solid #4285f4';
                }
            });
            fRow.addEventListener('dragleave', e => {
                if (!e.dataTransfer.types.includes('gn-folder-sort')) return;
                fRow.style.borderTop = '';
                fRow.style.borderBottom = '';
            });

            fRow.addEventListener('drop', async e => {
                if (!e.dataTransfer.types.includes('gn-folder-sort')) return;
                e.preventDefault();
                fRow.style.borderTop = '';
                fRow.style.borderBottom = '';

                const sourceId = e.dataTransfer.getData('gn-folder-sort');
                if (!sourceId || sourceId === f.id) return;

                // Re-order the elements based on drop position
                const rect = fRow.getBoundingClientRect();
                const mid = rect.top + rect.height / 2;
                const insertAfter = e.clientY >= mid;

                // Update the actual persistent order
                const sortedIds = entries.map(x => x.id);
                const sourceIdx = sortedIds.indexOf(sourceId);
                let targetIdx = sortedIds.indexOf(f.id);

                sortedIds.splice(sourceIdx, 1);
                // targetIdx might have shifted
                targetIdx = sortedIds.indexOf(f.id);
                sortedIds.splice(insertAfter ? targetIdx + 1 : targetIdx, 0, sourceId);

                // Update createdAt timestamps to ensure 'entries' array sorts correctly on next render
                // We use base time and just increment it to force the exact order
                const baseTime = Date.now() - 1000000;
                sortedIds.forEach((id, idx) => {
                    if (folders[id]) folders[id].createdAt = baseTime + idx * 1000;
                });

                await gnStore.setFolders(folders);
                renderNativeFolders();
            });

            // Chat items — no more group headers, just rendering
            (f.chats || []).forEach((c, idx) => {
                c._idx = idx; // keeping track for context menu
                folderedUrls.add(c.url);
                const isActive = new URL(c.url, location.href).pathname === currentPath;
                const cRow = document.createElement('a');
                cRow.className = 'gn-n-child-item' + (isActive ? ' gn-active' : '');
                cRow.href = c.url;
                cRow.addEventListener('click', (e) => {
                    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
                    spaNavigate(c.url);
                });
                cRow.addEventListener('contextmenu', (e) => {
                    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
                    ctxMenu.innerHTML = `
                        <button data-a="tag">🏷️ 设置标签</button>
                        ${c.tag ? `<button data-a="cleartag">🏷️ 清除标签</button>` : ''}
                        <div class="gn-ctx-sep"></div>
                        <button data-a="remove" class="gn-ctx-danger">📤 移出项目</button>
                    `;
                    ctxMenu.style.display = 'block';
                    ctxMenu.style.left = Math.min(e.clientX, window.innerWidth - 180) + 'px';
                    ctxMenu.style.top = Math.min(e.clientY, window.innerHeight - 150) + 'px';

                    ctxMenu.querySelector('[data-a="tag"]').onclick = async () => {
                        hideCtxMenu();
                        const tagName = prompt('输入标签名字 (例如: 紧急, 进行中, 待读)：', c.tag?.name || '');
                        if (tagName === null) return;
                        if (tagName.trim() === '') {
                            delete f.chats[c._idx].tag;
                        } else {
                            // assign a random color 1-4
                            const clr = c.tag?.color || String(Math.floor(Math.random() * 4) + 1);
                            f.chats[c._idx].tag = { name: tagName.trim(), color: clr };
                        }
                        await gnStore.setFolders(folders); renderNativeFolders();
                    };
                    if (c.tag) {
                        ctxMenu.querySelector('[data-a="cleartag"]').onclick = async () => {
                            hideCtxMenu();
                            delete f.chats[c._idx].tag;
                            await gnStore.setFolders(folders); renderNativeFolders();
                        };
                    }
                    ctxMenu.querySelector('[data-a="remove"]').onclick = async () => {
                        hideCtxMenu();
                        f.chats.splice(c._idx, 1);
                        await gnStore.setFolders(folders); renderNativeFolders();
                    };
                });

                const tagHTML = c.tag ? `<span class="gn-tag gn-searchable" data-color="${c.tag.color}">${esc(c.tag.name)}</span>` : '';
                cRow.innerHTML = `<div class="gn-n-text gn-searchable" style="flex:1">${esc(c.title)}</div>${tagHTML}`;
                cList.appendChild(cRow);
            });

            layer.appendChild(fRow);
            layer.appendChild(cList);
        });

        // Search Filter Logic
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            document.querySelectorAll('.gn-is-folder').forEach(fRow => {
                const cList = fRow.nextElementSibling;
                const fName = fRow.querySelector('.gn-searchable').textContent.toLowerCase();
                const matchFolder = fName.includes(query);

                let matchChild = false;
                const headersUsed = new Set();

                cList.querySelectorAll('.gn-n-child-item').forEach(cRow => {
                    // Collect text from all searchable parts (title + tags)
                    const searchTexts = Array.from(cRow.querySelectorAll('.gn-searchable')).map(el => el.textContent.toLowerCase());
                    const matchText = searchTexts.some(t => t.includes(query));
                    if (matchText || matchFolder) {
                        cRow.style.display = 'flex';
                        matchChild = true;
                        if (cRow._gnHeader) headersUsed.add(cRow._gnHeader);
                    } else {
                        cRow.style.display = 'none';
                    }
                });

                // Hide empty time groups
                cList.querySelectorAll('.gn-n-time-group').forEach(hdr => {
                    hdr.style.display = (!query || headersUsed.has(hdr)) ? 'block' : 'none';
                });

                if (matchFolder || matchChild) {
                    fRow.style.display = 'flex';
                    if (query) {
                        cList.classList.add('open');
                        fRow.querySelector('.gn-n-chevron').classList.add('open');
                    } else {
                        // Restore state
                        const isOpenState = expandStates[fRow.dataset.fid] || false;
                        cList.classList.toggle('open', isOpenState);
                        fRow.querySelector('.gn-n-chevron').classList.toggle('open', isOpenState);
                    }
                } else {
                    fRow.style.display = 'none';
                    cList.classList.remove('open');
                    fRow.querySelector('.gn-n-chevron').classList.remove('open');
                }
            });
        });

        // Hide foldered items from native list
        let s = document.getElementById('gn-hidden-native');
        if (!s) { s = document.createElement('style'); s.id = 'gn-hidden-native'; document.head.appendChild(s); }
        s.textContent = Array.from(folderedUrls).map(url => {
            const path = new URL(url, location.href).pathname;
            return `a[href*="${path}"]:not(.gn-n-child-item) { display: none !important; }`;
        }).join('\n');

        makeNativeChatsDraggable();
    }

    // Find the nearest time group header above a native chat link
    // (Removed as we no longer store or render time labels)

    function makeNativeChatsDraggable() {
        document.querySelectorAll('a[href*="/app/"]').forEach(a => {
            if (a.classList.contains('gn-n-child-item')) return;
            if (!a.dataset.gnDraggable) {
                a.dataset.gnDraggable = 'true';
                a.setAttribute('draggable', 'true');
                a.addEventListener('dragstart', e => {
                    e.dataTransfer.setData('gn-url', a.href);
                    // Just take the text, remove the time labels we artificially got out of the way
                    const txt = Array.from(a.childNodes)
                        .filter(n => n.nodeType === Node.TEXT_NODE)
                        .map(n => n.nodeValue)
                        .join(' ').trim() || a.textContent.trim();
                    e.dataTransfer.setData('gn-title', txt);
                });
            }
        });
    }

    // Refresh everything when DOM changes 
    function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
    let chatObs = null, obsContainer = null;
    function startObserver() {
        if (chatObs) { chatObs.disconnect(); chatObs = null; }
        const c = document.querySelector('infinite-scroller.chat-history, main');
        if (!c) { setTimeout(startObserver, 1000); return; }
        obsContainer = c;
        chatObs = new MutationObserver(debounce(muts => {
            if (muts.some(m => m.type === 'childList')) {
                if (isRightOpen) { renderTOC(extractPrompts()); updateStats(); injectCopyButtons(); }
            }
        }, 400));
        chatObs.observe(c, { childList: true, subtree: true });

        // Also observe sidebar for native chat changes
        const nav = document.querySelector('nav, side-navigation, [class*="drawer"], [role="navigation"]') || document.body;
        if (nav) {
            new MutationObserver(debounce(() => {
                if (!document.getElementById('gn-native-layer')) renderNativeFolders();
                makeNativeChatsDraggable();
            }, 800)).observe(nav, { childList: true, subtree: true });
        }

        renderNativeFolders();
        if (isRightOpen) { renderTOC(extractPrompts()); injectCopyButtons(); }

        const scroller = getScroller();
        if (scroller && !scroller._gnProg) {
            scroller._gnProg = true;
            scroller.addEventListener('scroll', updateProgressBar, { passive: true });
        }
    }

    let lastURL = location.href;
    setInterval(() => {
        if (location.href !== lastURL) {
            lastURL = location.href; scrollCache = null;
            setTimeout(startObserver, 800);
        }
    }, 500);

    // Init
    startObserver();

})();
