import { SpoolElement } from './spool-element.js';
class Vis1SpoolElement extends SpoolElement {}
if (!customElements.get('snapmaker-u1-vis1-spools')) customElements.define('snapmaker-u1-vis1-spools', Vis1SpoolElement);

