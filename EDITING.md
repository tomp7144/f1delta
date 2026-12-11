# Talk-to-edit: how Claude changes f1delta from Tom's words

Tom runs f1delta by talking to Claude (voice calls or chat). He gives ideas and answers; Claude does all the typing, building, checking and pushing. He should never need to open a terminal, click through GitHub or drag files. This file is the playbook a fresh Claude session follows. Read `CLAUDE.md` and `briefs/00-standing-conventions.md` first; they still apply.

## 1. Get set up (each new session)

1. Attach the repo `tomp7144/f1delta` (it is private), clone it, work on a `claude/<topic>` branch.
2. `npm ci` then `npm run build` to confirm the site builds before you change anything.
3. `git pull --rebase origin main` often. The bake cron commits to `main` on race weekends and Wednesdays.

## 2. Sort the request

| What Tom asks for | What you do |
|---|---|
| A fix (something broken, wrong, stale, a typo, a label) | Tom said on Nov 30, 2026 that f1delta fixes may go straight to `main`. Fix it, build, push to `main`, tell him in one line what changed. |
| A feature (new section, new page type, layout change, anything he hasn't seen) | Build it on a `claude/<topic>` branch, build and check it, describe it to him in plain words (and send screenshots if a browser is available), and merge to `main` only after his yes. |
| A new infographic | Follow section 4. It is a feature the first time he sees it, so it waits for his yes. |
| Anything touching Pro, payments, Stripe or `PRO-DISABLED` | Don't. Tell him it needs a separate decision. |

On a call, Tom can't read a diff. "Reviewing the diff" means you tell him what will change on the site, in plain words, and he says yes. Keep that description honest and complete: every page that changes, and anything that could break.

## 3. Ship it

1. `npm run build` must pass. Spot-check the built HTML in `dist/` for the page you changed.
2. Scoped `git add` with named paths only (never `-A`; it sweeps in the cron's `public/latest-race.json`).
3. Push. A push to `main` deploys on Netlify (project `f1delta-app`) and is live in a few minutes. Netlify build credits are limited, so batch changes into one push where you can.
4. `claude/*` branches never build on Netlify (see `ignore` in `netlify.toml`). Previews are checked locally, not with Netlify branch deploys.
5. If the push is rejected with "fetch first", it's the cron: `git pull --rebase origin main`, then push again.

## 4. Make a new infographic

The homepage "Infographic" tile shows the first entry in `data/infographics/index.json`. Every infographic also gets its own page at `/infographics/<slug>`, and `/infographics` lists them all.

1. **Idea.** From Tom ("I wonder if…"), or propose one from the last race or from F1DB. The question should have a clear answer the data can show in one picture.
2. **Data.** Add a block to `derive-infographics.mjs` that reads `data/f1db/` and writes `data/infographics/<slug>.json`. All numbers come from F1DB. Anything editorial (like the list of rule-change years) sits at the top of the block, labelled, so Tom can correct it.
3. **Drawing.** Reuse an existing drawing if it fits; otherwise add `src/components/infographics/<Name>.astro` with a `compact` mode (homepage strip) and a full mode (its page), and add one line for it in `Infographic.astro`. Match the design system in `CLAUDE.md`: light, dense, tabular mono numbers, red only for accent, gold tint for record rows, team colours only as small dots.
4. **List it.** Add an entry at the top of `data/infographics/index.json` (`slug`, `kind`, `title`, `dek`, `published`, `terms`). The top entry is the one on the homepage.
5. **Search.** Run `node derive-search.mjs` so the new page is searchable (rule S1). If the rest of the index has drifted, only keep the new infographic entries in `public/search-index.json` unless Tom asked for a full refresh.
6. **Check and preview.** Build, check the homepage tile and the new page at phone width, then tell Tom the headline finding and what the picture shows.
7. **Publish on his yes.** Set `published` to that day, merge to `main`, push.

Every claim in the title, dek or takeaway must come from the computed data, not from memory (rule D1). If the data says something different from what Tom expected, tell him; that is usually the more interesting post.

### Cadence

One new infographic every couple of weeks in the off-season, and one after a race weekend when the race gives a good question. The older ones stay on `/infographics`.

### Idea list (Tom's own, from earlier chats)

- Do rule changes create dynasties? (published first)
- Team orders: how often a teammate gave way, and whether it ever decided a title
- Reset-year winners: who wins the first season of new rules, and does it last
