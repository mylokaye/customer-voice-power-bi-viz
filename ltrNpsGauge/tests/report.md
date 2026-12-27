# Power BI regression fixture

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

Use single-select slicers for Case and Style. Bind Test score to a native card and three gauges, one per mode. Keep a copy with 1.2.5 before importing 1.3.0. Repeat the checks after publishing to a test workspace.

- Compare the card, gauge and tooltip while changing Style on One. Expect 1.0 and 100% in en-US. The LTR band stays Detractor. Repeat with a calculation group that changes the format if available.
- Check Blank, Zero, Negative and Over. Only Blank shows No data. Out-of-range values remain visible with the marker at a limit. Boundary is Passive for LTR.
- Save a bookmark on Promoter. Change a report filter, restore the bookmark and reset to default. Check the tooltip and status follow the displayed value.
- Check saved mode, thresholds, colours and explicit Light/Dark settings after upgrade. Change report sentiment colours under Auto. Verify a saved colour stays fixed, then reset it. Check high contrast.
- Attach a report-page tooltip. Compare its filter context with the native card. Check background and marker menus separately. Verify keyboard focus, Escape and screen-reader bounds.
- Resize to 150 × 105, 240 × 168 and 400 × 280. Check compact status, normal scale and expanded caption. Repeat in mobile layout and focus mode. Inspect PDF and PowerPoint exports for clipped labels.

## Upgrade to 1.4.0

Save a copy with 1.3.0 and import 1.4.0 over the existing visual. Check the score-only cases before adding fields. Create these measures separately.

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

## Upgrade to 1.6.0

1. Save a copy of the 1.4.0 report. Import 1.6.0 and confirm the score, target, extra measures and existing format settings persist.
2. Change the shared font, override the status font, then reset the status card. Confirm the scale and score keep their own styles.
3. Set decimal places to zero on Boundary. Confirm the LTR band remains Passive and the tooltip retains the original precision.
4. Test the current-score marker and tooltip switches. Check high contrast with custom colours.
5. Repeat in the five supported Power BI languages. Check the onboarding hint, field names, format pane, compact status, day label and blank score.
