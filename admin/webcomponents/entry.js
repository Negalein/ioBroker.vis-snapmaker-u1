import { SpoolElement } from './spool-element.js';
class Vis1SpoolElement extends SpoolElement {}
if (!customElements.get('snapmaker-u1-vis1-spools')) customElements.define('snapmaker-u1-vis1-spools', Vis1SpoolElement);

import { OverviewElement } from './overview-element.js';
class Vis1OverviewElement extends OverviewElement {}
if (!customElements.get('snapmaker-u1-vis1-overview')) customElements.define('snapmaker-u1-vis1-overview', Vis1OverviewElement);

import { MediaElement } from './media-element.js';
class Vis1MediaElement extends MediaElement {}
if (!customElements.get('snapmaker-u1-vis1-media')) customElements.define('snapmaker-u1-vis1-media', Vis1MediaElement);


import { CompactElement } from './compact-element.js';
class Vis1CompactElement extends CompactElement {}
if (!customElements.get('snapmaker-u1-vis1-compact')) customElements.define('snapmaker-u1-vis1-compact', Vis1CompactElement);

import { CameraElement } from './camera-element.js';
class Vis1CameraElement extends CameraElement {}
if (!customElements.get('snapmaker-u1-vis1-camera')) customElements.define('snapmaker-u1-vis1-camera', Vis1CameraElement);

import { TemperatureElement } from './temperature-element.js';
class Vis1TemperatureElement extends TemperatureElement {}
if (!customElements.get('snapmaker-u1-vis1-temperature')) customElements.define('snapmaker-u1-vis1-temperature', Vis1TemperatureElement);

import { ControlElement } from './control-element.js';
class Vis1ControlElement extends ControlElement {}
if (!customElements.get('snapmaker-u1-vis1-control')) customElements.define('snapmaker-u1-vis1-control', Vis1ControlElement);

import { PreviewElement } from './preview-element.js';
class Vis1PreviewElement extends PreviewElement {}
if (!customElements.get('snapmaker-u1-vis1-preview')) customElements.define('snapmaker-u1-vis1-preview', Vis1PreviewElement);

import { HistoryElement } from './history-element.js';
class Vis1HistoryElement extends HistoryElement {}
if (!customElements.get('snapmaker-u1-vis1-history')) customElements.define('snapmaker-u1-vis1-history', Vis1HistoryElement);
