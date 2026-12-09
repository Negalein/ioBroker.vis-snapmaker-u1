/* The VIS 1 widget-set wrapper supports both the legacy and web-component hosts. */
(function (root) {
    'use strict';
    if (!root.vis || !root.vis.binds) return;
    var vis = root.vis;
    var tag = 'snapmaker-u1-vis1-spools';
    var templateIds = ['tplSnapmakerU1Spools', 'tplWebComponent_snapmaker-u1-vis1-spools', 'tplSnapmakerU1Overview', 'tplSnapmakerU1Media'];
    var fields = ['instance','animate','batteryOid','camera1State','camera2State','camera1Mode','camera2Mode','appearanceTheme','panelColor','cardColor','textColor','mutedColor','warningColor','alarmColor','fontPreset','fontFamily','fontSize','fontWeight','fontItalic','fontUnderline'];
    var bools = ['animate','fontItalic','fontUnderline'];
    var words = {
        instance:{en:'Snapmaker U1 instance',de:'Snapmaker-U1-Instanz'}, animate:{en:'Animate active spool',de:'Aktive Spule drehen'},
        batteryOid:{en:'Optional battery state ID',de:'Optionaler Batterie-Datenpunkt'},
        camera1State:{en:'Camera 1 stream state ID',de:'Kamera 1 Stream-Datenpunkt'}, camera2State:{en:'Camera 2 stream state ID',de:'Kamera 2 Stream-Datenpunkt'},
        camera1Mode:{en:'Camera 1 format',de:'Kamera 1 Format'}, camera2Mode:{en:'Camera 2 format',de:'Kamera 2 Format'},
        appearanceTheme:{en:'Base theme',de:'Grunddesign'},
        panelColor:{en:'Panel background',de:'Panel-Hintergrund'}, cardColor:{en:'Card background',de:'Karten-Hintergrund'},
        textColor:{en:'Text color',de:'Textfarbe'}, mutedColor:{en:'Secondary text color',de:'Nebentextfarbe'},
        warningColor:{en:'Warning color',de:'Warnfarbe'}, alarmColor:{en:'Alarm color',de:'Alarmfarbe'},
        fontPreset:{en:'Font',de:'Schriftart'}, fontFamily:{en:'Custom font',de:'Eigene Schriftart'},
        fontSize:{en:'Font size (px)',de:'Schriftgröße (px)'}, fontWeight:{en:'Font weight',de:'Schriftstärke'},
        fontItalic:{en:'Italic',de:'Kursiv'}, fontUnderline:{en:'Underline',de:'Unterstrichen'}
    };
    var supportedLanguages = ['ru','pt','nl','fr','it','es','pl','uk','zh-cn'];
    Object.keys(words).forEach(function (name) {
        supportedLanguages.forEach(function (language) { words[name][language] = words[name].en; });
    });
    if (vis.editMode && root.systemDictionary) {
        root.systemDictionary.group_snapmakerU1Appearance = {en:'Appearance',de:'Darstellung'};
        supportedLanguages.forEach(function (language) {
            root.systemDictionary.group_snapmakerU1Appearance[language] = 'Appearance';
        });
        // VIS 1.5 does not understand vis-attrs-meta. Add only missing words,
        // so other widget sets keep their existing dictionary entries.
        Object.keys(words).forEach(function (name) {
            if (!root.systemDictionary[name]) root.systemDictionary[name] = words[name];
        });
    }

    // VIS 1.5 has no Web Component socket. Share one adapter for all widgets,
    // with independent callbacks and a single underlying subscription per ID.
    function createLegacySocket() {
        var conn = vis.conn;
        if (!conn || !conn._socket || typeof conn.getStates !== 'function') throw new Error('VIS connection unavailable');
        var raw = conn._socket;
        var listeners = new Map();
        var pending = new Map();
        var revisions = new Map();
        var attached = false;
        var retry;
        function dispatch(id, state) {
            if (!listeners.has(id)) return;
            revisions.set(id, (revisions.get(id) || 0) + 1);
            Array.from(listeners.get(id)).forEach(function (handler) { handler(id, state); });
        }
        function fetchStates(ids, notify) {
            if (!ids.length) return Promise.resolve({});
            var before = new Map(ids.map(function (id) { return [id, revisions.get(id) || 0]; }));
            var request = new Promise(function (resolve) {
                conn.getStates(ids, function (err, states) { resolve(!err && states ? states : {}); });
            });
            ids.forEach(function (id) { pending.set(id, request); });
            request.then(function (states) {
                ids.forEach(function (id) {
                    if (pending.get(id) === request) pending.delete(id);
                    if (notify && listeners.has(id) && before.get(id) === (revisions.get(id) || 0) && states[id] !== undefined) dispatch(id, states[id]);
                });
            });
            return request;
        }
        function reconnect() {
            root.clearTimeout(retry);
            retry = undefined;
            if (!listeners.size) return;
            if (!conn._isConnected) {
                retry = root.setTimeout(reconnect, 100);
                return;
            }
            var ids = Array.from(listeners.keys());
            conn.subscribe(ids.map(function (id) { return id + '*'; }));
            fetchStates(ids, true);
        }
        function attach() {
            if (attached) return;
            raw.on('stateChange', dispatch);
            raw.on('connect', reconnect);
            attached = true;
        }
        function detach() {
            if (!attached) return;
            raw.off('stateChange', dispatch);
            raw.off('connect', reconnect);
            root.clearTimeout(retry);
            retry = undefined;
            attached = false;
        }
        return {
            get systemLang() { return vis.language || root.systemLang || 'en'; },
            subscribeState: function (ids, handler) {
                var added = [];
                ids.forEach(function (id) {
                    if (!listeners.has(id)) { listeners.set(id, new Set()); added.push(id); }
                    listeners.get(id).add(handler);
                });
                attach();
                if (added.length && conn._isConnected) {
                    // A distinct pattern avoids canceling an exact subscription used by VIS.
                    conn.subscribe(added.map(function (id) { return id + '*'; }));
                    fetchStates(added, false);
                } else if (added.length && !retry) {
                    reconnect();
                }
            },
            unsubscribeState: function (ids, handler) {
                var removed = [];
                ids.forEach(function (id) {
                    var callbacks = listeners.get(id);
                    if (!callbacks) return;
                    callbacks.delete(handler);
                    if (!callbacks.size) { listeners.delete(id); revisions.delete(id); removed.push(id + '*'); }
                });
                if (removed.length && conn._isConnected) conn.unsubscribe(removed);
                if (!listeners.size) detach();
            },
            getState: function (id) {
                var request = pending.get(id) || (conn._isConnected ? fetchStates([id], false) : Promise.resolve({}));
                return request.then(function (states) { return states[id] === undefined ? null : states[id]; });
            }
        };
    }
    var legacySocket;

    function translate(word) {
        var language = vis.language || root.systemLang || 'en';
        return word[language] || word.en;
    }

    function setMetadata(options) {
        var meta = {};
        Object.keys(words).forEach(function (name) {
            meta[name] = {};
            Object.defineProperty(meta[name], 'label', {enumerable:true, get:function () { return translate(words[name]); }});
        });
        Object.defineProperty(meta.appearanceTheme, 'options', {enumerable:true, get:function () {
            return [
                {value:'auto', label:translate({en:'Auto',de:'Auto'})},
                {value:'light', label:translate({en:'Light',de:'Hell'})},
                {value:'dark', label:translate({en:'Dark',de:'Dunkel'})}
            ];
        }});
        ['camera1Mode','camera2Mode'].forEach(function (name) { meta[name].options = [{value:'iframe',label:'WebRTC / HTML'},{value:'mjpeg',label:'MJPEG'}]; });
        if (options) meta.instance.options = options;
        templateIds.forEach(function (id) {
            var tpl = root.document.getElementById(id);
            if (tpl && root.$) root.$(tpl).data('vis-attrs-meta', meta);
            if (tpl && !vis.webComponents) {
                var attrs = tpl.getAttribute('data-vis-attrs');
                if (!attrs) return;
                attrs = attrs.replace('appearanceTheme[auto]/select,auto,light,dark', 'appearanceTheme[auto]/custom,snapmakerU1.editTheme');
                attrs = attrs.replace('camera1Mode[iframe]/select,iframe,mjpeg', 'camera1Mode[iframe]/custom,snapmakerU1.editCameraMode');
                attrs = attrs.replace('camera2Mode[mjpeg]/select,iframe,mjpeg', 'camera2Mode[mjpeg]/custom,snapmakerU1.editCameraMode');
                if (options && options.length) attrs = attrs.replace(/instance\/auto(?:,[^;]*)?/, 'instance/auto,' + options.join(','));
                tpl.setAttribute('data-vis-attrs', attrs);
            }
        });
    }

    function settingsOf(data) {
        var source = data && typeof data.attr === 'function' ? data.attr() : data || {};
        var settings = {};
        fields.forEach(function (name) {
            var value = source[name];
            if (value === undefined || value === null || value === '') return;
            if (bools.indexOf(name) !== -1) value = value === true || value === 'true';
            if (name === 'fontSize') value = Number(value);
            settings[name] = value;
        });
        return {settings: settings, theme: source.iobTheme};
    }
    function inferTheme(target, requested) {
        if (requested === 'light' || requested === 'dark') return requested;
        var color = root.getComputedStyle(target).color.match(/\d+(?:\.\d+)?/g);
        if (!color || color.length < 3) return 'dark';
        return (Number(color[0]) * 299 + Number(color[1]) * 587 + Number(color[2]) * 114) / 1000 > 160 ? 'dark' : 'light';
    }
    var bridge = {
        editTheme: function (name) {
            var choices = {};
            choices[translate({en:'Auto',de:'Auto'})] = 'auto';
            choices[translate({en:'Light',de:'Hell'})] = 'light';
            choices[translate({en:'Dark',de:'Dunkel'})] = 'dark';
            return vis.editSelect(name, choices);
        },
        editCameraMode: function (name) {
            return vis.editSelect(name, {'WebRTC / HTML':'iframe', MJPEG:'mjpeg'});
        },
        loadComponent: function () {
            return import(new URL('../adapter/vis-snapmaker-u1/webcomponents/entry.js', root.document.baseURI).href);
        },
        render: function (element, data, componentTag) {
            var target = element && !element.nodeType && typeof element.length === 'number' ? element[0] : element;
            if (!target) return;
            var config = settingsOf(data);
            var widget = target.closest('.vis-widget');
            var cancelled = false;
            if (widget && root.$) root.$(widget).data('destroy', function () { cancelled = true; target.replaceChildren(); });
            bridge.loadComponent().then(function () {
                if (cancelled || !target.isConnected) return;
                var spool = root.document.createElement(componentTag || tag);
                spool.socket = vis.webComponents && typeof vis.webComponents.getSocket === 'function' ? vis.webComponents.getSocket() : (legacySocket || (legacySocket = createLegacySocket()));
                spool.settings = config.settings;
                spool.theme = {type: inferTheme(target, config.theme)};
                spool.editMode = !!vis.editMode;
                target.replaceChildren(spool);
            }).catch(function (error) {
                if (!cancelled) {
                    target.textContent = 'Snapmaker U1: ' + (error && error.message ? error.message : String(error));
                    console.error('Cannot load Snapmaker U1 widget:', error);
                }
            });
        },
        renderOverview: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-overview'); },
        renderMedia: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-media'); },
        configure: function () {
            setMetadata();
            if (!vis.editMode) return;
            var attempts = 0;
            function loadInstances() {
                if (!vis.conn || !vis.conn._socket) {
                    if (++attempts < 40) root.setTimeout(loadInstances, 250);
                    return;
                }
                vis.conn._socket.emit('getObjectView','system','instance',{startkey:'system.adapter.snapmaker-u1.',endkey:'system.adapter.snapmaker-u1.\u9999'},function (error, result) {
                if (error || !result || !Array.isArray(result.rows)) return;
                var options = [];
                result.rows.forEach(function (row) {
                    var id = row && (row.id || (row.value && row.value._id));
                    if (typeof id === 'string' && /^system\.adapter\.snapmaker-u1\.\d+$/.test(id)) {
                        id = id.replace(/^system\.adapter\./, '');
                        options.push(id);
                    }
                });
                setMetadata(options);
                });
            }
            loadInstances();
        }
    };
    vis.binds.snapmakerU1 = bridge;
})(window);
