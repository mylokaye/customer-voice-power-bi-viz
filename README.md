# LTR, NPS & Closed Loop Gauge

Download the [latest Power BI visual](https://github.com/mylokaye/power-bi-viz/releases/latest) and choose **Import a visual from a file** in Power BI. Bind one numeric measure to **Score** and choose the gauge mode. This visual has a separate GUID from Readiness Gauge. Existing Readiness Gauge instances require a separate visual and field binding to migrate.

## Build the gauge

| Field | What to add |
| --- | --- |
| **Score** | One numeric measure, such as NPS points or days to follow up. |
| **Target** | An optional numeric measure on the same scale. Use a measure that varies by region, reporting period or other filters. |
| **Tooltips** | Optional measures such as response count, promoter share or total cases. Each uses its own format string. |

Existing score-only gauges keep their configured bands. With a valid target, the comparison uses unrounded values.

- **NPS** shows Off target below the goal, On target at equality and Above target above it. For example, a score of +25 against +35 is Off target.
- **Closed loop** treats the target as the maximum number of days. Eight days against a nine-day target is On target.
- **LTR** keeps the standard survey bands. A score of 8 remains Passive even when it exceeds a target of 7. The tooltip shows the comparison.

A blank, nonnumeric or out-of-scale target falls back to the configured bands. Zero is valid when within the scale. Power BI may supply an unsupported field as a blank. Out-of-scale scores keep their actual value with the marker at the nearest endpoint.

Hover over the gauge or focus it and press **Enter** to show the native tooltip. Press **Escape** to dismiss it. Report-page tooltips use the layout of the selected report page.

## Format the gauge

Open **Format visual → Visual**. Existing reports keep their saved gauge settings. Use **Gauge settings** for the shared font and the switches for scale labels and the status pill.

| Card | Controls |
| --- | --- |
| Callout value | Show or hide the score. Set its font, size, bold, italic, underline, colour, display units and decimal places. |
| Status label | Style the classification independently of the score. Longer translations shrink to fit the pill. |
| Scale labels | Style the minimum and maximum together. Compact mode hides them. |
| Marker | Show or hide the current score dot, change its radius or override its colour. |
| Tooltips | Enable or disable hover and keyboard tooltips. The accessible description remains available. |

To preserve the model format, leave **Display units** at **Measure format** and decimal places unset. Rounding and display units affect the callout only. The tooltip retains the measure format and classification uses the original value. Font sizes scale with the gauge and can shrink to fit. Reset a card to inherit the shared font and automatic colours again. High contrast takes priority over custom colours.

Power BI supplies the language. The package includes English (US), German (Germany), Danish (Denmark), French (France) and Spanish (Spain). Field names from the semantic model and report titles remain under the report author's control.

## Gauge examples

Choose **Format visual → Visual → Gauge settings → Visual mode** to switch between these three views. The examples use the default thresholds.

| Likelihood to recommend (LTR) | Net Promoter Score (NPS) | Closed loop |
| :---: | :---: | :---: |
| ![LTR score of 9 out of 10, Promoter](docs/images/ltr.png) | ![NPS of +25 on a scale from −100 to +100, On target](docs/images/nps.png) | ![Closed-loop response time of 10 days, Off target](docs/images/closedLoop.png) |
| A customer rated their likelihood of recommending the company **9 out of 10**, placing them in the **Promoter** group. | Promoters outnumber detractors by **25 percentage points** across the selected responses. The score is **On target**. | The team took **10 days** to follow up. That’s three days beyond the seven-day target, so the result is **Off target**. |

## Scales and thresholds

| Mode | Scale | Classification |
| --- | --- | --- |
| Likelihood to recommend (LTR) | 0–10 | Below 7 Detractor, 7 to below 9 Passive, 9 and above Promoter |
| Net Promoter Score (NPS) | −100 to +100 | Up to 18 Off target, above 18 through 29 On target, above 29 Above target by default |
| Closed loop | 0–14 days by default | Up to 7 days On target by default, higher Off target |

Use score points for NPS and numeric days for Closed loop. The visual reads an already calculated measure. Classification uses the numeric value before display rounding. Set adequate precision in the model to show scores close to a boundary. The marker stops at the scale limits. Blank measures show No data.

## Set native title and subtitle sizes

The optional [gauge theme](themes/LtrNpsGauge.json) sets Power BI’s native **title to 14 pt** and **subtitle to 10 pt** for all three gauge modes. It leaves the score and status label inside the gauge unchanged.

1. [Download LtrNpsGauge.json](https://raw.githubusercontent.com/mylokaye/power-bi-viz/main/themes/LtrNpsGauge.json). If the browser displays the JSON, save it as a file with the `.json` extension.
2. **If the report already uses a custom theme**, save a copy of that theme first. Copy the `ltrNpsGauge69DBCAFAD19B4257BB284C6A068281B8` entry into its `visualStyles` object alongside the existing visual types. If the gauge already has an entry, merge only the `title` and `subTitle` settings under `"*"`. Import the merged file to keep your other report styles.
3. In Power BI Desktop, open **View → Themes → Browse for themes** and select the JSON file.
4. Select the gauge and open **Format visual → General → Title**. Enable the title and subtitle as needed and enter the text. If a size was set manually, reset that size to its default to use the theme.

The theme supplies size defaults only. You can override them on individual gauges.

## Report integration

Under **Gauge settings**, **Card surface → Auto** uses the host background to choose light or dark styling. It uses positive, neutral and negative palette colours when supplied. Saved colours and conditional formatting take precedence. High contrast overrides all three. Choose **Light** or **Dark** for a custom page background or to use the original colour defaults. Reports without a saved surface now use Auto.

**Font** defaults to Inter. A report theme can supply the visual-specific name `gaugeMode.fontFamily`. The visual does not assume the report's global font or inspect page wallpaper.

Below 210 px wide or 147 px high, compact mode hides the scale and removes the status pill background. At 360 × 252 px or larger, the measure name appears above the score. Intermediate sizes retain the original layout. The numeric value drives classification even when the model formats it as a percentage.

After building, run `node tests/package-smoke.mjs` in ltrNpsGauge with Chrome and unzip installed. Set CHROME_PATH for a nonstandard Chrome location. See the [Power BI regression fixture](ltrNpsGauge/tests/report.md) for Desktop and Service checks.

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
