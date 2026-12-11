# Dr Phil's Math Blog — notes for Claude

## Where the blog lives (changed 2026-12-11)

The blog is a **Cloudflare Pages** project, connected to this GitHub repo:

**https://dr-phil-s-math-blog.pages.dev/**

- Pushing to `main` publishes automatically. There is no build step,
  no `wrangler` and no config file: Cloudflare serves the files as they
  are, from the repo root.
- The old address, `dr-phil-s-math-blog.phil-003.workers.dev`, **no
  longer works**. The blog used to run as a Cloudflare Worker; it was
  moved to Pages so all of Dr Phil's sites work the same way, and the
  Worker was deleted. Never use the old address, and don't recreate the
  blog as a Worker.

## Links to lessons

A lesson's address is the folder name after the site address, e.g.
Lesson 11 is https://dr-phil-s-math-blog.pages.dev/tour/11-modular-forms/
and the tools are under `/tools/<name>/`.

- Dr Phil posts each new lesson to a WhatsApp group. Any link written
  for him to share must use the **pages.dev** address above.
- Inside the blog, keep links between pages relative (no site address),
  so they keep working wherever the blog is hosted.

## After pushing a lesson

Check the new page opens at its pages.dev address before telling Dr Phil
it's live (allow a minute for Cloudflare to deploy).
