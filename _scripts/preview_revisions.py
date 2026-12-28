"""用同名修订稿临时替换旧文。仅在回环地址提供静态预览。"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import subprocess
import tempfile


ROOT = Path(__file__).resolve().parents[1]


def build(work):
    src = work / 'source'
    src.mkdir()
    for name in ('_posts', '_includes', '_layouts', '_data', '_sass', 'assets'):
        shutil.copytree(ROOT / name, src / name)
    for name in ('_config.yml', 'index.html', '404.html', 'about.md', 'archive.html',
                 'guestbook.html', 'tags.html', 'search.json'):
        shutil.copyfile(ROOT / name, src / name)

    count = 0
    for draft in sorted((ROOT / '_drafts').glob('*.md')):
        targets = list((src / '_posts').glob('????-??-??-' + draft.name))
        if len(targets) > 1:
            raise SystemExit(f'{draft.name} 对应多篇旧文，已停止。')
        if targets:
            shutil.copyfile(draft, targets[0])
            count += 1
    if not count:
        raise SystemExit('没有同名修订稿。新文章草稿不参与本次预览。')

    # 只替换临时副本，不加载真实评论服务。
    (src / '_includes/comments.html').write_text(
        '<section id="comments" class="comments">本地预览不连接评论服务。</section>',
        encoding='utf-8')
    bundle = shutil.which('bundle') or shutil.which('bundle3.2')
    if not bundle:
        raise SystemExit('请先安装 Bundler 并安装 Gemfile 依赖。')
    env = os.environ.copy()
    env.setdefault('BUNDLE_GEMFILE', str(ROOT / 'Gemfile'))
    env.setdefault('PAGES_REPO_NWO', 'zeng417/zeng417.github.io')
    dest = work / 'site'
    subprocess.run([bundle, 'exec', 'jekyll', 'build', '--destination', str(dest)],
                   cwd=src, env=env, check=True)
    print(f'已在临时目录载入 {count} 篇修订稿。', flush=True)
    return dest


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='blog-preview-') as tmp:
        site = build(Path(tmp))
        handler = partial(SimpleHTTPRequestHandler, directory=str(site))
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            print(f'http://127.0.0.1:{server.server_port}/ （Ctrl+C 退出）', flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
