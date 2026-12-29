# Customer Voice Gauge for Power BI

![Customer Voice Gauge for Power BI showing an LTR of 9, a mix of 200 responses, NPS of +35 and a four-day follow-up time](docs/graphics/Customer-Voice-Gauge.png)

Show how customers rated their experience and how quickly your team followed up. Choose **Likelihood to Recommend (LTR)**, **Net Promoter Score (NPS)**, **NPS Mix** or **Closed loop** in the same visual.

[Download the Power BI visual](https://github.com/mylokaye/customer-voice-power-bi-viz/releases/latest) · [Get started](#get-started) · [Report settings](docs/report-setup.md)

## Core features

### Calculate NPS from response counts

Use your existing NPS measure or supply counts of detractors, passives and promoters. The gauge recalculates NPS when readers filter the report. With those counts available, you need no separate DAX measure.

### See the mix behind the score

Two teams can have the same NPS and very different customer feedback. NPS Mix shows each group’s share of responses. Hover over a segment for its count and percentage. Choose the total response count or NPS for the centre.

### Compare performance with a target

The dot marks the current score and the line marks your goal. Use a target measure to vary the goal by team or period. Closed loop measures follow-up time in days, where a lower value is better.

## Get started

1. In **Visualizations → … → Import a visual from a file**, select the downloaded `.pbiviz`. The former LTR, NPS & Closed Loop Gauge uses the same visual ID. Accept the update prompt to keep existing field bindings.
2. Add **Customer Voice Gauge** to the canvas. Under **Format visual → Visual → Gauge settings → Visual mode**, choose a mode.
3. Drag fields from your own semantic model into the wells below. Use the same report filters for the score and its target.

| Mode | Score | Response fields | Optional Target |
| --- | --- | --- | --- |
| LTR | Individual rating or average rating | — | Rating goal |
| NPS | Existing NPS measure or leave empty to calculate | Three group counts when Score is empty | NPS goal |
| Closed loop | Follow-up time in days | — | Maximum days |
| NPS Mix | Leave empty | Three group counts | Ignored |

Add extra measures to **Tooltips** to retain their model formatting.

For count-based NPS and NPS Mix, use **Detractors** (ratings 0–6), **Passives** (7–8) and **Promoters** (9–10). If your model has one row per response and a 0/1 column for each group, select **Sum** for each column.

Starting with individual ratings? [Copy the DAX measures](docs/report-setup.md#dax-measures-for-individual-ratings) or [troubleshoot the gauge](docs/report-setup.md#troubleshooting).

## Other features

- Drill through to a detail page for a single selected category.
- Set NPS thresholds, follow-up deadlines and scale limits.
- Adjust segment spacing, hover highlighting, colours, fonts and labels.
- Use report theme colours, light and dark surfaces, or high contrast.
- Navigate tooltips by keyboard and use compact layouts for small tiles.
- Display controls in English, Danish, French, German or Spanish.

[Detailed settings](docs/report-setup.md) · [Developer guide](docs/development.md) · [Release notes](CHANGELOG.md)
