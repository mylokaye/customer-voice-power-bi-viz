# Customer Voice Gauge settings

[Get started](../README.md#get-started)

## Calculate NPS from counts

Select **NPS**, leave **Score** empty and bind **Detractors**, **Passives** and **Promoters**. Use one count measure per group, or **Sum** each group’s 0/1 indicator column if your model has one row per response. Count each valid response exactly once. The gauge calculates 100 × (promoters − detractors) / total responses after filtering. A zero total shows No data. A bound Score takes priority even if its result is blank. Target and threshold settings work as before.

### DAX measures for individual ratings

These examples assume one row per response and a numeric rating in `'Responses'[LTR]`. Replace the table and column names with yours. If your table contains several survey questions, filter to the recommendation question first. Create each measure separately with **New measure**.

```dax
Detractors =
COALESCE (
    CALCULATE (
        COUNTROWS ( 'Responses' ),
        KEEPFILTERS ( 'Responses'[LTR] IN { 0, 1, 2, 3, 4, 5, 6 } )
    ),
    0
)
```

```dax
Passives =
COALESCE (
    CALCULATE (
        COUNTROWS ( 'Responses' ),
        KEEPFILTERS ( 'Responses'[LTR] IN { 7, 8 } )
    ),
    0
)
```

```dax
Promoters =
COALESCE (
    CALCULATE (
        COUNTROWS ( 'Responses' ),
        KEEPFILTERS ( 'Responses'[LTR] IN { 9, 10 } )
    ),
    0
)
```

The lists include zero and exclude blanks, fractional ratings and out-of-range values. `KEEPFILTERS` preserves any rating filter already on the report. Add the three measures to their matching fields and leave **Score** empty for automatic NPS or NPS Mix.

If you also need NPS for a native card or another visual, create this optional measure. It returns a blank when there are no valid ratings.

```dax
NPS =
VAR TotalResponses = [Detractors] + [Passives] + [Promoters]
RETURN
    DIVIDE ( 100 * ( [Promoters] - [Detractors] ), TotalResponses )
```

Format **NPS** as a decimal number in points. To use it in the gauge, select **NPS** mode and bind it to **Score**. Leave the three count fields empty in this configuration.

## NPS Mix

Add **Detractors** (LTR 0–6), **Passives** (7–8) and **Promoters** (9–10) as three whole-number count measures. Select **Gauge settings → Visual mode → NPS Mix**. Score and Target are ignored.

Each segment represents its share of the total. Hover for counts and percentages, or focus the gauge and use the left and right arrows. Enter returns to the summary and Escape dismisses the tooltip. Use default tooltips for the segment details. The centre shows the total or 100 × (promoters − detractors) / responses. The label follows the selected value.

Under **NPS Mix**, set the centre, response count visibility, percentage visibility, hover highlighting, colours and spacing (0–8 degrees). The existing callout and status controls style the text. With a bound count field, a blank counts as zero. Missing fields and invalid counts show prompts. Zero responses have no NPS.

NPS Mix reserves space for the scale labels so the arcs align in equal-sized tiles.

NPS calculated from counts shows up to two decimal places in both modes. To set a fixed precision, use **Callout value → Decimal places** on each visual. In NPS Mix, select **Centre value → NPS score** first. Response counts stay whole. The setting only changes the callout, so the tooltip keeps its default precision and classification uses the underlying score.

## Drill-through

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

Available in LTR, NPS and Closed loop. The round dot shows the score. The short line shows the target when both values are available and the target is valid. When they coincide, the dot sits on top of the line.

![Three LTR examples showing score 9 against target 8, score 9 against target 9, and score 10 against target 10](images/target-marker.png)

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

## Troubleshooting

| What you see | What to check |
| --- | --- |
| **No data** despite having counts | Remove the field from **Score** to calculate NPS from counts. A bound measure that returns a blank still takes priority. Check the three counts under the current filters. Zero total responses leave NPS undefined, while equal promoter and detractor counts with a positive total give an NPS of 0. |
| **Add three counts** or **Invalid counts** | Bind all three groups, including any with zero responses. Use non-negative whole numbers. For 0/1 indicators, select **Sum**. **Count** also counts rows containing zero. |
| NPS looks like a percentage or falls in the wrong band | Compare the raw measure with a native table. Both **Score** and **Target** use points from −100 to +100. For +25, supply `25`. If the measure returns `0.25`, multiply it by 100 and remove percentage formatting. |
| The target line is missing | Check **Target marker → Show** and confirm that **Score** or calculated NPS has a value. The target must be numeric and within the scale. A blank or out-of-range target restores the saved bands. NPS Mix ignores targets. |
| **Select one value** or no drill-through destination | Select one nonblank category in a slicer. Use the same unaggregated column in the gauge and destination filters, then right-click the score. Multiple categories can display a model total but cannot identify one destination category. Remove **Drill-through** if you only need an aggregate. |
