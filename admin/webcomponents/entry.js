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
