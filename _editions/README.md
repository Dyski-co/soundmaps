# Sound Maps | Duets partner editions

One template, one short page per partner. Not published as pages (folders starting with _ are skipped).

The Workshop System edition (workshop-system-edition-test.html) is its own page with its own look and does not use this template.

## Naming
- Address: soundmaps.dyski.co/<slug> (for example /opia)
- Title: Sound Maps | Duets, <edition> edition (edition defaults to the partner's name)
- Credit line, with both logos: Dyski with <partner>

## What stays the same
U001, one column, hatched boxes, square black buttons, the steps, the reading ideas, Your music, the sign up form, the Dyski section. All in `_layouts/edition.html`.

## What each partner sets (front matter of `<slug>.html`)
- partner, edition (optional), partner_url
- logo (in `images/editions/`), logo_is_name (true when the logo already spells the name), logo_height
- accent (hatching, rules, one half of the score), accent_soft (the hatching tint), second (the other half of the score)
- score, score_alt
- pair_with, check (who can take part), open_to, make (how they make the piece)
- about: their own published words, exactly
- Anything written below the front matter appears as an extra section before How it works

## Example score
`python3 _editions/make_score.py scores/<file>.png images/editions/<slug>-score.jpg "<partner>" "#accent" "#second"`
Use an outreach score of their place with Cornwall.

## Steps for a new edition
1. Mockup page, not public (noindex), shared with the partner.
2. The partner says yes.
3. Set their dates.
4. Sign up opens. Before the first one opens, sign ups need to record their edition so members are only paired with each other.
