# Power BI regression fixture

[Certification results](#certification-checklist) · [Desktop tests still to run](#desktop-tests-still-to-run)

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

**1.8.6 · Desktop validation pending.** Automated checks passed. The Service tests below cover the installed visual in **CV Visual test**. Its binary identity could not be confirmed. The earlier release and test build share a GUID and version, so repeat the core checks with the exact candidate before submission.

| Candidate | Evidence |
| --- | --- |
| Source | [557cda9](https://github.com/mylokaye/customer-voice-power-bi-viz/commit/557cda966bfbc91d0bf4e6043465b9a6fd005d8b) · Power BI API 5.11.2 · tools 7.2.2 · formattingutils 6.1.2 |
| Local test file | `pbiviz-exports/CustomerVoiceGauge-1.8.6-certification-test.pbiviz` (ignored by Git) |
| SHA-256 | `7b0bf9bda3cd2bb8f35a3346ee97df5a3049f32940321761477131b6d0059407` |
| Build instructions | [Developer guide](../../docs/development.md#certification-checks) · [GitHub Actions passed](https://github.com/mylokaye/customer-voice-power-bi-viz/actions/runs/52577625228) |

### Automated results

- [x] Clean installs with `npm install` and `npm ci`. Dependency audit found zero vulnerabilities.
- [x] Microsoft ESLint configuration, repository lint command, TypeScript and version checks passed.
- [x] Plain `pbiviz package` and audited all-locale packaging passed. The audit detected no external requests. See the Service checks below for live network coverage.
- [x] Audited exports matched byte for byte across clean installs after normalising ZIP timestamps. The test archive passed integrity checks.
- [x] All six unit tests and the Chrome package smoke test passed using a simulated host. The packager flagged Highlight Data and Selection Across Visuals as recommended features.

### Power BI Service results

Tested in reading and editing views. Temporary changes were discarded. The saved **Gauge tests** page retains the all-region baseline. **Drill-through tests** opens with UK and Boundary selected.

- [x] All 14 score scenarios passed for LTR and Closed Loop. Blank showed No data. The numeric cases were −100, −24, 0, 1, 6, 7, 8, 8.5, 9, 10, 35, 100 and 111. LTR changed bands at 7 and 9. Seven days met the default deadline. Out-of-range values stayed visible.
- [x] With zero decimals, LTR displayed 9 for 8.5 and retained Passive. The accessible description exposed the extra percentage as 42%. Direct hover and keyboard tooltip tests were inconclusive.
- [x] Supplied NPS handled blank, negative, zero, positive, scale endpoints and 111. A bound score took precedence over counts, including a blank result. Removing Score restored automatic NPS.
- [x] Missing Mix fields prompted for three counts. Negative and fractional counts showed Invalid counts. A blank group counted as zero alongside valid counts. Valid values restored the display.
- [x] Removing Score with Target and Tooltips still bound allowed the Format pane to open. Removing all fields restored setup instructions. Rebinding Score restored rendering.
- [x] Scenario and Region slicers, native table cross-filtering, multi-selection, clearing selections, Reset to default, page navigation, four simultaneous gauges and reopening the saved page worked.
- [x] Native three-value Gauge and stacked column chart (Region and Promoters) converted to the custom visual and back without display errors. Mix requested missing counts where appropriate.
- [x] LTR focus mode and rendering at Actual size, Fit to page and Fit to width worked. Pointer accuracy at each zoom remains unverified. No console errors were observed during the runs.

#### NPS and NPS Mix

Both gauges agreed with the native NPS card and count table. The all-region Mix description reported 30% detractors, 29.2% passives and 40.8% promoters.

| Selection | Detractors | Passives | Promoters | Responses | Verified NPS |
| --- | ---: | ---: | ---: | ---: | ---: |
| UK | 20 | 25 | 55 | 100 | +35 |
| Germany | 10 | 20 | 70 | 100 | +60 |
| France | 50 | 30 | 20 | 100 | −30 |
| Denmark | 0 | 0 | 100 | 100 | +100 |
| Spain | 100 | 0 | 0 | 100 | −100 |
| Italy | 0 | 100 | 0 | 100 | 0 |
| UK and Germany | 30 | 45 | 125 | 200 | +47.5 |
| All regions | 180 | 175 | 245 | 600 | +10.83 |
| No responses | 0 | 0 | 0 | 0 | Blank |

For zero total responses, NPS displayed **No data**. Mix displayed **0 Responses** with an unavailable NPS. A valid zero NPS remained distinct from an empty total.

#### Target and drill-through results

| Score against target 9 | LTR | NPS | Closed Loop |
| --- | --- | --- | --- |
| 8 and 8.5 | Passive | Off target | On target |
| 9 | Promoter | On target | On target |
| 10 | Promoter | Above target | Off target |

Removing the Closed Loop target or supplying a blank target restored the seven-day deadline. At 8.5 days the status returned to Off target.

- [x] **Eight of eight drill-through paths passed.** From each of LTR, NPS, Closed Loop and NPS Mix, right-clicking the gauge and opening **Response details** returned only the selected region. UK carried score 8.5 and Germany carried 7. Counts and NPS matched the table above. Back preserved the selections.
- [x] With UK and Germany selected together, each bound gauge displayed Select one value and withheld drill-through. Keep the separate aggregate test page free of the Region binding.
- [x] For the No responses region, LTR and Closed Loop offered navigation with a valid scenario score. Count-based NPS and Mix withheld navigation.

#### Open layout issue

**Reproduced at 150 × 105 with the native title enabled.** Power BI left 0 px of drawing height for LTR and NPS, 1 px for Closed Loop and 17 px for Mix. Turning the title off restored 73 px in each mode. Use short titles or disable the native title on compact tiles until Desktop behaviour is confirmed.

With titles off, visible labels stayed within the SVG bounds across the four modes at 100 × 70, 150 × 105, 240 × 168, 400 × 280, 600 × 420, 800 × 200 and 200 × 600. Check legibility and overlaps visually in Desktop.

### Desktop tests still to run

Use a copy of the test report and [Microsoft’s sample report](https://github.com/PowerBi-Projects/PowerBI-visuals/tree/gh-pages/assets). Record Desktop version, language, package hash, result and screenshots of failures. Follow [Microsoft’s submission tests](https://learn.microsoft.com/en-us/power-bi/developer/visuals/submission-testing).

1. [ ] **Confirm the build.** Check the file against the SHA-256 above. Import it into a blank report. If an AppSource version can override the local build, enable Developer mode for the session. Record any uncertainty about which package loaded.
2. [ ] **Recheck the open issue.** At 150 × 105 compare each gauge with title and subtitle enabled, shortened and disabled. Repeat the seven sizes above, minimum page size, focus and mobile layouts. Look for clipping, overlaps, extra scrollbars and misplaced markers. Check pointer accuracy in all three page views.
3. [ ] **Confirm calculations.** Repeat the score, count and target matrices above. Check markers at both scale limits, overlapping target and score, blank and out-of-range targets, conflicting thresholds and custom Closed Loop scales.
4. [ ] **Exercise bindings.** Convert a native three-measure Gauge and stacked column chart both ways. Try missing, excessive and reordered fields, multiple tooltip measures, text, dates, negative and fractional counts, blanks, extreme and non-finite values where possible. Open Format after each change. Check recovery without stale values or exceptions.
5. [ ] **Test filtering.** Apply visual, page and report filters, slicers and chart selections. Check Ctrl, Alt and Shift, Edit interactions, bookmarks and clearing filters. Compare gauge and tooltip totals with a native table.
6. [ ] **Repeat drill-through.** Bind the same unaggregated Region column on all four gauges and the destination. Keep all filters enabled. Repeat UK, Germany, multiple regions and No responses. Check Back, background versus score menus and removal of the drill-through field.
7. [ ] **Validate formatting and tooltips.** Run the [dynamic format fixture](#measure-formatting) above. Compare decimals, percentages, currencies, thousands separators, display units and custom formats against native cards. Test calculation groups if available. Hover each Mix segment and verify counts, percentages, highlighting and zero segments. Check report-page tooltip context.
8. [ ] **Check appearance and accessibility.** Exercise each formatting card and reset, font overrides, line thickness, marker visibility, Mix spacing and centre value, theme inheritance, light, dark and Windows high contrast. Check Tab, Enter, Escape, focus visibility, Narrator and disabled tooltips. Repeat key checks in English, Danish, German, Spanish and French.
9. [ ] **Check upgrades and persistence.** Capture an older report before importing the candidate into a copy. Confirm fields, formatting and interactions survive. Duplicate gauges across pages, change one independently, save, fully close Desktop and reopen the PBIX.
10. [ ] **Check output and performance.** Inspect PDF output. Use Performance Analyzer with representative data, ten or more gauges, rapid filtering and resizing. Record slowdowns, incomplete renders and host export restrictions separately.

### Remaining Service and submission checks

- [x] Service PDF export completed, but the exported report displayed “This visual does not support exporting” in place of the candidate gauge. The scenario slicer rendered. Microsoft documents that uncertified custom visuals are unsupported for PDF export. Repeat and inspect the gauge after certification. See [PDF export limitations](https://learn.microsoft.com/en-us/power-bi/collaborate-share/end-user-pdf?tabs=powerbi-desktop#visuals-that-arent-supported).
- [x] Imported the hash-verified candidate into a fresh Service report. LTR displayed 8.5 as Passive and exposed the correct accessible range. The Service did not expose a runtime package hash, so the running binary could not be independently verified.
- [x] In the candidate report, the scenario slicer changed 8.5 to 8. A page-level filter held 8 after clearing the slicer. Refresh visuals retained the value. No browser console errors were observed during the checks.
- [x] Pinned the LTR visual to a dedicated test dashboard. The tile rendered 8 as Passive. This check covers LTR only.
- [x] Chrome displayed the LTR candidate at 8.5 as Passive. Hover showed Test Score 8.5, Passive and range 7 to <9. NPS displayed 8.5 Off target and Closed Loop displayed 8.5 days Off target. Mix displayed Add three counts with no count fields. Temporary mode changes were discarded.
- [x] Populated NPS Mix in the candidate report with the three response fields. It displayed 600 responses and NPS +10.83. Its accessible description reported 180 detractors (30%), 175 passives (29.2%) and 245 promoters (40.8%). The temporary edit was discarded.
- [x] Static PowerPoint export completed. Its slide image showed the scenario slicer but the gauge area was blank. Repeat after certification and inspect the full presentation. The exported file is local to Downloads.
- [x] Closed Loop in Service edit mode (in-app browser, Boundary). Hover and Enter both showed 8.5 Days, Off target and the range above 7 through 14 days. With the pointer outside, select the visual title, press Enter and Tab until the gauge outline appears. Enter opened the tooltip and Escape dismissed it, returning focus to the visual container.
- [x] NPS Mix pointer sweep across the arcs showed Detractors 180 (30%), Passives 175 (29.2%) and Promoters 245 (40.8%). The summary showed 600 responses and NPS +10.83.
- [x] Report-page filter context passed in Closed Loop. A temporary native Test Score card was blank on its own page and matched Boundary (8.5 by hover) and Eight (8 by keyboard) as a tooltip. Restored Auto, removed the temporary page and count bindings, and verified one page with Boundary at 8.5 Days. No report save.
- [x] Monitored the active Closed Loop sandbox by matching the visual frame to its browser debugging session. No request starts or WebSocket creations were observed during pointer movement, keyboard tooltip activation and dismissal, and the change from Eight to Boundary. This covers that interaction window only.
- [ ] Check startup and other modes with frame-specific network monitoring. The earlier report-load capture could not attribute host traffic to the visual.
- [ ] Repeat in Edge, which was unavailable. Recheck pointer behaviour after slicer changes and rapid jumps between Mix arcs. Some automated moves showed a previous value or no tooltip. The continuous sweep passed. Also check resizing because the Mix gauge appeared clipped with a temporary viewport override and rendered fully again at the original size.
- [ ] Repeat PDF and static PowerPoint exports after certification.
- [ ] Record Desktop findings and resolve or document the compact-title issue. Confirm Partner Center approval and review [Microsoft’s certification requirements](https://learn.microsoft.com/en-us/power-bi/developer/visuals/power-bi-custom-visuals-certified#certification-requirements).
- [x] Created and published lowercase `certification` at tested source commit `557cda966bfbc91d0bf4e6043465b9a6fd005d8b`. Keep the branch frozen and retain the exact submitted package and hash. If source changes before submission, rebuild and retest before updating the branch.
