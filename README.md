# 我的学习Vlog

基于 Jekyll + GitHub Pages 的个人博客。

## 本地预览

需要先安装 Ruby 和 Jekyll，详见 [jekyllrb.com](https://jekyllrb.com/)。

```bash
bundle install
bundle exec jekyll serve
```

访问 http://127.0.0.1:4000 预览。

## 写文章

在 `_posts` 目录下新建文件，命名格式 `YYYY-MM-DD-标题.md`。

首页卡片使用每篇文章独立的封面：可以在 `_data/post_covers.yml` 以文章的 URL 末段为键配置 `image` 和 `label`，也可以在文章 front matter 中用 `image` 指定封面（同时用于文章页）。没有配置时不显示通用封面，以免多篇文章看起来一样。

可在 `_data/related_posts.yml` 为指定文章配置最多三篇「相关阅读」。键和列表项都使用文章链接的 URL 末段，不含前后的斜杠；未配置的文章不显示推荐。

## 部署到 GitHub Pages

1. 在 GitHub 创建仓库，名称为 `zeng417.github.io`
2. 修改 `_config.yml` 中的 `url` 为你的实际地址
3. 推送代码：

```bash
git init
git add .
git commit -m "初始化博客"
git remote add origin https://github.com/zeng417/zeng417.github.io.git
git push -u origin main
```

4. 在仓库 Settings → Pages → Source 选择 main 分支
5. 等待几分钟，访问 https://zeng417.github.io

## 目录结构

```
├── _config.yml        # 站点配置
├── Gemfile            # Ruby 依赖
├── index.html         # 首页
├── about.md           # 关于页面
├── _posts/            # 博客文章
├── _layouts/          # 页面布局
├── _includes/         # 可复用组件
├── _sass/             # 样式变量
└── assets/css/        # 样式文件
```
