---
name: web-research
description: Use when looking up facts, sources and other videos for a video or an idea on the web, reading the person's own YouTube Studio numbers, or capturing web pages as screenshots for a video, so every fact keeps its link, every screenshot keeps its page's address and time, and nothing is ever posted, uploaded or changed through the browser.
---

# Web research and screenshots

Find what a video needs on the web and keep where each piece came from. Three kinds of work, each started by a run
that asks for it: **Research** (facts, sources, other videos), **Research in the browser** (signed-in pages such as
YouTube Studio, pages only a real browser shows), and **Screenshots** (pages as pictures for a video).

## Which tool

| For | Use |
|---|---|
| Public pages: search, then read | TinyFish's `search` and `fetch_content` when the TinyFish server is connected (its tools are there): fast and free. Otherwise your own web search and page reading. |
| Signed-in pages (YouTube Studio), pages only a real browser shows, what the person sees, screenshots | The person's own browser, **only in a run that asks for it**: Research in your browser, Capture screenshots, or Make video's "Pages to show". |
| Anything else | The run's notes and the brand files. |

- The browser is a helper for those cases, never a required step. Don't open it in a run that didn't ask for it:
  it's the person's own Chrome, Edge or Brave, and a run that needs it while it isn't connected waits for them.
- TinyFish: only `search` and `fetch_content`. Never its paid tools (web automations, browser sessions, deep
  research, monitors, datasets, wallet top-ups) unless the person asked for exactly that in the run.
- With no web tools at all, say so in one line and work from the notes.

## Research

Look up only what this video needs: the brief's points, or the title and notes before there is a brief.

- **Facts:** what, how, how much, when, from the page that states it. Prefer primary sources (the maker's own page,
  the study, the official docs or statistics) over pages that repeat them. Quote numbers exactly as written, with
  their unit and date; when sources disagree, write both.
- **Other videos on the topic:** title, channel, what each covers and leaves out, from public pages. Views only as
  the page shows them. This is where the video's angle comes from, never its words: don't copy a script.
- **What people ask:** the questions people search for or ask in public. No names of the people asking.
- About 3 to 10 facts for a short, up to 25 for a long video; read at most about ten pages. Stop when the points are
  covered.
- **Never invent.** A fact without its link isn't written. Don't round, combine or "update" numbers. A claim you
  can't find a source for goes under "Not found", so the script marks it `[needs source]`.

### research.md

Write `videos/<slug>/research.md` for a video or an idea (an idea's slug is its video's), adding to what's there;
without a slug, `reports/research/<topic as a slug>.md`.

```markdown
---
topic: Why cold brew tastes bitter
updated: 2026-12-11
---
## Facts

- Cold brew steeps coarse grounds in cold water for 12 to 24 hours. [Coffee maker's brew guide](https://example.com/cold-brew) (read 2026-12-11)
- …

## Other videos

- "Cold brew in 5 minutes" by Example Channel: fast method, skips the ratio. https://www.youtube.com/watch?v=…

## What people ask

- Why does my cold brew taste sour?

## From your browser

- YouTube Studio · Analytics · last 28 days: …

## Not found

- A measurement of cold brew's acidity against hot coffee.
```

The scriptwriter lists the facts it uses, with their links, under Sources in `brief.md`.

## Research in the browser

Only in a run that asks for it.

- Work only in the tabs of your own tab group; reuse its tabs and leave the person's other tabs and windows alone.
- Open the page and read it. Click only what reveals what you read: a tab, a menu, a date range, "show more".
  Clicking or scrolling by position, when your browser has it, is for what the page's structure doesn't show
  (a chart, a video player, a custom control).
- Never read, copy or store cookies, passwords, saved logins, payment details or browsing history. Never sign in or
  out, switch accounts or change a setting. If a page asks to sign in, stop on that page and say so.
- **Nothing is uploaded, posted, published, sent, bought, commented, edited or deleted through the browser.**
- Write what you found under "From your browser" in research.md, each with the page's address or, for YouTube
  Studio, the report and its date range ("YouTube Studio · Content · last 90 days").

### YouTube Studio (the person's own channel, read only)

- Open `https://studio.youtube.com`; the person is signed in already. If it asks to sign in or pick an account, stop
  and say so.
- Read what the topic needs: the Analytics overview (views, watch time, subscribers in the period), top content, the
  Content list's views for the topic's videos, the Research tab (what their viewers and YouTube search for) and when
  the audience watches. Always note the date range.
- **Never use YouTube Studio's upload (Create), publish, edit or save, visibility, comment, customisation,
  monetisation or settings controls.** Uploads go only through the studio's Upload to YouTube, which waits for the
  person's approval.
- Don't copy earnings or revenue unless the run asks, and never copy viewers', commenters' or subscribers' names or
  messages.
- Don't take screenshots in Studio unless the run names that exact page to capture.

## Pictures of public pages

The `capture-page` action takes them by itself, in a browser of its own with no sign-in: a tall, sharp picture of the
page, a `.json` beside it with every text and where it sits, and the page's own big pictures (a product's screenshots). It
needs nothing from the person. Name the one to three pages a video should show, best first, on your last line: the
product's own page, the exact article, the settings page or docs that prove the point. The Screenshots part below is only
for pages it can't open.

## Screenshots

For each page the run names:

1. **Open** it in your tab group and let it load. Close a cookie or newsletter pop-up with its close, "reject" or
   "necessary only" button; never sign up, subscribe or sign in.
2. **Frame** it: what the run's "what to capture" says, else the visible page (it fits a video frame). The whole
   page only when asked. A part ("the pricing table") as just that part of the page. For a 9:16 video, prefer a part
   over the whole visible page, so its words read on a phone.
3. **Save** a screenshot of it as a PNG to the absolute path of `videos/<slug>/media/shot-<site>-<nn>.png` in your
   working folder (the suite folder): `<site>` the page's host without `www.`, lowercase, every dot as a hyphen
   (`https://www.example.com/pricing` → `example-com`), `<nn>` the next free two-digit number (`01`, `02`…), so
   the first shot of example.com is `shot-example-com-01.png`, never `shot-example-1.png`. If the browser's screenshot tool can't save to that path, save the picture it
   returns there yourself.
4. **Record** it: run the `add-screenshot` action with the slug, the file (`videos/<slug>/media/shot-….png`), the
   page's address and a few words on what it shows. It notes the address and the time it was taken in Media, and
   puts the picture into the storyboard's screenshot scenes of that page.

Never capture:

- a page where the person is signed in (their account, YouTube Studio, mail, a dashboard), unless the run names that
  exact page;
- a page that shows other people's personal data (names with emails or phone numbers, comments with names, private
  profiles, faces of private people, orders or accounts): skip it and say why;
- payment or checkout pages, or a page behind a sign-in.

### In the storyboard

A captured page is a `screenshot` scene:
`{ "kind": "screenshot", "url": "https://example.com/pricing", "asset": "videos/<slug>/media/shot-example-com-01.png" }`.
The render shows it on a card and moves to the scene's `focusBox`. A screenshot scene without a picture shows its words
until a capture fills it. The packager names each screenshot's site in the
credits ("Screenshot: example.com").
