# LTR, NPS & Closed Loop Gauge for Power BI

Bring Customer Voice feedback to life in Power BI with a modern, Apple-inspired gauge. Track Likelihood to Recommend (LTR), compare Net Promoter Score (NPS) with dynamic goals, and see how quickly your team closes the loop with customers. Clean typography, refined colours and a clear target marker help teams spot where customer follow-up matters most.

[Download the latest release](https://github.com/mylokaye/power-bi-viz/releases/latest) · [Release notes](CHANGELOG.md) · [Developer guide](docs/development.md)

| Likelihood to recommend (LTR) | Net Promoter Score (NPS) | Closed loop |
| :---: | :---: | :---: |
| ![LTR score of 9 out of 10, Promoter](docs/images/ltr.png) | ![NPS of +25 on a scale from −100 to +100, On target](docs/images/nps.png) | ![Closed-loop response time of 10 days, Off target](docs/images/closedLoop.png) |
| A customer rated their likelihood of recommending the company **9 out of 10**, placing them in the **Promoter** group. | Promoters outnumber detractors by **25 percentage points** across the selected responses. The score is **On target**. | The team took **10 days** to follow up. That’s three days beyond the seven-day target, so the result is **Off target**. |

## Get started

1. Download the `.pbiviz` file from the release assets. In Power BI, open the **Visualizations** pane, select **… → Import a visual from a file** and choose the package.
2. Add the gauge to the canvas and drag your measure to **Score**.
3. Choose **Format visual → Visual → Gauge settings → Visual mode**. Select **LTR**, **NPS** or **Closed loop**.
4. Optionally add a **Target** measure in the same units and extra measures under **Tooltips**. Each tooltip measure keeps its model format.

If you use the earlier Readiness Gauge, add this visual separately and rebind the fields. The two visuals have different identifiers.

## How scores are classified

| Mode | Default scale | Without a target measure | With a valid target measure |
| --- | --- | --- | --- |
| LTR | 0–10 | Below 7 is Detractor, 7 to below 9 is Passive, 9 or higher is Promoter. | The bands stay fixed. The tooltip compares the rating with the goal. |
| NPS | −100 to +100 | Up to 18 is Off target, above 18 through 29 is On target, above 29 is Above target. | Below the goal is Off target, equality is On target and higher scores are Above target. |
| Closed loop | 0–14 days | Up to 7 days is On target. Longer times are Off target. | The goal is the maximum number of days allowed. Lower is better. |

Use **NPS thresholds** or **Closed loop settings** to change the defaults for that mode. For an NPS of +25, pass `25` as the score. A percentage format on `0.25` changes the displayed value only. The gauge always classifies the unrounded number.

A blank score displays **No data**. A score outside the scale keeps its value while the dot stops at the nearest endpoint. A missing, invalid or out-of-range target restores the saved bands. Zero is a valid target within the scale.

## Target marker

Available from **v1.6.2**. The round dot shows the score. The short line shows the target when both values are available and the target is valid. When they coincide, the dot sits on top of the line.

![Three LTR examples showing score 9 against target 8, score 9 against target 9, and score 10 against target 10](docs/images/target-marker.png)

Under **Format visual → Visual → Target marker**, set visibility, thickness (1–6) and colour. Hiding the line preserves the comparison and tooltip.

## Formatting and accessibility

| Format visual → Visual | What you can change |
| --- | --- |
| Gauge settings | Mode, shared font, light or dark surface, scale visibility and status pill visibility |
| Colors | Colours and conditional formatting for each status in the selected mode. Closed Loop shows only On target and Off target. |
| Callout value | Visibility, font, size, emphasis, colour, display units and decimal places |
| Status label and Scale labels | Independent fonts, sizes, emphasis and colours |
| Marker | Visibility, radius and colour of the current score dot |
| Tooltips | Enable or disable hover and keyboard tooltips |

- **Model formatting** — Choose **Measure format** and leave decimal places unset. Callout overrides affect the displayed score only.
- **Report colours** — Auto uses the host background and available sentiment colours. Saved colour choices take priority. High contrast overrides custom colours. Select Light or Dark manually for custom page backgrounds.
- **Small tiles** — Below 210 px wide or 147 px high, compact mode hides the scale and removes the status pill background.
- **Keyboard** — Focus the gauge and press **Enter** to show the tooltip or **Escape** to dismiss it. The accessible description remains available when tooltips are disabled.
- **Languages** — Power BI supplies the locale. The package includes English, German, Danish, French and Spanish. The report author controls measure names and titles.

## Set native title and subtitle sizes

To set Power BI’s native title to **14 pt** and subtitle to **10 pt**, merge this visual-specific style into your report theme’s `visualStyles` object. It leaves the callout and status label inside the gauge unchanged.

1. Save a copy of the current report theme.
2. Add this entry inside its existing `visualStyles` object. If the visual GUID already has an entry, merge the title and subtitle properties into the existing `"*"` style.
3. Save the theme as JSON and choose **View → Themes → Browse for themes** in Power BI Desktop.
4. Select the gauge and open **Format visual → General → Title**. Enable the title and subtitle, enter their text, and reset manually set sizes to use the theme defaults.

The style entry is:

    "ltrNpsGauge69DBCAFAD19B4257BB284C6A068281B8": {
      "*": {
        "title": [{ "fontSize": 14 }],
        "subTitle": [{ "fontSize": 10 }]
      }
    }

The theme supplies size defaults only. You can override them on individual gauges.

## Preview and supporting files

Open [index.html](index.html) locally in a browser to try all three modes, colours and targets. Its SVG previews and generated @2x PNG previews share the same gauge renderer. The standalone SVGs and Adaptive Card PNG assets contain fixed artwork.

- [LTR SVG](ltr-score.svg) and [NPS SVG](nps-score.svg) include named views for integer scores.
- [Adaptive Card template](adaptive-card/ltr-card.json) uses the [LTR PNGs](adaptive-card/). Supply `score` (integer 0–10), `category`, `customerName`, `submittedAt`, `accountName`, `comment` and `responseUrl`. The card host must allow images from `raw.githubusercontent.com`.

See the [developer guide](docs/development.md) for local builds, tests and releases, or the [Power BI test report instructions](ltrNpsGauge/tests/report.md) for Desktop and Service checks.
