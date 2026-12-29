# Power BI regression fixture

## Customer Voice Gauge with report data

Use the [field assignments](../../README.md#get-started) with your own model. Check the visual name, default fonts and saved font overrides.

1. Compare NPS and NPS Mix at equal sizes. Check each segment against the corresponding count in a native table. Confirm the arcs and badges align.
2. Add the same category to both gauges’ Drill-through fields. Select one category in a slicer and check that the counts, response total and NPS agree with the filtered table.
3. Add the category to the destination page’s drill-through filters. Right-click each gauge value and verify that the destination shows only records for the selected category.

## Measure formatting

Create a blank Desktop report. Use New table for each expression.

```dax
Scores = DATATABLE("Case", STRING, "Points", DOUBLE, {
    {"Blank", BLANK()}, {"Negative", -24}, {"Zero", 0}, {"One", 1},
    {"Boundary", 8.5}, {"Promoter", 9}, {"Over", 111}
})
```

```dax
Display = DATATABLE("Style", STRING, {{"Decimal"}, {"Percent"}})
```

Create a measure and set its format to Dynamic using the second expression.

```dax
Test score = SELECTEDVALUE(Scores[Points])
```

```dax
SWITCH(SELECTEDVALUE('Display'[Style]), "Percent", "0%", "0.0")
```

Use single-select slicers for Case and Style. Bind Test score to a native card and three gauges for LTR, NPS and Closed loop. For upgrade tests, save a copy with the earlier package before importing the build under test. Repeat the checks after publishing to a test workspace.

- Compare the card, gauge and tooltip while changing Style on One. Expect 1.0 and 100% in en-US. The LTR band stays Detractor. Repeat with a calculation group that changes the format if available.
- Check Blank, Zero, Negative and Over. Only Blank shows No data. Out-of-range values remain visible with the marker at a limit. Boundary is Passive for LTR.
- Save a bookmark on Promoter. Change a report filter, restore the bookmark and reset to default. Check the tooltip and status follow the displayed value.
- Check saved mode, thresholds, colours and explicit Light/Dark settings after upgrade. Change report sentiment colours under Auto. Verify a saved colour stays fixed, then reset it. Check high contrast.
- Attach a report-page tooltip. Compare its filter context with the native card. Check background and marker menus separately. Verify keyboard focus, Escape and screen-reader bounds.
- Resize to 150 × 105, 240 × 168 and 400 × 280. Check compact status, normal scale and a single native title at every size. Repeat in mobile layout and focus mode. Inspect PDF and PowerPoint exports for clipped labels.

## Targets and tooltip measures (1.4.0 and later)

Check the score-only cases before adding fields. Create these measures separately.

```dax
Test goal = IF(SELECTEDVALUE('Display'[Style]) = "Decimal", 9, BLANK())
```

```dax
Test share = 0.42
```

Format Test share as a percentage. Bind Test goal to Target and Test share to Tooltips.

- Select Boundary and Decimal. Expect 8.5 to show Passive for LTR, Off target for NPS and On target for Closed Loop. Verify 42% appears in the default tooltip.
- Change Style to Percent. The blank goal restores saved thresholds. Closed Loop returns to Off target because the raw score is still 8.5 days.
- Select Decimal and Promoter. NPS at 9 equals the goal and should read On target.
- Verify the report-page tooltip receives the current filters. Return to the default tooltip and check Enter and Escape.
- Remove Target first, then Tooltips. Confirm the original thresholds, format settings and score binding survive. Repeat in reverse order.

## Formatting and languages (1.6.0 and later)

1. Import the new package into a copy of the report and confirm the score, target, extra measures and existing format settings persist.
2. Change the shared font, override the status font, then reset the status card. Confirm the scale and score keep their own styles.
3. Set decimal places to zero on Boundary. Confirm the LTR band remains Passive and the tooltip retains the original precision.
4. Test the current-score marker and tooltip switches. Check high contrast with custom colours.
5. Repeat in the five supported Power BI languages. Check the onboarding hint, field names, format pane, compact status, day label and blank score.

## Title, icon and target line

- Confirm the Visualizations pane shows a coral, amber and teal gauge with rounded ends. Enable the native title and resize the gauge. Only one title should appear.
- With Decimal selected, choose Promoter. The LTR score and goal both equal 9. Check the line crosses the arc behind the score dot. Switch to Boundary to separate them.
- Change target thickness and colour, then hide the target line. Confirm the score dot, tooltip and classification are unchanged.
- Select Percent to return a blank goal. Check that the line disappears and the configured bands apply. Repeat with a goal beyond the axis maximum.
- Check the line in high contrast, at both scale limits and with a custom Closed Loop scale.

## Certification checklist

Run [Microsoft’s submission tests](https://learn.microsoft.com/en-us/power-bi/developer/visuals/submission-testing) in Power BI Desktop and the Service using the [Microsoft sample report](https://github.com/PowerBi-Projects/PowerBI-visuals/tree/gh-pages/assets). Record the commit, package SHA-256, host version, language, results and any exceptions for each run.

- [ ] Convert a stacked column chart and native gauge to this visual and back. Check field assignments.
- [ ] Try every mode with valid, missing, excessive, blank and invalid fields. Remove fields in different orders and open the Format pane after each change.
- [ ] Test visual, page and report filters, slicers, selections from other charts, modifier keys and drill-through. Verify totals against a table.
- [ ] Resize to minimum and large sizes in every page view. Check multiple instances across pages and pin a tile to a dashboard.
- [ ] Run the formatting, localisation, high contrast and upgrade checks above. Compare saved settings and formatted numbers against the previous release.
- [ ] Check keyboard navigation, tooltips, PDF and PowerPoint output. Confirm completed renders with no missing elements, console exceptions or external requests from the visual.
