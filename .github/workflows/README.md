# Nightshift

**A landing page for a monitoring product that watches your scheduled jobs and tells you when one doesn't run.**

Submission for the Acdyon Technologies Frontend Challenge — **Part 2, The Premium Home Page**.

- **Live URL:** _(add after deploying — see [Deployment](#9-deployment))_
- **Stack:** hand-written HTML, CSS and JavaScript. No framework, no build step, no dependencies.
- **Decisions write-up:** [`DECISIONS.md`](./DECISIONS.md)

---

## Table of contents

1. [The product, and why this one](#1-the-product-and-why-this-one)
2. [What's on the page](#2-whats-on-the-page)
3. [Tech choices, and the reasoning](#3-tech-choices-and-the-reasoning)
4. [Project structure](#4-project-structure)
5. [How each part actually works](#5-how-each-part-actually-works)
6. [The design system](#6-the-design-system)
7. [Responsive behaviour](#7-responsive-behaviour)
8. [Accessibility](#8-accessibility)
9. [Deployment](#9-deployment)
10. [Running it locally](#10-running-it-locally)
11. [The honesty constraint, and how it shaped the copy](#11-the-honesty-constraint-and-how-it-shaped-the-copy)
12. [The easter egg](#12-the-easter-egg)
13. [What I verified, and how](#13-what-i-verified-and-how)
14. [Known limitations](#14-known-limitations)

---

## 1. The product, and why this one

Nightshift is an invented but deliberately plausible product: **monitoring for cron jobs and
scheduled tasks**. The premise is a real operational failure mode — an error tracker like Sentry
catches the job that *crashes*, but nothing catches the job that **quietly never started**. The
cron line someone deleted in a config refactor. The worker that died during a deploy and never
came back. The queue that stopped draining at 2 AM on a Saturday. Those failures are silent by
definition, and you usually learn about them from a customer.

The category is real (Healthchecks.io, Cronitor and Better Stack all sell versions of it), which
matters for two reasons:

- The brief allows an invented product but asks for a **believable pitch**. A real category with a
  real pain point is far easier to write honest, specific copy for than something imaginary.
- It gives me something concrete to **show** rather than claim. A monitoring product's entire value
  is legible in one screen: a list of jobs, their recent run history, and one row that's wrong.
  That made it the right choice for the brief's "show the product, not just claims about it"
  requirement.

The name and the visual direction follow from the premise — these are the jobs that run while
you're asleep, so the page is designed dark-first with a nocturnal indigo accent.

---

## 2. What's on the page

| Section | What it does | Brief requirement it answers |
|---|---|---|
| **Hero** | Value prop in one line, a serif counter-line, one primary CTA plus a soft secondary | "Hero with a clear value prop and one strong call to action" |
| **Product** | A working dashboard built from real DOM — 5 jobs, 150 run bars, one job broken and called out in an alert bar | "At least one section that shows the product" |
| **Pillars** | Three short claims that explain the model (absence is the signal / late is its own state / actionable alerts) | Supporting context |
| **How it works** | Three steps plus a real shell snippet showing the two-line integration | Credibility — the integration is concrete, not hand-waved |
| **Where we are** | Explicitly states there are no logos, testimonials or user counts, and why | "No fabricated testimonials, fake user counts, or fake logos" |
| **CTA** | Closing call to action, tied back to the hero's premise | Conversion close |
| **Footer** | Brand, plus a plain statement that this is a concept product for a challenge | Honesty |

The single piece of motion on the page is the **run-history bars animating in** when the dashboard
scrolls into view, with a slow pulse left on the one failed bar. That is deliberate and is discussed
in [§5.3](#53-the-one-animation).

---

## 3. Tech choices, and the reasoning

**Plain HTML + CSS + JS, no framework.**

The obvious alternative was Next.js or Vite + React, which is what most submissions to a prompt like
this will use. I rejected it because for a single static page with no routing, no data fetching and
no shared state, React buys nothing and costs three things that matter here:

1. **A build step**, which is a deployment failure mode for zero benefit on one page.
2. **Bundle weight** — a hero that has to wait for hydration to become interactive is a worse
   first-3-seconds experience than one that is interactive when the HTML lands.
3. **Explainability.** The brief says AI tools are allowed but that I must defend every line in the
   follow-up call. Three hand-written files with no generated scaffolding, no `node_modules`, and no
   framework conventions I'd have to justify is the most honest version of that.

| Concern | Choice | Why |
|---|---|---|
| Markup | Semantic HTML5 | Sections, headings, lists and `<figure>` used for what they mean, not as div replacements |
| Styling | One stylesheet, CSS custom properties | Theming needs a token layer; a preprocessor would add a build step for variables CSS already has natively |
| Layout | CSS Grid + Flexbox | Grid for the dashboard rows and card sections, Flex for one-dimensional runs |
| Behaviour | Vanilla JS in one IIFE | ~200 lines total; a framework would be more code than the code |
| Fonts | Inter, Instrument Serif, JetBrains Mono — **self-hosted woff2** | Three faces with distinct jobs — UI, editorial accent, monospace data — see [§6](#6-the-design-system) |
| Icons | Inline SVG | No icon library, no extra request, and they inherit `currentColor` so they theme for free |
| Dependencies | **None** | `package.json` isn't needed and isn't present |

**Total page weight:** three text files, four font files (123 KB), and one PNG that only social
scrapers ever fetch. **Zero third-party requests** — verified by reading the browser's resource
timings after load, not assumed. The favicon is an inline SVG data URI, and every graphic on the
page itself is SVG or CSS.

---

## 4. Project structure

```
nightshift/
├── index.html      # All markup. One file, ~330 lines, section-commented.
├── styles.css      # All styling. Token-first, organised in 15 numbered sections.
├── main.js         # All behaviour. One IIFE, 8 numbered concerns.
├── og.png          # 1200×630 social card (see §6.1).
├── fonts/          # Self-hosted woff2, latin subset. 4 files, 123 KB total.
│   ├── inter-variable.woff2
│   ├── jetbrains-mono-variable.woff2
│   ├── instrument-serif-regular.woff2
│   └── instrument-serif-italic.woff2
├── README.md       # This file.
└── DECISIONS.md    # The 1-page write-up the brief asks for.
```

Three files is a deliberate choice, not laziness. Splitting a single landing page across a
components directory adds indirection that a reviewer has to navigate without making anything
easier to change. Instead, each file is internally sectioned with numbered comment banners so any
part is findable in one search.

---

## 5. How each part actually works

### 5.1 Theming (light / dark)

The brief says dark mode is all-or-nothing, so both themes are fully designed — every colour on the
page is a token, and there is no hard-coded hex outside the token blocks.

Three layers, in this order:

1. **`:root`** defines the complete **light** palette. This is the base — every token has a value
   here, so nothing can be undefined.
2. **`@media (prefers-color-scheme: dark)`**, scoped to `:root:not([data-theme="light"])`,
   redefines only the colour tokens. The `:not()` is what lets an explicit *light* choice beat a
   dark OS setting.
3. **`:root[data-theme="dark"]`** redefines them again, so an explicit *dark* choice beats a light
   OS setting.

Without all three, the toggle only works in one direction. That's the usual bug in hand-rolled
theme switchers.

**No flash of the wrong theme.** A small inline script in `<head>` — before any CSS paints — reads
`localStorage` and stamps `data-theme` on `<html>`. It's inline and blocking on purpose: deferring
it to `main.js` would mean the browser paints the default theme first, then repaints.

```js
(function () {
  try {
    var saved = localStorage.getItem('nightshift-theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch (e) {}
})();
```

The `try/catch` matters: `localStorage` throws in Safari private mode and in sandboxed iframes, and
an uncaught throw here would block the rest of the page.

If the user has never touched the toggle, no `data-theme` attribute is set at all and the OS
preference wins — the site follows the system until the user overrides it, and the override persists.

### 5.2 The dashboard

This is the "show the product" section, and it is **real DOM** — every bar is an element you can
inspect, not an image or an embedded mockup.

Run history is encoded as a 30-character string per job, oldest run first:

```js
{
  name: 'warehouse-sync',
  cron: '0 2 * * *',
  p50:  '11m 04s',
  status: 'fail',
  runs: 'ooooooooooooooooooooowwwooooof'   // o = completed, w = late, f = never started
}
```

`renderBars()` walks the string and emits one `<span class="bar">` per character, mapping the
character to a modifier class. Five jobs × 30 runs = **150 elements**, generated from five readable
lines of data instead of 150 lines of hand-written markup. Getting that data out of the markup is
what makes the story editable — changing which job fails is a one-character edit.

Each bar carries two CSS custom properties, `--i` (its index in the row) and `--row` (which row it's
in), which the stylesheet uses to compute the animation delay. The stagger is expressed in CSS, not
in JS timers:

```css
.is-visible .bar {
  animation: bar-rise 520ms var(--ease) forwards;
  animation-delay: calc(var(--i) * 14ms + var(--row) * 90ms);
}
```

The whole strip gets `role="img"` and an `aria-label` summarising it, so a screen reader hears
"Last 30 runs of warehouse-sync: no run" instead of 30 unlabelled spans.

**The content is composed, not random.** `warehouse-sync` is at the top with a red bar at the far
right (most recent run missing), and the alert bar above the table explains it in specific terms —
expected time, alert time, grace window. `search-reindex` is amber and visibly *degrading* toward
the right, which demonstrates the "late is a state" pillar without a caption. A random-noise
dashboard would have been faster to write and would have said nothing.

### 5.3 The one animation

The brief asks for "a motion or micro-interaction that earns its keep — not five of them," so the
page has exactly one: the run bars rise from a flat line to full height when the dashboard first
scrolls into view, staggered left-to-right and top-to-bottom.

It earns its keep because of what it does to the eye. The stagger sweeps attention across the strip
in the direction of time, and the animation ends with the failed bar still pulsing — so the motion
delivers the reader to the one thing the product exists to find. A fade-up on every section would
have been five animations that each said nothing.

Implementation notes:

- One `IntersectionObserver` at `threshold: 0.18`, and it **unobserves each target after firing**.
  A reveal that replays every time you scroll past is a distraction, not a feature.
- If `IntersectionObserver` is missing, everything is marked visible immediately — the fallback is
  the content, never a blank section.
- `prefers-reduced-motion: reduce` is honoured in two places: the observer skips straight to the
  visible state, and the CSS sets bars to full height with no animation. Belt and braces, because
  the CSS rule alone would still leave the transition on the container.

Hover states on buttons, rows and cards are also present, but those are baseline affordances, not
the "one motion" — the distinction being that they respond to intent rather than playing on their own.

### 5.4 Sticky header

The nav is `position: sticky` with a translucent background and `backdrop-filter`. Its bottom border
is transparent at the top of the page and fades in once you scroll past 8px, so the header only
separates itself from the content when there *is* content behind it.

The scroll listener is `{ passive: true }` and rAF-throttled with a `ticking` flag, so it can't
queue more than one layout read per frame.

### 5.5 The easter egg

See [§12](#12-the-easter-egg).

---

## 6. The design system

Everything is tokens, defined once at the top of `styles.css`.

**Type — three faces, three jobs.**

| Face | Used for | Why |
|---|---|---|
| **Inter** | All UI text, headings, body | Neutral, excellent at small sizes, tight letter-spacing at display sizes |
| **Instrument Serif** *(italic)* | The hero's second line, the honesty heading, the CTA subhead | One editorial voice against the UI voice. Used three times total — a serif that appears everywhere stops being an accent |
| **JetBrains Mono** | Job names, cron expressions, durations, code block | Machine data should look like machine data. Cron expressions are unreadable in a proportional face |

Headings use progressively tighter negative letter-spacing as they get larger (`-0.035em` at hero
size), which is the main thing that separates typography that looks *set* from typography that looks
*default*.

**Spacing** is a 4px-based scale (`--s1` through `--s9`). Section padding uses `clamp()` so vertical
rhythm compresses on small screens instead of stepping at a breakpoint.

**Colour.** A single indigo accent (`#5b4be0` light / `#8b7cff` dark), plus three semantic status
colours (ok / warn / fail) that carry real meaning in the dashboard rather than being decoration.
Status colours are never the only signal — every badge pairs its colour with a text label, so the
dashboard is readable with any form of colour blindness.

Translucent fills are built with `color-mix(in srgb, var(--fail) 12%, transparent)` rather than
hard-coded rgba, so a token change propagates to every tint derived from it.

**Font loading.** All three families are self-hosted from `fonts/`, latin subset only, declared in
`styles.css` §0. There is no Google Fonts request, which removes a render-blocking dependency on a
third-party origin and stops the page leaking visitor IPs to one.

Two details worth knowing about, because they're the kind of thing an interviewer asks:

- **Inter and JetBrains Mono are variable fonts.** Google serves the *byte-identical file* for every
  weight you request — I downloaded Inter at 400, 500 and 600 and all three were the same 48 KB,
  same MD5. So each family is stored once and declared with a weight *range*
  (`font-weight: 100 900`) instead of shipping the same bytes three times. That alone halved the
  font payload, 250 KB → 123 KB.
- **Instrument Serif is not variable**, so upright and italic are two real files. Synthesising an
  italic by slanting the roman is visibly wrong on a serif — the letterforms genuinely differ, not
  just the angle — and the italic is doing real editorial work in the hero.

`font-display: swap` on every face, so text paints in the fallback immediately and swaps when the
face arrives. Nothing is ever invisible. The two faces used above the fold are `<link rel="preload">`ed
so they're fetched in parallel with the stylesheet rather than after it finishes parsing.

### 6.1 The social card

`og.png` is a 1200×630 card, generated rather than screenshotted, so it can be regenerated when the
copy changes. It reuses the page's own palette and the run-history strip as its main visual — the
same 30 bars, drifting amber, ending in one red. Someone who has seen the card recognises the
product the moment the page loads.

Full Open Graph and `twitter:card` tags are present, including `og:image:alt` describing the strip
for anyone reading the card through a screen reader.

> **After deploying:** change `og:image` and `og:url` to absolute URLs
> (`https://your-domain/og.png`). Relative image paths are resolved inconsistently by scrapers —
> some handle them, most don't.

---

## 7. Responsive behaviour

Verified at both widths the brief names, plus the breakpoints between.

**1440px (desktop)** — 1120px max-width container, three-column pillars, two-column "how it works",
dashboard as a five-column table.

**390px (mobile)** — the interesting problem. A five-column table cannot shrink to 390px, and the
usual fix is to let it scroll sideways inside its container. I did it differently: below 760px each
row becomes a **stacked card** using `grid-template-areas`, so the run bars get the full width and
nothing needs dragging.

```css
.job {
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'name   status'
    'cron   p50'
    'bars   bars';
}
```

The bars also get taller (26px → 30px) and drop their `max-width` so they stretch to fill, which
makes the failure pattern *more* legible on mobile than on desktop rather than less.

Other mobile adjustments: nav links and "Sign in" are dropped rather than hidden behind a hamburger
(three anchor links on a one-page site don't justify a menu — the content is 30cm of scrolling
away); hero CTAs go full-width and stack; the dashboard clock and footer note are dropped below
420px.

**No horizontal scroll at any width.** Verified by measurement, not by eye —
`document.documentElement.scrollWidth` equals `window.innerWidth` at 390px, and no element's
bounding box extends past the viewport. `body` also carries `overflow-x: hidden` as a backstop for
the decorative hero glow, which is intentionally oversized and masked.

---

## 8. Accessibility

Not a checklist item — several of these changed the design.

- **Semantic structure.** One `<h1>`, sections in document order, `<nav aria-label="Primary">`, a
  `<main id="main">` landmark, `<ol>` for the numbered steps.
- **Skip link** as the first focusable element, visually hidden until focused.
- **Visible focus rings** — `:focus-visible` with a 2px accent outline and 3px offset, never removed.
- **The bar strips** are `role="img"` with a summarising `aria-label`, so a screen reader gets the
  meaning instead of 150 empty spans.
- **Decorative SVG** is `aria-hidden="true"` throughout, so icons aren't announced.
- **The theme toggle** has an `aria-label` that updates to describe the action it will perform
  ("Switch to light theme"), not the current state.
- **The toast** is `role="status"` with `aria-live="polite"`.
- **Reduced motion** fully honoured, including `scroll-behavior: smooth` being turned off.
- **Colour contrast** — body text is `#454b5c` on `#fafafc` (light) and `#aab2c5` on `#08090d`
  (dark), both above 7:1. Muted text stays above 4.5:1.
- **Status is never colour alone** — every badge has a text label.

---

## 9. Deployment

Static files, no build step, so every free host works with zero configuration. Nothing to install
and no environment variables.

**Vercel**

```bash
npx vercel --prod
```

Accept the defaults. Framework preset: **Other**. Build command: leave empty. Output directory: `./`

**Netlify**

```bash
npx netlify-cli deploy --prod --dir .
```

Or drag the folder onto the Netlify dashboard drop zone.

**GitHub Pages**

Push the repo, then Settings → Pages → Source: *Deploy from a branch* → `main` / `root`. Because
`index.html` is at the repository root and every asset is referenced by relative path, it works
under a project subpath (`username.github.io/nightshift/`) without changes.

---

## 10. Running it locally

Any static server works. It must be served over HTTP rather than opened as a `file://` URL — not
because of the JS, but because `localStorage` and the Google Fonts request behave inconsistently on
the `file:` origin.

```bash
python -m http.server 5178
```

Then open `http://localhost:5178`.

Or, if you prefer Node:

```bash
npx serve .
```

---

## 11. The honesty constraint, and how it shaped the copy

The brief calls this out as the single biggest grading criterion, so it drove the copy more than
anything else did.

**What is not on this page:** no company logos, no testimonials, no "trusted by N teams", no star
ratings, no invented metrics, no "as seen in" strip, no fake founder photos, no press mentions.

The interesting part is that removing all of that leaves a hole exactly where a landing page
normally puts its social proof — so something has to fill it. Three things do:

1. **Specificity instead of scale.** The hero doesn't say "monitor everything effortlessly." It
   names three concrete failures: the queue that stopped draining, the cron line someone deleted,
   the worker that died in a deploy. A reader who has lived through one of those is convinced by
   recognition, which is a substitute for social proof and is arguably stronger.
2. **Demonstration instead of assertion.** The dashboard is the proof. It shows a job that failed,
   the exact time it was expected, and how long the grace window ran — detail that would be
   pointless to invent and is only interesting if the product works that way.
3. **Naming the absence directly.** The "No logos. No testimonials. Not yet." section says outright
   that a page like this would normally show a logo wall and a big number, that we don't have
   either, and that inventing them would be the fastest way to lose the reader. It also names three
   features as explicitly **not shipped**. Admitting the gap converts the weakest part of an early
   product's pitch into the most trustworthy thing on the page.

The footer states plainly that Nightshift is a concept product built for a challenge and that no
real company is represented, so nothing here can be mistaken for a real service.

Numbers that *do* appear — "30s resolution", "4 regions", "last 30 runs" — are product
specifications describing how the demonstrated interface behaves, not claims about adoption,
customers or traction.

---

## 12. The easter egg

The optional bonus round. **Konami code**: <kbd>↑</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↓</kbd>
<kbd>←</kbd> <kbd>→</kbd> <kbd>←</kbd> <kbd>→</kbd> <kbd>B</kbd> <kbd>A</kbd>

The page shifts to "after hours": the indigo accent turns amber across every component at once
(because it's a single token override on `:root.after-hours`, not a restyle), the dashboard clock
stops at exactly 03:00 UTC, a hidden line appears in the footer, and a toast confirms it. Entering
it again reverts.

It's a token swap rather than a novelty overlay because that demonstrates something real about the
stylesheet — the theming layer is coherent enough that one class changes the whole page's
personality without touching a single component rule.

**The matcher, and a bug worth describing.** The obvious implementation tracks a cursor into the
sequence and resets it on any mismatch. That's wrong for any sequence with a repeated prefix, and
the Konami code has one — it starts `↑ ↑`.

Enter `↑ ↑ ↑ ↓ ↓ …`: the cursor sits at 2, sees a third `↑` where it wants `↓`, and resets. But the
correct position after three ups is still 2, because the last two ups are a valid prefix. My first
version "fixed" this by resetting to 1 whenever the mismatched key was the sequence's first key —
which is better, and still wrong: it lands on 1 when the answer is 2. Recovering the cursor properly
means computing a failure function, i.e. writing KMP for a ten-item array.

The version that ships keeps a **rolling window of the last ten keys** and compares the whole window
to the target. It's O(n) per keystroke on n=10, which is nothing, and it's correct by inspection
rather than correct by argument:

```js
recent.push(key);
if (recent.length > SEQUENCE.length) recent.shift();
if (recent.join(',') !== TARGET) return;
```

Verified against seven cases: the plain sequence, one and two extra leading ups, a garbage prefix,
uppercase `B`/`A` (shift held), a partial sequence that must *not* fire, and ordinary prose typed
into the page that must not fire either.

---

## 13. What I verified, and how

Measured in a real browser rather than assumed:

| Check | Method | Result |
|---|---|---|
| No horizontal scroll at 390px | `documentElement.scrollWidth` vs `innerWidth`, plus a sweep of every element's bounding box | 390 = 390, no offenders |
| No horizontal scroll at 1440px | Same | 1425 (scrollbar) vs 1440, clear |
| Dashboard renders fully | Counted `.job` and `.bar` nodes in the DOM | 5 rows, 150 bars |
| Mobile row restructure | Read computed `grid-template-areas` at 390px | Stacked layout confirmed |
| Both themes complete | Toggled `data-theme` and screenshotted both | No unstyled or washed-out regions |
| Fonts loaded | `document.fonts.check()` for each family and style | All four faces resolve, status `loaded` |
| No third-party requests | Filtered `performance.getEntriesByType('resource')` for anything off-origin | Empty array |
| Font payload | `md5sum` across the downloaded weights | Inter ×3 and JetBrains Mono ×2 identical — deduped to 123 KB |
| Easter egg | Dispatched 7 key-sequence variants, inspected resulting state each time | All 7 correct — including two negative cases that must not fire |
| Console | Read console after load and interaction | No errors, no warnings |

One note on method, because it cost me a real bug: the first pass of these checks ran against a
**cached** `main.js`, and the results looked plausible enough to accept. The easter-egg edge case
was failing and the stale file hid it. Anything measured here was re-run after forcing a refetch
(`fetch(url, { cache: 'reload' })`), which is why the numbers above are trustworthy and the first
set wasn't.

---

## 14. Known limitations

Stated plainly, because the follow-up call will find them anyway:

- **The dashboard is a static composition.** It renders from a hard-coded array with no backend.
  It's a product shot built out of real DOM, and it is not claimed to be anything else.
- **The CTAs link to `#cta`.** There's no signup flow behind them — there's no product behind them.
- **`og:image` and `og:url` are relative** until the site is deployed and they're made absolute.
  Called out in §6.1 because it's easy to forget and only shows up when someone pastes the link.
- **`backdrop-filter` on the nav** degrades to a plain translucent background in browsers without
  it. Acceptable; the header stays readable.
- **`color-mix()`** is used for status tints. It's supported across current Chrome, Safari, Firefox
  and Edge, but a browser two-plus years old will render those specific tints as transparent. Text
  and borders stay legible because the tints are fills, never the only contrast.
- **No hamburger menu below 760px.** A deliberate call for a three-link single-page site, but it
  wouldn't survive the site growing a fourth section.
