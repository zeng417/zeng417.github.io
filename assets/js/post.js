(() => {
  const content = document.getElementById('post-content');
  const toc = document.getElementById('post-toc');
  const nav = document.getElementById('post-toc-nav');
  const progress = document.getElementById('reading-progress-bar');
  const label = document.getElementById('progress-label');
  const header = document.querySelector('.navbar');
  const headings = [...content.querySelectorAll('h2, h3')];
  const links = headings.map((heading, i) => {
    if (!heading.id) heading.id = 'section-' + i;
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.textContent;
    link.className = 'toc-' + heading.localName;
    nav.append(link);
    const anchor = document.createElement('a');
    anchor.className = 'heading-anchor';
    anchor.href = link.href;
    anchor.textContent = '#';
    anchor.setAttribute('aria-label', '本小节链接');
    heading.append(anchor);
    return link;
  });
  if (links.length) {
    toc.hidden = false;
    document.querySelector('.toc-toggle').hidden = false;
  }

  let active;
  let pending = false;
  function updateReading() {
    pending = false;
    const rect = content.getBoundingClientRect();
    const start = header.offsetHeight + 18;
    const distance = Math.max(1, rect.height - window.innerHeight + start);
    const value = Math.min(100, Math.max(0, Math.round((start - rect.top) * 100 / distance))) + '%';
    progress.style.width = value;
    label.textContent = value;
    let index = 0;
    while (index + 1 < headings.length && headings[index + 1].getBoundingClientRect().top <= start) index++;
    // 大屏上末节可能无法滚到顶栏。到底后优先尊重刚点选的可见锚点。
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1) {
      const target = headings.indexOf(content.querySelector(':target'));
      index = target >= index && headings[target].getBoundingClientRect().top >= start - 3
        ? target : headings.length - 1;
    }
    const current = links[index];
    if (!current || current === active) return;
    active?.removeAttribute('aria-current');
    active = current;
    active.setAttribute('aria-current', 'location');
    // 只移动目录内部滚动条，避免阅读位置被拽走。
    const item = active.getBoundingClientRect();
    const box = nav.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) {
      nav.scrollTop += item.top - box.top - box.height / 3;
    }
  }
  function scheduleUpdate() {
    if (!pending) requestAnimationFrame(updateReading);
    pending = true;
  }
  window.addEventListener('scroll', scheduleUpdate, {passive: true});
  window.addEventListener('resize', scheduleUpdate);
  window.addEventListener('load', scheduleUpdate);
  window.addEventListener('hashchange', scheduleUpdate);

  // 工具条放在 pre 外面，长行滚动时复制按钮仍可用，且不混入代码。
  content.querySelectorAll('pre').forEach(pre => {
    const code = pre.querySelector('code') || pre;
    const scope = pre.closest('[class*="language-"]') || code;
    const lang = scope.className.match(/language-([\w+#-]+)/)?.[1];
    const toolbar = document.createElement('div');
    toolbar.className = 'code-toolbar';
    toolbar.textContent = lang && lang !== 'plaintext' ? lang : 'text';
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-live', 'polite');
    button.textContent = '复制';
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = '已复制';
      } catch (_) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = '已选中，请手动复制';
      }
      setTimeout(() => { button.textContent = '复制'; }, 1800);
    });
    toolbar.append(button);
    pre.before(toolbar);
  });

  content.querySelectorAll('img').forEach(img => {
    if (img.closest('a')) return;
    img.loading = 'lazy';
    img.addEventListener('click', () => {
      const overlay = document.createElement('dialog');
      overlay.className = 'img-lightbox';
      const big = new Image();
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      overlay.append(big);
      overlay.addEventListener('click', () => overlay.close());
      overlay.addEventListener('close', () => overlay.remove());
      document.body.append(overlay);
      overlay.showModal();
    });
  });
  updateReading();
})();
