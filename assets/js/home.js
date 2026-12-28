(() => {
  const feed = document.getElementById('latest');
  const path = document.getElementById('reading-path');
  if (path?.showModal) {
    const open = document.querySelector('[aria-controls="reading-path"]');
    open.hidden = false;
    open.addEventListener('click', () => path.showModal());
    path.addEventListener('click', event => {
      if (event.target === path || event.target.closest('a')) path.close();
    });
  }
  const replay = document.getElementById('moon-chart-replay');
  if (replay) {
    replay.hidden = false;
    replay.addEventListener('click', () => {
      document.querySelector('.moon-rise').getAnimations().forEach(animation => {
        animation.currentTime = 0;
        animation.play();
      });
    });
  }

  const views = feed.querySelector('.view-switch');
  function setView(view) {
    feed.dataset.view = view === 'list' ? 'list' : 'grid';
    views.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', button.dataset.view === feed.dataset.view);
    });
  }
  views.hidden = false;
  try { setView(localStorage.getItem('post-view')); } catch (_) { setView('grid'); }
  views.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    setView(button.dataset.view);
    try { localStorage.setItem('post-view', feed.dataset.view); } catch (_) {}
  });

  const filters = document.getElementById('filter-chips');
  const [all, ...categories] = filters.querySelectorAll('button');
  const paged = document.getElementById('paginated-posts');
  const grid = document.getElementById('category-post-grid');
  const input = document.getElementById('home-search-input');
  const hint = document.getElementById('home-search-hint');
  const clear = document.getElementById('home-search-clear');
  // 同一份模板用于分类和搜索，图片实际展示时才加载。不依赖文章必须有分类。
  const cards = new Map();
  for (const card of document.getElementById('all-posts').content.children) {
    cards.set(card.getAttribute('href'), {card, categories: JSON.parse(card.dataset.categories)});
  }
  categories.sort((a, b) => b.dataset.count - a.dataset.count);
  filters.append(...categories);
  filters.hidden = false;
  input.parentElement.hidden = false;
  let selected;
  function readFilters() {
    const params = new URLSearchParams(location.search);
    const category = categories.find(b => b.dataset.category === params.get('category')) || all;
    const query = (params.get('q') || '').slice(0, input.maxLength);
    if (selected === category && input.value.trim() === query) return;
    selected = category;
    input.value = query;
    render();
  }

  // 退回搜索页时，浏览器可能先恢复滚动，再收到搜索索引。临时留出原列表的高度。
  grid.addEventListener('click', event => {
    if (!input.value.trim() || !event.target.closest('a') || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const results = { search: location.search, width: grid.clientWidth, height: grid.offsetHeight, view: feed.dataset.view };
    try { history.replaceState({...history.state, results}, ''); } catch (_) {}
  });

  function score(post, terms) {
    const fields = [post.title, cards.get(post.url).categories.join(' '), post.description, post.content].map(s => s.toLowerCase());
    let points = 0;
    for (const term of terms) {
      const field = fields.findIndex(s => s.includes(term));
      if (field === -1) return 0;
      points += [12, 6, 4, 1][field];
    }
    return points;
  }
  function highlight(element, text, pattern) {
    const segments = text.split(pattern);
    element.replaceChildren(...segments.map((segment, i) => {
      if (i % 2 === 0) return segment;
      const mark = document.createElement('mark');
      mark.textContent = segment;
      return mark;
    }));
  }
  function resultCard(post, pattern) {
    const card = cards.get(post.url).card.cloneNode(true);
    highlight(card.querySelector('h3'), post.title, pattern);
    const at = post.content.search(pattern);
    const start = Math.max(0, at - 18);
    const snippet = at < 0 ? post.description : (start ? '…' : '') + post.content.slice(start, start + 120);
    highlight(card.querySelector('p'), snippet, pattern);
    return card;
  }

  // 所有输入共用一次延迟加载；过期请求不能覆盖新搜索、分类或清空操作。
  let index, revision = 0;
  async function render() {
    const version = ++revision;
    const query = input.value.trim();
    const category = selected.dataset.category;
    const url = new URL(location.href);
    for (const [key, value] of [['q', query], ['category', category]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    // 浏览器可能限制高频历史更新。保存查询失败不应阻断本地筛选。
    if (url.href !== location.href) {
      try { history.replaceState(history.state, '', url); } catch (_) {}
    }
    for (const b of [all, ...categories]) b.setAttribute('aria-pressed', b === selected);
    const bounds = selected.getBoundingClientRect();
    if (bounds.left < 0 || bounds.right > window.innerWidth) {
      filters.scrollLeft += bounds.left - (window.innerWidth - bounds.width) / 2;
    }
    clear.hidden = !input.value;
    paged.hidden = !!(query || category);
    grid.hidden = !paged.hidden;
    grid.style.minHeight = '';
    grid.replaceChildren();
    hint.textContent = '';
    if (!query) {
      if (category) {
        for (const item of cards.values()) {
          if (item.categories.includes(category)) grid.append(item.card.cloneNode(true));
        }
      }
      return;
    }
    const saved = history.state?.results;
    if (version === 1 && saved?.search === location.search && saved.width === grid.clientWidth && saved.view === feed.dataset.view) {
      grid.style.minHeight = saved.height + 'px';
    }
    hint.textContent = '正在搜索…';
    if (!index) {
      index = fetch(feed.dataset.index).then(response => {
        if (!response.ok) throw new Error(response.statusText);
        return response.json();
      }).then(posts => {
        const valid = Array.isArray(posts) && posts.every(post => post &&
          ['url', 'title', 'description', 'content'].every(key => typeof post[key] === 'string'));
        if (!valid) throw new Error('搜索索引格式异常');
        return posts;
      }).catch(error => { index = null; throw error; });
    }
    let posts;
    try { posts = await index; } catch (_) {
      if (version !== revision) return;
      grid.style.minHeight = '';
      hint.textContent = '未能加载搜索索引。';
      const retry = document.createElement('button');
      retry.textContent = '重试';
      retry.onclick = render;
      hint.append(retry);
      return;
    }
    if (version !== revision) return;
    grid.style.minHeight = '';
    const terms = query.toLowerCase().split(/\s+/);
    const pattern = new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig');
    const matches = posts.filter(p => cards.has(p.url) && (!category || cards.get(p.url).categories.includes(category)))
      .map(post => ({post, score: score(post, terms)})).filter(item => item.score)
      .sort((a, b) => b.score - a.score);
    hint.textContent = matches.length ? `找到 ${matches.length} 篇文章` : '没找到匹配的文章，换个关键词或分类试试。';
    grid.append(...matches.map(({post}) => resultCard(post, pattern)));
  }
  filters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    selected = button;
    render();
  });
  input.addEventListener('input', render);
  clear.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || path?.open || event.target === input) return;
    event.preventDefault();
    input.focus();
  });
  window.addEventListener('popstate', readFilters);
  readFilters();
})();
