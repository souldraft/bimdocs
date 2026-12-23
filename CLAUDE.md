# bimdocs rulebook

bimdocs.in is a free learning site on architecture, structure, MEP, BIM, FM and construction. The site is plain HTML, CSS and JavaScript in `docs/`, served by GitHub Pages. There is no site generator in this repository: every page is a finished HTML file, so a change to a shared piece (the header, a card layout) has to be made in every page that carries it.

These rules are the owner's. Follow them for every change.

## Branches and publishing

- Work on the `dev` branch only. Commit and push to `dev`, one clear commit per change, with a message that says what a reader will see.
- Never push to `main`, never merge into it, and never publish or make bimdocs.in live. The owner reviews `dev`, merges and publishes himself.
- Check every change on a local preview before calling it done: `python3 -m http.server 8080` from `docs/`, then look at a laptop width (about 1366 px), a phone width (about 390 px) and the installed app (the same pages in standalone mode, so the same widths). The phone layout follows the website, and the installed app must look and work the same as the site.
- When a change touches `docs/assets/css` or `docs/assets/js`, move the `?v=` version on every page and the cache name `V` in `docs/sw.js`, so browsers and the installed app fetch the new files.

## Voice

- Write as a Principal AEC Technical Editor: precise, plain, calm, and written for a reader who will use it on a real project.
- bimdocs teaches knowledge, not skills. Explain what a thing is and why it matters, in depth. Do not write install steps, command lists or button-by-button software how-tos.
- Explain every idea twice: first in simple terms, then in the technical language of standards, tenders and job descriptions.
- Every formula has each symbol spelled out with its meaning and unit, and a worked example with real numbers.
- Write in bimdocs' own words. Never copy passages from a source; quote only short phrases, in quotation marks, with the reference.
- Never put any client, project or employer detail from the owner's paid work on the site, in a card, an example, a commit or an issue. Examples use invented or public projects only.

## The layered card format

A card is one page at `docs/learn/<course>/<series>/<card>/index.html`, inside `<article class="art" data-card="<course>:<series>.<card>">`. Its sections, in this order, each a `<section id="...">` with a numbered `<h2>`:

| id | Heading | Required |
|---|---|---|
| `plain` | Simple terms | yes |
| `tech` | The technical layer | yes |
| `formula` | The formula (with a `symt` symbol table: symbol, meaning, unit) | when the card has a formula |
| `example` | Worked example | yes |
| `calc` | Try it yourself | when a calculator fits |
| `mistakes` | Common mistakes | yes |
| `selfcheck` | Check yourself | yes |
| `check` | Check before you use it | when the card has values that vary |
| `codes` | Codes | optional |
| `refs` | References | yes |

Above the sections: the `<h1>` title, a one-line summary in `<p class="lede">`, and where it helps, key lines and one black-and-white figure.

The card ID in `data-card` is unique across the site and never reused. Never renumber or move a card without leaving a page at the old address that points to the new one.

## CHECK values

- A value that changes with the code edition, the city or the project carries the badge `<span class="chk">Check</span>`, written exactly like that.
- A card with such values has a `check` section ("Check before you use it") that holds at least one badge and says what to confirm and where.
- Never write "CHECK", "[CHECK]" or "(CHECK)" as plain text; use the badge.

## References

- Every reference is a clickable link to the exact source: a free copy where one exists, otherwise the publisher, the library record, or the official catalogue page of a paid standard. Use https.
- Cite Indian Standards and other codes by number and year, and tell the reader to use the current edition.
- The References line on every card shows `Last checked <d Mon yyyy>`. When you re-check a card against its sources, move that date on.

## The content scripts

Run both from the repository root. They use Python 3 and the standard library only.

- `python3 scripts/build-index` rebuilds `data/knowledge-index.json` (every card, BIM book chapter and section, project delivery chapter, openBIM page, calculator and glossary term) and `data/check-queue.json` (every dated page, oldest "Last checked" first). Never edit these two files by hand; rebuild them after any content change and commit them with it.
- `python3 scripts/validate-content` checks the card format, the CHECK badges, duplicate IDs, links inside the site, reference links and whether the two data files are up to date. It exits with 1 when it finds an error. Run it before every commit; `--summary` gives counts only, `--only <group>` runs one group, `--external` also asks each reference link whether it still answers.
- `python3 scripts/link-calculators` writes the "Related calculators" box straight after the formula section of every formula card. A calculator's own "Learn the method" links decide most pairs; `data/related-calculators.json` adds or skips the rest. Run it after adding a formula card or a calculator, and commit the pages it changes.
- Pick the next card to re-check from the top of `data/check-queue.json`, and the next gap to fill from the counts in `data/knowledge-index.json`.
