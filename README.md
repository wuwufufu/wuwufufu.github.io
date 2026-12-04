# Haoran Zhang

An English personal website with Home, About, Publications, and Blog pages. Adapted from the MIT-licensed [Fourfold theme](https://github.com/Liyuk/astro-fourfold).

## Local development

With Node.js 24 installed, run:

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check and build the static site into `dist`. Run `npm run preview` to inspect that build.

## Blog posts

Create a Markdown file in `src/content/blog`, using its filename as the URL slug. The blog lists published posts by date, newest first.

```markdown
---
title: Your post title
date: 2026-12-04
description: An optional summary for the blog index.
cover:
  src: /images/blog/your-post.webp
  alt: A short description of the cover image.
draft: true
---

Write the post here.
```

Put cover images in `public/images/blog` and use the path shown in the example. The `cover` field is optional. Set `draft: false` to publish the post.

## Publishing

For GitHub Pages, set the repository’s Pages source to **GitHub Actions**. The included workflow deploys on pushes to `main` and chooses the base path from the repository name. A repository named `wuwufufu.github.io` serves the root address, while a project repository serves its own subpath.

For Vercel, import the repository using the **Astro** preset. Set `SITE_URL` to the public site origin if using a canonical domain other than the Vercel production hostname. `BASE_PATH` defaults to `/`.

## Existing CV attachments

The nine attachments linked from the distributed CV are stored in `public/docs`. Keep their file names and paths so the existing links continue to work.
