# Customer Voice Gauge

## 1.8.6 — 2026-12-29

- Show **No data** for count-based NPS when the model returns zero total responses across multiple categories.
- Use the same default NPS precision in both modes and enable decimal places when NPS is the centre of NPS Mix.
- Fit the setup instructions to compact tiles in all five languages.
- Separate scoring, colour and formatting logic from rendering and remove unused D3 dependencies.
- Add DAX examples and a troubleshooting guide for report authors.

## 1.8.5 — 2026-12-28

- Package a 256 × 256 transparent gauge icon for high-density displays.
- Remove the standalone preview, score SVGs and Adaptive Card assets.

## 1.8.4 — 2026-12-28

- Replace the Visualizations pane icon with a transparent three-colour gauge. Include the 2048 × 2048 master in the repository.

## 1.8.3 — 2026-12-28

- Rename the visual and release package to Customer Voice Gauge. Keep the existing Power BI identifier so reports can upgrade in place.
- Use Segoe UI for labels and DIN for numbers with system fallbacks. Remove bundled fonts and remote font requests.
- Update setup instructions, sample data and package tests for all four modes.

## 1.8.2 — 2026-12-28

- Align the NPS Mix arc, callout and badge with the other gauges by sharing the scale row and responsive text sizing.

## 1.8.1 — 2026-12-28

- Calculate NPS from the three NPS Mix counts when Score is unbound.

## 1.8.0 — 2026-12-28

- Add NPS Mix with three count fields, segmented arcs, native hover tooltips and keyboard navigation.
- Configure the centre, segment colours, spacing, highlighting and tooltip percentages. Hide markers and scale labels in Mix mode.

## 1.7.0 — 2026-12-28

- Pass a single category to the native context menu for drill-through. Use model totals or request a single value for multiple categories.

## 1.6.4 — 2026-12-28

- Reduce whitespace around the gauge and reclaim the space below it when scale labels are hidden.

## 1.6.3 — 2026-12-27

- Match colour labels to the selected mode and hide the unused middle colour in Closed Loop.
- Turn off Bold by default for the status label. Preserve explicit formatting and the callout weight.

## 1.6.2 — 2026-12-27

- Preview target lines in the live LTR, NPS and Closed Loop examples.
- Draw the Target measure as a radial line behind the current score dot in all three modes. Add independent visibility, thickness and colour controls with high-contrast support.

## 1.6.1 — 2026-12-27

- Use a charcoal arc and green marker for better visibility in the Power BI Visualizations pane.
- Remove the duplicate measure caption in large gauges. Keep the native Power BI title, tooltip and accessible label.

## 1.6.0 — 2026-12-27

- Add English, German, Danish, French and Spanish resources for the field wells, format pane, status messages and tooltips.
- Style the callout, status and scale labels independently. Configure callout display units and precision without changing the numeric classification.
- Control current-score marker visibility, size and colour, and turn tooltips on or off.
- Test all five language packs, long labels, formatting overrides and score-only compatibility in the packaged visual.

## 1.4.0 — 2026-12-27

- Add optional Target and Tooltips measure fields while retaining the score-only mapping.
- Compare NPS and Closed Loop with a dynamic goal. Keep LTR survey bands fixed and show the comparison in the tooltip.
- Require numeric scores and targets. Explain invalid targets, adjusted thresholds and out-of-scale scores in the tooltip and accessible description.
- Support reopening a dismissed tooltip with Enter. Add regression tests for field order, changing targets, formatting and keyboard access.

## 1.3.0 — 2026-12-27

- Add Auto surface mode with report sentiment colours, a configurable font and priority for saved colour overrides and high contrast.
- Adapt the gauge to compact tiles and larger report canvases. Large gauges show the measure name.
- Honour host interaction permissions and refresh the measure format on data updates.
- Exercise the packaged visual in Chrome before publishing.

## 1.2.5 — 2026-12-27

- Pass the bound score measure to Power BI for data-point context menus and tooltips. Keep the background menu separate.
- Show native tooltips on keyboard focus and dismiss them with Escape. Announce scale bounds and the status range to screen readers.
- Apply the report high-contrast palette to the landing page, focus outline, marker and no-data state.
- Pin patched WebSocket and UUID dependencies for the development server.

## 1.2.3 — 2026-12-27

- Classify decimal scores before display rounding. An LTR of 8.5 is Passive. With default NPS settings, 18.5 is On target.
- Use Microsoft's Power BI formatting utility for the measure format and locale. Fit longer values inside the gauge.
- Keep the original measure value visible when the marker reaches a scale limit.
- Link the Adaptive Card template to the repository's LTR images.
- Synchronise package versions and publish a single versioned Power BI package per release.
