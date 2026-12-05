/* The VIS 1 widget-set wrapper uses VIS 1.6.1's own Web Component socket. */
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
    if (vis.editMode && root.systemDictionary) root.systemDictionary.group_snapmakerU1Appearance = {en:'Appearance',de:'Darstellung'};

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
                if (!vis.webComponents || typeof vis.webComponents.getSocket !== 'function') throw new Error('VIS 1.6.1 Web Component socket unavailable');
                var spool = root.document.createElement(componentTag || tag);
                spool.socket = vis.webComponents.getSocket();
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

