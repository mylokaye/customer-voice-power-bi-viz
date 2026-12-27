# Readiness Gauge

Run `npm ci` with Node 24 and `npm start` for the Power BI Developer Visual. Reload visual code in the report after starting the server. Check https://localhost:8080/assets/status for local certificate issues.

With no field, the preview shows 7 Ready. Bind a numeric measure to Value. Blank values show No data. Format visual → Visual → Gauge axis defaults to 0–100% for percentages and 0–10 otherwise. Edit the wording under Status label → Text. The marker clamps to the scale while the number retains the actual value.

Run `npm run build` for lint, type checking and a package in dist. Restart the dev server after packaging because both use .tmp/drop.

The canvas is transparent. Use Format visual → General → Effects → Background for colour and transparency. For a dark panel, use #0D1923 at 0% transparency.

The value uses the measure format and Power BI locale. Turn off Auto minimum or Auto maximum to reveal its manual value. Turning Auto back on ignores the saved value until you switch it off again. Enter manual bounds in raw units, e.g. 0 and 1 for 0% to 100%.

Format visual → Visual → Colors controls Fill color from the minimum to the marker, Track color (#E4E7EE by default) underneath the fill, and Marker color. All three accept conditional formatting through fx.

Callout value and Status label each have their own font, size and color under Format visual → Visual. Sizes scale with the gauge and shrink to fit each line independently. Existing visuals inherit the previous shared text color until overridden.

Both text cards support bold, italic and underline. Callout value also provides Display units (None by default, Auto, Thousands, Millions, Billions or Trillions) and Decimal places (0–15, clear to use the measure format). Auto leaves percentages unscaled. These settings only change the displayed number.

## Installation

Download the .pbiviz from the [latest release](https://github.com/mylokaye/power-bi-viz/releases/latest). In Power BI, choose **Import a visual from a file** and select the package. To display a dynamic label, use **Status label → Text → fx → Field value** and select a text measure.

## Versioning

See the [changelog](CHANGELOG.md). Update it and commit the release changes before running `npm version patch`, `npm version minor` or `npm version major` from a clean checkout. npm creates the version commit and tag. The version script maps v1.0.0 to Power BI 1.0.0.0 and keeps the visual GUID stable.

Run `npm run build` to check the versions and package the visual. Push the commit and matching tag together to main. The release workflow publishes the package for new versions.

Under Format visual → Visual → Gauge axis, turn on **Curved** for a 225° arc. The default is a 180° semicircle. Both use the same minimum, maximum and measure.
