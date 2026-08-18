# DECISIONS.md

**Track:** Part 2 — The Premium Home Page
**Project:** Nightshift — a landing page for a cron/scheduled-job monitoring product
**Live:** _(deployed URL)_ · **Repo:** _(repo URL)_

---

### 1. Why this approach over the obvious alternative I rejected?

The obvious choice was Next.js + Tailwind on Vercel. I wrote plain HTML, CSS and JavaScript instead
— no framework, no build step, no dependencies.

For one static page with no routing, no data fetching and no shared state, React contributes nothing
and costs three things that matter here. It adds a build step, which is a deployment failure mode in
exchange for no benefit. It puts a bundle between the visitor and the "wow" the brief wants in three
seconds — a hero waiting on hydration is a slower hero. And it adds scaffolding I'd have to defend
without having chosen any of it.

What follows from that: theming is CSS custom properties rather than a class-swapping library. Every
colour is a token, which is why the dark theme is genuinely complete rather than half-inverted, and
why the easter egg is a three-line override instead of a restyle.

The trade-off I accept: this doesn't scale to a multi-page marketing site. By page four I'd want
components and templating. At page one, reaching for them is solving a problem I don't have.

---

### 2. One trade-off under the time limit, and what I'd do with a real week

**The dashboard renders from a hard-coded array, not a live backend.**

Five jobs and their 30-run histories are literals in `main.js`. I spent the saved time composing
that data so it *teaches*: the broken job sits at the top with its failure at the most recent
position, and a second job visibly degrades green→amber left-to-right, which demonstrates the "late
is its own state" idea without a caption. Random data would have been faster and said nothing.

**With a real week:** make the board live — a small endpoint accepting real pings, falling back to
the static data on timeout, because a sleeping free-tier backend is worse than an honest static
board. Then real empty and error states, which is where monitoring products are won and where
landing pages usually lie by omission. Then Safari/Firefox passes and a `color-mix()` fallback.

Already done since the first pass: fonts are self-hosted, so the page makes zero third-party
requests. That surfaced something I didn't expect — Google serves the same byte-identical variable
font for every weight requested, so Inter at 400/500/600 is one 48 KB file downloaded three times.
Declaring it once with `font-weight: 100 900` cut the font payload from 250 KB to 123 KB.

---

### 3. Where I used AI tools, and what I verified or changed afterwards

<!-- REPLACE THIS SECTION WITH WHAT IS ACTUALLY TRUE FOR YOU BEFORE SUBMITTING.
     The follow-up call is explicitly built to test it. A generic answer is worse than an honest one. -->

AI was used throughout as a drafting partner: the first pass of the token structure, the markup
skeleton, and first drafts of the copy.

What I owned or corrected:

- **The concept and the copy angle** — choosing cron monitoring specifically because it can be
  *shown* rather than claimed, and making the honesty constraint a visible section rather than just
  an absence.
- **The theming cascade.** The draft defined dark mode only under `prefers-color-scheme`, so the
  toggle worked in one direction. Restructured into three layers, plus an inline pre-paint script to
  kill the theme flash.
- **The mobile dashboard.** The draft let the table scroll sideways; I rebuilt the rows as stacked
  cards with `grid-template-areas`.
- **Motion restraint** — cut reveal animations from every section to one, and justified it.
- **The Konami matcher.** A cursor-based matcher breaks on `↑ ↑ ↑ ↓ ↓ …` because the sequence has a
  repeated prefix. My own first fix was also wrong (it lands on position 1 where the answer is 2).
  Replaced with a rolling ten-key window — correct by inspection, not by argument.
- **How I test.** That bug survived a green check because the first verification pass ran against a
  browser-cached `main.js` and was describing the old code. Everything was re-measured after forcing
  a refetch. Layout claims are measured, never eyeballed — results in README §13.
