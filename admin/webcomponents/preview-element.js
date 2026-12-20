import { CameraElement } from './camera-element.js';

const labels = {
    de: {
        offline: 'Drucker nicht erreichbar', camera: 'Snapmaker U1 Druckvorschau', missing: 'Keine Snapmaker-U1-Instanz ausgewählt',
        waiting: 'Kein Vorschaubild für diesen Druckauftrag', streamError: 'Vorschaubild konnte nicht geladen werden',
        fullscreen: 'Vollbild', exit: 'Vollbild verlassen', fullscreenError: 'Vollbild in dieser Ansicht nicht verfügbar',
    },
    en: {
        offline: 'Printer unavailable', camera: 'Snapmaker U1 Print Preview', missing: 'No Snapmaker U1 instance selected',
        waiting: 'No thumbnail for this print job', streamError: 'Thumbnail could not be loaded',
        fullscreen: 'Fullscreen', exit: 'Exit fullscreen', fullscreenError: 'Fullscreen is unavailable in this view',
    },
};

/** Reuse the image and fullscreen renderer, but bind only to the native job thumbnail. */
export class PreviewElement extends CameraElement {
    set settings(value) {
        const input = value || {};
        const instance = typeof input.instance === 'string' ? input.instance.trim() : '';
        const cameraStateId = /^snapmaker-u1\.\d+$/.test(instance) ? `${instance}.printer.job.previewUrl` : '';
        super.settings = { ...input, instance, cameraStateId, cameraMode: 'mjpeg' };
    }
    get settings() { return super.settings; }

    _labels() {
        return labels[String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'];
    }
}
