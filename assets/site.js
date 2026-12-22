/* Shared helpers for rendering tool cards from /data/tools.json */
(function () {
  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function badgeClass(tone) {
    if (tone === 'ok') return 'badge badge-ok';
    if (tone === 'warn') return 'badge badge-warn';
    if (tone === 'info') return 'badge badge-info';
    if (tone === 'accent') return 'badge badge-accent';
    return 'badge';
  }

  function renderToolCard(tool) {
    const badges = (tool.tags || [])
      .map(t => `<span class="${badgeClass(t.tone)}">${esc(t.label)}</span>`)
      .join('');

    const actions = (tool.actions || [])
      .map((a, idx) => {
        const ext = a.external ? ' target="_blank" rel="noopener"' : '';
        if (idx === 0 && a.primary) {
          return `<a class="btn btn-primary btn-sm" href="${esc(a.href)}"${ext}>${esc(a.label)}</a>`;
        }
        return `<a class="card-link" href="${esc(a.href)}"${ext}>${esc(a.label)}${a.external ? ' ↗' : ' →'}</a>`;
      })
      .join('');

    const note = tool.note ? `<p class="card-note">${esc(tool.note)}</p>` : '';

    return `
      <article class="card" data-category="${esc(tool.category)}">
        <div class="card-top">
          <div class="card-badges">${badges}</div>
          <span class="card-meta">${esc(tool.date)}</span>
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

  window.AISite = {
    esc,
    renderToolCard,
    async loadTools() {
      const res = await fetch('/ai-nav/data/tools.json');
      if (!res.ok) throw new Error('无法加载工具清单');
      return await res.json();
    }
  };
})();
