# Snapmaker U1 Spoolman / AFC for VIS 1

[Deutsch](README-de.md)

Pre-release version 0.0.2 for a test server. Version 0.0.1 was exercised on a test server; the color and animation fixes in 0.0.2 still need verification there. It has not been published to npm.

## Requirements

VIS 1.6.1, js-controller 7.2.5 and Snapmaker U1 adapter 0.0.14; Spoolman must be configured in the main adapter. The widget reads native states and does not write data. A browser with ES modules and Web Components is required; the VIS 1 Cordova app is not supported by its host.

## Test installation

In ioBroker Admin, enable expert mode, open **Adapters → Install from custom URL**, and select this repository's GitHub address. Create an instance of this widget adapter if one is not created automatically, then restart VIS. In the VIS editor, add the widget from the **Web components** set and select the Snapmaker U1 instance. Start with a test view and check multiple widget instances, view changes and restarts.

The widget warns that displayed values may be stale when the connection is unavailable. If nominal capacity is missing, it does not invent a fill level. The warning thresholds are below 300 g (yellow) and below 100 g (red). Optional rotation indicates a print in progress and the selected AFC lane; it does not measure actual filament movement. Lane selection still needs confirmation on the printer. The radius and 3D view are approximations using uniform spool geometry.

Filament colors accept six-digit RGB and eight-digit RGBA hex codes, with or without `#`. The widget displays the RGB part opaquely to match the AFC color; it does not visualize filament transparency.

## Appearance

Each widget has its own appearance settings: automatic, light or dark base theme; panel, card, text, secondary text, warning and alarm colors; font selection or a custom font family, size, weight, italic and underline. Empty color fields use the base theme. A custom font family overrides the selection; the font must be installed or otherwise available on the display device. Filament colors continue to come from Spoolman. Check contrast when choosing custom colors. These editor settings still require testing in VIS 1.6.1.

## Development

Run `npm ci` and `npm test` in this repository. This package is independent and does not require the VIS 2 version. The source code is MIT licensed; see [LICENSE](LICENSE).

