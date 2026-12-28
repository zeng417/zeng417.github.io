(() => {
  const header = document.querySelector('.navbar');
  const theme = header.querySelector('.theme-toggle');
  const root = document.documentElement;
  const isDark = () => root.dataset.theme === 'dark';
  theme.hidden = false;
  theme.setAttribute('aria-pressed', isDark());
  theme.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    theme.setAttribute('aria-pressed', isDark());
    try { localStorage.setItem('theme', root.dataset.theme); } catch (_) {}
    // 分享链接可能指定初始主题，手动切换后刷新应以新选择为准。
    const url = new URL(location.href);
    if (url.searchParams.has('theme')) {
      url.searchParams.set('theme', root.dataset.theme);
      try { history.replaceState(history.state, '', url); } catch (_) {}
    }
    syncComments();
  });
  function syncComments() {
    const comments = document.querySelector('iframe.giscus-frame');
    comments?.contentWindow.postMessage({ giscus: { setConfig: { theme: isDark() ? 'dark' : 'light' } } }, 'https://giscus.app');
  }
  document.addEventListener('load', event => {
    if (event.target.matches?.('iframe.giscus-frame')) syncComments();
  }, true);

  if (document.body.classList.contains('front')) {
    const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  // 移动端菜单与目录共享开关规则，同时只展开一个。
  header.classList.add('enhanced');
  header.querySelector('.menu-toggle').hidden = false;
  let current;
  function closeMenu() {
    if (!current) return;
    current.panel.classList.remove('open');
    current.button.setAttribute('aria-expanded', 'false');
    current = null;
  }
  window.addEventListener('resize', () => {
    if (current && !current.button.getClientRects().length) closeMenu();
  });
  header.querySelectorAll('[aria-controls]').forEach(button => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
      const wasOpen = current?.button === button;
      closeMenu();
      if (wasOpen) return;
      current = {button, panel};
      button.setAttribute('aria-expanded', 'true');
      panel.classList.add('open');
      const link = panel.querySelector('[aria-current]') || panel.querySelector('a');
      link?.focus({preventScroll: true});
      if (link?.parentElement.scrollHeight > link?.parentElement.clientHeight) {
        link.parentElement.scrollTop = link.offsetTop - link.parentElement.offsetTop - 60;
      }
    });
  });
  document.addEventListener('click', event => {
    if (current && !current.button.contains(event.target) &&
        (!current.panel.contains(event.target) || event.target.closest('a'))) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && current) {
      current.button.focus();
      closeMenu();
    }
  });
  document.addEventListener('focusin', event => {
    if (current && !current.panel.contains(event.target) && current.button !== event.target) closeMenu();
  });
})();
