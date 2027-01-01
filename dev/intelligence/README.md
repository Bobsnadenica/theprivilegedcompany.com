# The Evolution of Intelligence

Standalone English exhibition at [AI Atlas](https://www.theprivilegedcompany.com/dev/intelligence/), linked from Projects in the bilingual development hub. Run a static HTTP server from the repository root. The site uses browser modules, a local JSON file and shared Manrope fonts. There is no account, tracking, paid API, package install or build step.

## Editorial data

`milestones.json` contains the research cutoff (31 December 2026), topics, eras, Clay problems and cards. Give a new milestone a permanent lowercase hyphenated ID. The public link is the project URL followed by `#` and that ID. A deep link automatically expands a compact entry. Never recycle an ID.

Dates use the earliest supported precision, such as `1943`, `1990s`, `2026-03` or a complete calendar date. Use `endDate` for a range and `dateLabel` for a readable period or discontinuous context. An event with a known publication year can display a broader historical label. Coarse dates sort before more precise dates in the same year. The two AI winters are one historical context item. Their span is approximate. DENDRAL starts in 1965. Samuel's entry is anchored to his 1959 publication on work done during the 1950s. The 2024 Olympiad score used extra time and manual translation. The 2025 score used official grading under the time limits.

Every record supplies people or institutions, categories, significance, result, evidence status, sources with descriptive labels, a feature flag, illustration description and motif. Frontier entries start with a plain-language question. Each URL must substantiate the accompanying claim. The Shakey museum URL ends in 289. The AlphaProof Code entry distinguishes the November announcement from the December paper. Keep a second source where an institutional site restricts automated readers. For new evidence, check original sources, update both cards and problem statuses, and revise the visible cutoff, notes and tests together. Clay's classification is independent of the authors' verification claims.

## Graphics and checks

`illustrations.js` draws original SVG schematics and charts based on the record's numeric fields. The threshold example uses a two-of-three rule chosen for teaching. `exhibit.js` paints original canvas illustrations, then samples their geometry to connect five scenes. The protein ribbon is illustrative. Trajectories are artistic, not experimental data. `cover.jpg` is a 1200 × 630 browser render of the network stage with the exhibition title, subtitle and mark.

Run these checks from the root.

```sh
node --test dev/scripts/test-intelligence.mjs dev/scripts/test-hub.mjs
node dev/scripts/check-local-references.mjs
node dev/scripts/check-repo-guardrails.mjs
git diff --check
```

Check reduced motion, hero pause and manual selection, tab and arrow keys, the threshold switch, timeline scrubber, search, topic combinations, landmarks, no results, individual fragment reload, copy and share, and all four Clay filters on desktop and a touch viewport. Check header navigation on mobile and external links on the deployed host.
