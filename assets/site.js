/* Shared helpers for AI观察站: search, dual-view rendering, stars, and directory pages */
(function () {
  const BASE = (location.hostname.endsWith('.github.io') && location.pathname.startsWith('/ai-nav/'))
    ? '/ai-nav'
    : '';
  const STARS_KEY = 'ai-tools-stars-v1';

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveHref(href) {
    const raw = String(href || '');
    if (!raw || raw.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(raw)) {
      return raw;
    }
    if (BASE && raw.startsWith('/')) {
      if (raw === BASE || raw.startsWith(BASE + '/')) return raw;
      return BASE + raw;
    }
    return raw;
  }

  function badgeClass(tone) {
    if (tone === 'ok') return 'badge badge-ok';
    if (tone === 'warn') return 'badge badge-warn';
    if (tone === 'info') return 'badge badge-info';
    if (tone === 'accent') return 'badge badge-accent';
    if (tone === 'bad') return 'badge badge-bad';
    return 'badge';
  }

  /* ===== Local Stars / Favorites ===== */
  function getStars() {
    try {
      const arr = JSON.parse(localStorage.getItem(STARS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function isStarred(id) {
    return getStars().includes(id);
  }

  function toggleStar(id) {
    const list = getStars();
    const idx = list.indexOf(id);
    let nowStarred;
    if (idx >= 0) {
      list.splice(idx, 1);
      nowStarred = false;
    } else {
      list.push(id);
      nowStarred = true;
    }
    try {
      localStorage.setItem(STARS_KEY, JSON.stringify(list));
    } catch (e) {}
    return nowStarred;
  }

  function starButtonHtml(id) {
    const active = isStarred(id);
    return `<button type="button" class="star-btn${active ? ' is-starred' : ''}" data-star="${esc(id)}" aria-label="${active ? '取消常用收藏' : '设为常用置顶'}" aria-pressed="${active ? 'true' : 'false'}" title="${active ? '取消常用置顶' : '设为常用置顶'}">${active ? '★' : '☆'}</button>`;
  }

  /* ===== Tool Card & Compact Row Renderers ===== */
  function renderToolCard(tool) {
    const badges = (tool.tags || [])
      .map(t => `<span class="${badgeClass(t.tone)}">${esc(t.label)}</span>`)
      .join('');

    const actions = (tool.actions || [])
      .map((a, idx) => {
        const ext = a.external ? ' target="_blank" rel="noopener"' : '';
        const href = resolveHref(a.href);
        if (idx === 0 && a.primary) {
          return `<a class="btn btn-primary btn-sm" href="${esc(href)}"${ext}>${esc(a.label)}</a>`;
        }
        return `<a class="card-link" href="${esc(href)}"${ext}>${esc(a.label)}${a.external ? ' ↗' : ' →'}</a>`;
      })
      .join('');

    const note = tool.note ? `<p class="card-note">${esc(tool.note)}</p>` : '';

    return `
      <article class="card" data-id="${esc(tool.id)}" data-category="${esc(tool.category)}">
        <div class="card-top">
          <div class="card-badges">${badges}</div>
          <div class="card-top-right">
            <span class="card-meta">${esc(tool.date)}</span>
            ${starButtonHtml(tool.id)}
          </div>
        </div>
        <div>
          <h3>${esc(tool.title)}</h3>
          ${tool.subtitle ? `<p class="card-meta" style="margin-top:2px;">${esc(tool.subtitle)}</p>` : ''}
        </div>
        <p>${esc(tool.summary)}</p>
        ${note}
        <div class="card-actions">${actions}</div>
      </article>
    `;
  }

  function renderToolCompactRow(tool) {
    const badges = (tool.tags || [])
      .map(t => `<span class="${badgeClass(t.tone)}">${esc(t.label)}</span>`)
      .join('');
    const primaryAction = (tool.actions || []).find(a => a.primary) || (tool.actions || [])[0];
    const quickLink = primaryAction
      ? `<a class="compact-quick btn btn-secondary btn-sm" href="${esc(resolveHref(primaryAction.href))}"${primaryAction.external ? ' target="_blank" rel="noopener"' : ''}>${esc(primaryAction.label)}${primaryAction.external ? ' ↗' : ''}</a>`
      : '';
    const actions = (tool.actions || [])
      .map((a, idx) => {
        const ext = a.external ? ' target="_blank" rel="noopener"' : '';
        const href = resolveHref(a.href);
        if (idx === 0 && a.primary) {
          return `<a class="btn btn-primary btn-sm" href="${esc(href)}"${ext}>${esc(a.label)}</a>`;
        }
        return `<a class="card-link" href="${esc(href)}"${ext}>${esc(a.label)}${a.external ? ' ↗' : ' →'}</a>`;
      })
      .join('');
    const note = tool.note ? `<p class="card-note">${esc(tool.note)}</p>` : '';
    const sub = tool.subtitle || tool.summary || '';

    return `
      <details class="compact-item" data-id="${esc(tool.id)}" data-category="${esc(tool.category)}">
        <summary class="compact-summary">
          ${starButtonHtml(tool.id)}
          <div class="compact-main">
            <div class="compact-title-row">
              <span class="compact-title">${esc(tool.title)}</span>
              <span class="badge compact-cat-badge">${esc(tool.categoryLabel || '')}</span>
            </div>
            <div class="compact-sub">${esc(sub)}</div>
          </div>
          <div class="compact-right">
            ${quickLink}
            <span class="compact-chevron" aria-hidden="true">▾</span>
          </div>
        </summary>
        <div class="compact-detail">
          <div class="card-badges" style="margin-bottom:8px;">${badges}<span class="card-meta" style="margin-left:auto;">${esc(tool.date)}</span></div>
          <p class="compact-desc">${esc(tool.summary)}</p>
          ${note}
          <div class="compact-actions">${actions}</div>
        </div>
      </details>
    `;
  }

  /* ===== Search Helpers ===== */
  function matchQuery(haystack, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    const terms = q.split(/\s+/).filter(Boolean);
    const target = String(haystack || '').toLowerCase();
    return terms.every(term => target.includes(term));
  }

  let toolsCachePromise = null;
  let siteIndexCachePromise = null;

  function loadTools() {
    if (!toolsCachePromise) {
      toolsCachePromise = fetch(resolveHref('/data/tools.json')).then(res => {
        if (!res.ok) throw new Error('无法加载工具清单');
        return res.json();
      });
    }
    return toolsCachePromise;
  }

  function loadSiteIndex() {
    if (!siteIndexCachePromise) {
      siteIndexCachePromise = fetch(resolveHref('/data/site-index.json')).then(res => {
        if (!res.ok) throw new Error('无法加载站内索引');
        return res.json();
      });
    }
    return siteIndexCachePromise;
  }

  async function loadAllSearchItems() {
    const [tools, extra] = await Promise.all([
      loadTools().catch(() => []),
      loadSiteIndex().catch(() => [])
    ]);
    const toolItems = tools.map(t => {
      const primary = (t.actions || []).find(a => a.primary) || (t.actions || [])[0];
      const href = primary ? primary.href : '/tools/';
      const isExternal = Boolean(primary && primary.external);
      return {
        id: t.id,
        type: 'tool',
        typeLabel: '工具库',
        category: t.categoryLabel || '',
        title: t.title,
        summary: t.subtitle ? `${t.subtitle} · ${t.summary}` : t.summary,
        keywords: [t.categoryLabel, t.note, ...(t.tags || []).map(x => x.label)].filter(Boolean).join(' '),
        href,
        external: isExternal,
        date: t.date || ''
      };
    });
    return toolItems.concat(extra.map(item => Object.assign({}, item, { external: false })));
  }

  function typeBadgeClass(type) {
    if (type === 'tool') return 'badge badge-accent';
    if (type === 'douyin') return 'badge badge-info';
    if (type === 'pojia') return 'badge badge-warn';
    if (type === 'blog') return 'badge badge-ok';
    return 'badge';
  }

  function renderSearchHit(item) {
    const href = resolveHref(item.href);
    const ext = item.external ? ' target="_blank" rel="noopener"' : '';
    const arrow = item.external ? '↗' : '→';
    return `
      <a class="search-hit" href="${esc(href)}"${ext}>
        <span class="${typeBadgeClass(item.type)} search-hit-type">${esc(item.typeLabel)}</span>
        <div class="search-hit-body">
          <div class="search-hit-title">${esc(item.title)}</div>
          <div class="search-hit-desc">${esc(item.summary)}</div>
        </div>
        <span class="search-hit-arrow" aria-hidden="true">${arrow}</span>
      </a>
    `;
  }

  function bindGlobalShortcut(inputEl) {
    if (!inputEl) return;
    document.addEventListener('keydown', e => {
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isTyping && !e.metaKey && !e.ctrlKey && !e.altKey)) {
        e.preventDefault();
        inputEl.focus();
        inputEl.select();
      } else if (e.key === 'Escape' && document.activeElement === inputEl) {
        if (inputEl.value) {
          inputEl.value = '';
          inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
        inputEl.blur();
      }
    });
  }

  /* ===== Directory Page Enhancer (Douyin / Pojia) ===== */
  function initDirectoryPage(opts) {
    const cfg = opts || {};
    const searchEl = document.getElementById(cfg.searchId || 'dir-search');
    const clearEl = document.getElementById(cfg.clearId || 'dir-clear');
    const pillsEl = document.getElementById(cfg.pillsId || 'dir-pills');
    const countEl = document.getElementById(cfg.countId || 'dir-count');
    const viewSwitchEl = document.getElementById(cfg.viewSwitchId || 'dir-view-switch');
    const articleEl = document.querySelector(cfg.containerSelector || '.article-wrap');
    if (!articleEl) return;

    const cards = Array.from(articleEl.querySelectorAll('section.card[data-cat]'));
    const headings = Array.from(articleEl.querySelectorAll('h2[data-cat-heading]'));
    const emptyEl = document.getElementById(cfg.emptyId || 'dir-empty');
    const lsKey = cfg.storageKey || ('ai-dir-view-' + location.pathname);

    let activeCat = 'all';
    let view = 'expand';
    try {
      const saved = localStorage.getItem(lsKey);
      if (saved === 'compact' || saved === 'expand') {
        view = saved;
      } else if (window.matchMedia && window.matchMedia('(max-width: 640px)').matches) {
        view = 'compact';
      }
    } catch (e) {
      if (window.matchMedia && window.matchMedia('(max-width: 640px)').matches) {
        view = 'compact';
      }
    }

    function applyView() {
      articleEl.classList.toggle('dir-compact', view === 'compact');
      if (viewSwitchEl) {
        viewSwitchEl.querySelectorAll('.view-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.view === view);
        });
      }
    }

    // Make cards toggle expand/collapse individually in compact mode
    cards.forEach(card => {
      const title = card.querySelector('h3');
      if (title) {
        title.classList.add('dir-card-toggle');
        title.setAttribute('role', 'button');
        title.setAttribute('tabindex', '0');
        title.setAttribute('aria-expanded', 'false');
        const toggle = () => {
          if (!articleEl.classList.contains('dir-compact')) return;
          const isOpen = card.classList.toggle('is-open');
          title.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        };
        title.addEventListener('click', toggle);
        title.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
          }
        });
      }
    });

    // Populate category pill counts
    if (pillsEl) {
      pillsEl.querySelectorAll('.pill-btn').forEach(btn => {
        const cat = btn.dataset.cat;
        const n = cat === 'all' ? cards.length : cards.filter(c => c.dataset.cat === cat).length;
        const labelSpan = btn.querySelector('.pill-count');
        if (labelSpan) labelSpan.textContent = n;
      });
    }

    function render() {
      const q = searchEl ? searchEl.value.trim() : '';
      if (clearEl) clearEl.hidden = !q;
      if (searchEl && searchEl.parentElement) searchEl.parentElement.classList.toggle('has-value', Boolean(q));

      let shown = 0;
      cards.forEach(card => {
        const catOk = activeCat === 'all' || card.dataset.cat === activeCat;
        const qOk = matchQuery(card.textContent, q);
        const visible = catOk && qOk;
        card.hidden = !visible;
        if (visible) {
          shown++;
          if (q && view === 'compact') {
            card.classList.add('is-open');
            const h3 = card.querySelector('h3');
            if (h3) h3.setAttribute('aria-expanded', 'true');
          }
        }
      });

      headings.forEach(h => {
        const cat = h.dataset.catHeading;
        const hasVisible = cards.some(c => c.dataset.cat === cat && !c.hidden);
        h.hidden = !hasVisible;
      });

      if (emptyEl) emptyEl.hidden = shown > 0;
      if (countEl) countEl.textContent = `当前显示 ${shown} / ${cards.length} 条`;
    }

    if (pillsEl) {
      pillsEl.addEventListener('click', e => {
        const btn = e.target.closest('.pill-btn');
        if (!btn) return;
        activeCat = btn.dataset.cat;
        pillsEl.querySelectorAll('.pill-btn').forEach(b => b.classList.toggle('active', b === btn));
        render();
      });
    }

    if (viewSwitchEl) {
      viewSwitchEl.addEventListener('click', e => {
        const btn = e.target.closest('.view-btn');
        if (!btn) return;
        view = btn.dataset.view;
        try { localStorage.setItem(lsKey, view); } catch (err) {}
        if (view === 'expand') {
          cards.forEach(c => c.classList.remove('is-open'));
        }
        applyView();
      });
    }

    if (searchEl) {
      searchEl.addEventListener('input', render);
      bindGlobalShortcut(searchEl);
    }

    if (clearEl && searchEl) {
      clearEl.addEventListener('click', () => {
        searchEl.value = '';
        render();
        searchEl.focus();
      });
    }

    function focusHashTarget() {
      const hash = location.hash ? location.hash.slice(1) : '';
      if (!hash) return;
      const target = document.getElementById(hash);
      if (!target || !target.classList.contains('card')) return;
      // Reset filters so the target is definitely visible
      activeCat = 'all';
      if (pillsEl) {
        pillsEl.querySelectorAll('.pill-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
      }
      if (searchEl && searchEl.value) searchEl.value = '';
      render();
      target.classList.add('is-open');
      const h3 = target.querySelector('h3');
      if (h3) h3.setAttribute('aria-expanded', 'true');
      target.classList.remove('card-highlight');
      void target.offsetWidth;
      target.classList.add('card-highlight');
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    }

    applyView();
    render();
    focusHashTarget();
    window.addEventListener('hashchange', focusHashTarget);
  }

  window.AISite = {
    BASE,
    esc,
    resolveHref,
    getStars,
    isStarred,
    toggleStar,
    matchQuery,
    renderToolCard,
    renderToolCompactRow,
    renderSearchHit,
    bindGlobalShortcut,
    initDirectoryPage,
    loadTools,
    loadSiteIndex,
    loadAllSearchItems
  };
})();
