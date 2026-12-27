# LTR, NPS & Closed Loop Gauge

Download the [latest Power BI visual](https://github.com/mylokaye/power-bi-viz/releases/latest) and choose **Import a visual from a file** in Power BI. Bind one numeric measure to **Score** and choose the gauge mode. This visual has a separate GUID from Readiness Gauge. Existing Readiness Gauge instances require a separate visual and field binding to migrate.

| Mode | Scale | Classification |
| --- | --- | --- |
| Likelihood to recommend (LTR) | 0–10 | Below 7 Detractor, 7 to below 9 Passive, 9 and above Promoter |
| Net Promoter Score (NPS) | −100 to +100 | Up to 18 Off target, above 18 through 29 On target, above 29 Above target by default |
| Closed loop | 0–14 days by default | Up to 7 days On target by default, higher Off target |

Use score points for NPS and numeric days for Closed loop. The visual reads an already calculated measure. Classification uses the numeric value before display rounding. Set adequate precision in the model to show scores close to a boundary. The marker stops at the scale limits. Blank measures show No data.

## Assets

Open [index.html](index.html) locally for colour and score previews. [ltr-score.svg](ltr-score.svg) and [nps-score.svg](nps-score.svg) contain named views for integer scores. Expand [the Adaptive Card template](adaptive-card/ltr-card.json) with an integer score from 0 to 10, category, customerName, submittedAt, accountName, comment and responseUrl. Its images use a pinned GitHub revision. The card host must allow raw.githubusercontent.com.

## Development and releases

Use Node 24. From the repository root run:

```sh
cd ltrNpsGauge
npm ci
npm start
```

Use Power BI's Developer Visual for live preview. Stop the server before packaging. Run `npm run build` in ltrNpsGauge for lint, type checking, version checks and packaging. The current package is copied to the ignored pbiviz-exports directory.

For the next release, update CHANGELOG.md at the root. Run `npm version patch --no-git-tag-version` inside ltrNpsGauge, then build. Commit the manifests, lockfile, source and release notes together. Pushing the version change to main triggers GitHub Actions to create the tag and release. Power BI uses the npm version with a fourth component of zero.

See [release notes](CHANGELOG.md) and [historical LTR packages](https://github.com/mylokaye/power-bi-viz/releases/tag/ltr-historical). The former Readiness Gauge is in [archived](archived/) and has its own release history.
