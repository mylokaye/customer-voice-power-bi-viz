# Customer Voice Gauge for Power BI

Show how customers rate a service, how those ratings break down and how quickly your team follows up. Customer Voice Gauge includes four modes in one Power BI visual. NPS and NPS Mix can use the same three response counts without a DAX measure.

[Download the latest release](https://github.com/mylokaye/customer-voice-power-bi-viz/releases/latest) · [Release notes](CHANGELOG.md) · [Developer guide](docs/development.md)

| LTR | NPS | Closed loop | NPS Mix |
| --- | --- | --- | --- |
| ![LTR 9, Promoter](docs/images/ltr.png) | ![NPS +25, On target](docs/images/nps.png) | ![10 days, Off target](docs/images/closedLoop.png) | ![200 responses by group](docs/images/nps-mix.png) |
| Rating from 0 to 10 | Score from −100 to +100 | Days until follow-up | Share of each response group |

## Get started

1. In **Visualizations → … → Import a visual from a file**, select the downloaded `.pbiviz`. The former LTR, NPS & Closed Loop Gauge uses the same visual ID. Accept the update prompt to keep existing field bindings.
2. Add **Customer Voice Gauge** to the canvas. Under **Format visual → Visual → Gauge settings → Visual mode**, choose a mode.
3. Import the [18 example responses](docs/CustomerFeedback.csv) or [paste the tab-separated data](docs/CustomerFeedback.tsv). Use the following field assignments.

| Mode | Score | Response fields | Optional Target |
| --- | --- | --- | --- |
| LTR | Average of LTR | — | Rating goal |
| NPS | Leave empty for calculated NPS | Sum of Detractors, Passives and Promoters separately | Average of NPSTarget |
| Closed loop | Average of ClosedLoopDays | — | Average of ClosedLoopTarget |
| NPS Mix | Leave empty | Same three sums as NPS | Ignored |

With no filters, expect 7 detractors, 4 passives and 7 promoters, giving NPS 0. Select Europe to see 6 responses and NPS +50. The sample’s precomputed NPS column is fixed per region. Use the counts for dynamic filtering. Add extra measures to **Tooltips** to retain their model formatting.

If you use the earlier Readiness Gauge, add this visual separately and rebind the fields. The two visuals have different identifiers.

## Calculate NPS from counts (v1.8.1)

Select **NPS**, leave **Score** empty and bind **Detractors**, **Passives** and **Promoters**. Use **Sum** for the three 0/1 columns in [CustomerFeedback.csv](docs/CustomerFeedback.csv). The gauge calculates 100 × (promoters − detractors) / total responses after filtering. A zero total shows No data. A bound Score takes priority even if its result is blank. Target and threshold settings work as before.

## NPS Mix (v1.8.0)

Add **Detractors** (LTR 0–6), **Passives** (7–8) and **Promoters** (9–10) as three whole-number count measures. Select **Gauge settings → Visual mode → NPS Mix**. Score and Target are ignored. For [sample data](docs/nps-mix-test.csv), sum each count column and filter Region to one row. Clear the filter for 200 responses and NPS +35. Leave Drill-through empty for this aggregate test.

Each segment represents its share of the total. Hover for counts and percentages, or focus the gauge and use the left and right arrows. Enter returns to the summary and Escape dismisses the tooltip. Use default tooltips for the segment details. The centre shows the total or 100 × (promoters − detractors) / responses. The label follows the selected value.

Under **NPS Mix**, set the centre, response count visibility, percentage visibility, hover highlighting, colours and spacing (0–8 degrees). The existing callout and status controls style the text. With a bound count field, a blank counts as zero. Missing fields and invalid counts show prompts. Zero responses have no NPS.

NPS Mix reserves space for the scale labels so the arcs align in equal-sized tiles.

![NPS Mix and NPS side by side](docs/images/nps-alignment.png)

## Drill-through (v1.7.0)

Add an unaggregated column such as Region to **Drill-through** on the gauge and to the destination page’s **Drill-through** filters. Filter the gauge to one nonblank region with a slicer, then right-click the score and choose **Drill through** and the destination. Power BI supplies the menu when a matching destination and row identity are available.

For multiple regions the gauge uses a model total if available, otherwise it asks for one value. It never chooses a region on your behalf. Leave the field empty for an unrestricted aggregate.

## How scores are classified

| Mode | Default scale | Without a target measure | With a valid target measure |
| --- | --- | --- | --- |
| LTR | 0–10 | Below 7 is Detractor, 7 to below 9 is Passive, 9 or higher is Promoter. | The bands stay fixed. The tooltip compares the rating with the goal. |
| NPS | −100 to +100 | Up to 18 is Off target, above 18 through 29 is On target, above 29 is Above target. | Below the goal is Off target, equality is On target and higher scores are Above target. |
| Closed loop | 0–14 days | Up to 7 days is On target. Longer times are Off target. | The goal is the maximum number of days allowed. Lower is better. |

Use **NPS thresholds** or **Closed loop settings** to change the defaults for that mode. For an NPS of +25, pass `25` as the score. A percentage format on `0.25` changes the displayed value only. The gauge always classifies the unrounded number.

A blank score displays **No data**. A score outside the scale keeps its value while the dot stops at the nearest endpoint. A missing, invalid or out-of-range target restores the saved bands. Zero is a valid target within the scale.

## Target marker

Available in LTR, NPS and Closed loop from **v1.6.2**. The round dot shows the score. The short line shows the target when both values are available and the target is valid. When they coincide, the dot sits on top of the line.

![Three LTR examples showing score 9 against target 8, score 9 against target 9, and score 10 against target 10](docs/images/target-marker.png)

Under **Format visual → Visual → Target marker**, set visibility, thickness (1–6) and colour. Hiding the line preserves the comparison and tooltip.

## Formatting and accessibility

| Format visual → Visual | What you can change |
| --- | --- |
| Gauge settings | Mode, shared font, light or dark surface, scale visibility and status pill visibility |
| NPS Mix | Centre value, count visibility, tooltip percentages, hover highlighting, colours and segment spacing |
| Colors | Colours and conditional formatting for each status in the selected mode. Closed Loop shows only On target and Off target. |
| Callout value | Visibility, font, size, emphasis, colour, display units and decimal places |
| Status label and Scale labels | Independent fonts, sizes, emphasis and colours |
| Marker | Visibility, radius and colour of the current score dot |
| Tooltips | Enable or disable hover and keyboard tooltips |

- **Fonts** — The gauge follows [Power BI font defaults](https://learn.microsoft.com/power-bi/fundamentals/power-bi-browsers#fonts) with Segoe UI for text and DIN for numbers. If unavailable, the browser uses local fallback fonts. A saved gauge font overrides the defaults. Individual text settings take priority. Reset saved font choices to use the new defaults.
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

Open [index.html](index.html) locally in a browser to try LTR, NPS and Closed loop with colours and targets. For NPS Mix, use the packaged visual in Power BI. Its SVG previews and generated @2x PNG previews share the same gauge renderer. The standalone SVGs and Adaptive Card PNG assets contain fixed artwork.

- [LTR SVG](ltr-score.svg) and [NPS SVG](nps-score.svg) include named views for integer scores.
- [Adaptive Card template](adaptive-card/ltr-card.json) uses the [LTR PNGs](adaptive-card/). Supply `score` (integer 0–10), `category`, `customerName`, `submittedAt`, `accountName`, `comment` and `responseUrl`. The card host must allow images from `raw.githubusercontent.com`.

See the [developer guide](docs/development.md) for local builds, tests and releases, or the [Power BI test report instructions](ltrNpsGauge/tests/report.md) for Desktop and Service checks.
