import { SpoolElement } from './spool-element.js';
import { cameraState, mediaUrl } from './media-element.js';

const labels = {
    de: {
        camera: 'Snapmaker U1 Kamera', missing: 'Kein Stream-Datenpunkt ausgewählt',
        waiting: 'Keine gültige HTTP(S)-Stream-URL', streamError: 'Kamerabild konnte nicht geladen werden', offline: 'Drucker nicht erreichbar',
        fullscreen: 'Vollbild', exit: 'Vollbild verlassen', fullscreenError: 'Vollbild in dieser Ansicht nicht verfügbar',
    },
    en: {
        camera: 'Snapmaker U1 Camera', missing: 'No stream state selected',
        waiting: 'No valid HTTP(S) stream URL', streamError: 'Camera image could not be loaded', offline: 'Printer unavailable',
        fullscreen: 'Fullscreen', exit: 'Exit fullscreen', fullscreenError: 'Fullscreen is unavailable in this view',
    },
};

const css = `
:host{display:block;width:100%;height:100%;font-family:var(--u1-font-family,Arial,sans-serif);font-size:var(--u1-font-size,14px);color:var(--u1-text-color,#eaf0f5)}
*{box-sizing:border-box}
.frame{position:relative;isolation:isolate;width:100%;height:100%;overflow:hidden;border-radius:10px;background:var(--u1-panel-color,#10151c)}
.frame:fullscreen{width:100%;height:100%;border-radius:0;background:#000}
img,iframe{display:block;width:100%;height:100%;border:0;object-fit:contain}
.placeholder{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:12px;color:inherit;background:var(--u1-panel-color,#10151c)}
button{position:absolute;z-index:2;top:6px;right:6px;width:44px;height:44px;border:0;border-radius:8px;background:#10151c;color:#fff;font-size:20px;cursor:pointer}
button:focus-visible{outline:2px solid #fff;outline-offset:-4px}
.notice{position:absolute;z-index:1;right:6px;bottom:6px;max-width:calc(100% - 12px);padding:6px 9px;border-radius:6px;background:#10151c;color:#fff}
[hidden]{display:none}
`;

function node(tag, name) {
    const element = document.createElement(tag);
    if (name) element.className = name;
    return element;
}

export class CameraElement extends SpoolElement {
    _sync() {
        const id = cameraState('', this._settings.cameraStateId);
        if (!this.isConnected || !this._socket || !id) {
            if (this._subscription) this._stop();
            this.render();
            return;
        }
        const instance = this._settings.instance || 'snapmaker-u1.0';
        const connectionId = /^snapmaker-u1\.\d+$/.test(instance) ? `${instance}.info.connection` : '';
        const ids = [...new Set([id, connectionId].filter(Boolean))];
        const key = JSON.stringify(ids);
        if (this._subscription?.key === key) {
            this.render();
            return;
        }
        if (this._subscription) this._stop();
        const sub = { id, ids, key, connectionId, socket: this._socket, seen: new Set() };
        sub.handler = (key, state) => {
            if (this._subscription !== sub || !ids.includes(key)) return;
            sub.seen.add(key);
            this._values.set(key, state?.val ?? null);
            this.render();
        };
        this._subscription = sub;
        try {
            Promise.resolve(sub.socket.subscribeState(sub.ids, sub.handler)).catch(() => {});
            for (const stateId of ids) Promise.resolve(sub.socket.getState(stateId)).then(state => {
                if (this._subscription === sub && !sub.seen.has(stateId)) {
                    this._values.set(stateId, state?.val ?? null);
                    this.render();
                }
            }).catch(() => {});
        } catch { this._stop(); }
        this.render();
    }

    _fullscreen() {
        return this.shadowRoot.fullscreenElement === this._camera.frame || document.fullscreenElement === this._camera.frame;
    }

    _labels() {
        return labels[String(this._socket?.systemLang || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'];
    }

    _updateButton() {
        const { button } = this._camera;
        const t = this._labels();
        const fullscreen = this._fullscreen();
        button.textContent = fullscreen ? '↙' : '⛶';
        button.title = fullscreen ? t.exit : t.fullscreen;
        button.setAttribute('aria-label', button.title);
    }

    async _toggleFullscreen() {
        const { frame, notice } = this._camera;
        notice.hidden = true;
        try {
            if (this._fullscreen()) await document.exitFullscreen();
            else await frame.requestFullscreen();
        } catch {
            if (this.isConnected) {
                notice.textContent = this._labels().fullscreenError;
                notice.hidden = false;
            }
        }
        this._updateButton();
    }

    render() {
        if (!this.isConnected || !this.shadowRoot) return;
        if (!this._camera) {
            const style = node('style');
            style.textContent = css;
            const frame = node('section', 'frame');
            const placeholder = node('div', 'placeholder');
            const button = node('button');
            button.type = 'button';
            button.addEventListener('click', () => { void this._toggleFullscreen(); });
            frame.addEventListener('fullscreenchange', () => this._updateButton());
            const notice = node('div', 'notice');
            notice.setAttribute('role', 'status');
            notice.hidden = true;
            frame.append(placeholder, button, notice);
            this.shadowRoot.replaceChildren(style, frame);
            this._camera = { frame, placeholder, button, notice, media: null, url: '', mode: '', failed: false };
        }

        const c = this._camera;
        const t = this._labels();
        const id = this._subscription?.id;
        const raw = this._values.get(id);
        const offline = this._subscription?.connectionId && this._values.get(this._subscription.connectionId) === false;
        const url = !offline && typeof raw === 'string' && /^https?:\/\//i.test(raw.trim()) ? mediaUrl(raw) : '';
        const mode = this._settings.cameraMode === 'mjpeg' ? 'mjpeg' : 'iframe';
        c.frame.setAttribute('aria-label', t.camera);
        if (c.url !== url || c.mode !== mode) {
            c.media?.remove();
            c.media = null;
            c.failed = false;
            c.notice.hidden = true;
            c.url = url;
            c.mode = mode;
            if (url) {
                const media = node(mode === 'iframe' ? 'iframe' : 'img');
                if (mode === 'iframe') {
                    media.setAttribute('allow', 'autoplay; fullscreen');
                    media.setAttribute('allowfullscreen', '');
                } else {
                    media.addEventListener('load', () => {
                        if (c.media === media && c.failed) { c.failed = false; this.render(); }
                    });
                    media.addEventListener('error', () => {
                        if (c.media === media) { c.failed = true; this.render(); }
                    });
                }
                media.src = url;
                c.media = media;
                c.frame.prepend(media);
            }
        }
        if (c.media) {
            if (mode === 'iframe') c.media.title = t.camera;
            else c.media.alt = t.camera;
        }
        c.placeholder.textContent = offline ? (t.offline || labels.en.offline) : c.failed ? t.streamError : cameraState('', this._settings.cameraStateId) ? t.waiting : t.missing;
        c.placeholder.hidden = !!url && !c.failed;
        c.button.hidden = !url || c.failed;
        c.button.disabled = c.button.hidden;
        this._updateButton();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        if (this._camera) {
            this._camera.media?.remove();
            this._camera.media = null;
            this._camera.url = '';
            this._camera.failed = false;
            this._camera.notice.hidden = true;
        }
    }
}
