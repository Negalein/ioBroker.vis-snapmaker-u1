/* The VIS 1 widget-set wrapper supports both the legacy and web-component hosts. */
(function (root) {
    'use strict';
    if (!root.vis || !root.vis.binds) return;
    var vis = root.vis;
    var tag = 'snapmaker-u1-vis1-spools';
    var templateIds = ['tplSnapmakerU1Spools', 'tplWebComponent_snapmaker-u1-vis1-spools', 'tplSnapmakerU1Overview', 'tplSnapmakerU1Media', 'tplSnapmakerU1Compact', 'tplSnapmakerU1Control', 'tplSnapmakerU1Preview', 'tplSnapmakerU1History', 'tplSnapmakerU1Camera', 'tplSnapmakerU1Temperature'];
    var fields = ['instance','animate','spoolSize','hideTitle','hideInfo','batteryOid','camera1State','camera2State','camera1Mode','camera2Mode','cameraStateId','cameraMode','historyMinutes','tool1Color','tool2Color','tool3Color','tool4Color','bedColor','chamberColor','appearanceTheme','panelColor','cardColor','textColor','mutedColor','warningColor','alarmColor','fontPreset','fontFamily','fontSize','fontWeight','fontItalic','fontUnderline'];
    var bools = ['animate','hideTitle','hideInfo','fontItalic','fontUnderline'];
    var words = {
        instance:{en:'Snapmaker U1 instance',de:'Snapmaker-U1-Instanz'}, animate:{en:'Animate active spool',de:'Aktive Spule drehen'},
        spoolSize:{en:'Spool size (px)',de:'Spulengröße (px)',ru:'Размер катушки (пкс)',pt:'Tamanho da bobina (px)',nl:'Spoelgrootte (px)',fr:'Taille de la bobine (px)',it:'Dimensione bobina (px)',es:'Tamaño de bobina (px)',pl:'Rozmiar szpuli (px)',uk:'Розмір котушки (пкс)','zh-cn':'线轴大小（像素）'},
        hideTitle:{en:"Hide title",de:"Überschrift ausblenden",ru:"Скрыть заголовок",pt:"Ocultar título",nl:"Titel verbergen",fr:"Masquer le titre",it:"Nascondi titolo",es:"Ocultar título",pl:"Ukryj tytuł",uk:"Приховати заголовок",'zh-cn':"隐藏标题"},
        hideInfo:{en:"Hide status text",de:"Statustext ausblenden",ru:"Скрыть текст состояния",pt:"Ocultar texto de estado",nl:"Statustekst verbergen",fr:"Masquer le texte d’état",it:"Nascondi il testo di stato",es:"Ocultar el texto de estado",pl:"Ukryj tekst stanu",uk:"Приховати текст стану",'zh-cn':"隐藏状态文本"},
        batteryOid:{en:'Optional battery state ID',de:'Optionaler Batterie-Datenpunkt'},
        camera1State:{en:'Camera 1 stream state ID',de:'Kamera 1 Stream-Datenpunkt'}, camera2State:{en:'Camera 2 stream state ID',de:'Kamera 2 Stream-Datenpunkt'},
        camera1Mode:{en:'Camera 1 format',de:'Kamera 1 Format'}, camera2Mode:{en:'Camera 2 format',de:'Kamera 2 Format'},
        historyMinutes:{"en":"Display range (minutes)","de":"Zeitraum (Minuten)","ru":"Интервал (минуты)","pt":"Intervalo (minutos)","nl":"Periode (minuten)","fr":"Période (minutes)","it":"Intervallo (minuti)","es":"Intervalo (minutos)","pl":"Zakres (minuty)","uk":"Період (хвилини)","zh-cn":"显示时长（分钟）"},
        tool1Color:{"en":"Nozzle 1","de":"Düse 1","ru":"Сопло 1","pt":"Bico 1","nl":"Mondstuk 1","fr":"Buse 1","it":"Ugello 1","es":"Boquilla 1","pl":"Dysza 1","uk":"Сопло 1","zh-cn":"喷嘴 1"},
        tool2Color:{"en":"Nozzle 2","de":"Düse 2","ru":"Сопло 2","pt":"Bico 2","nl":"Mondstuk 2","fr":"Buse 2","it":"Ugello 2","es":"Boquilla 2","pl":"Dysza 2","uk":"Сопло 2","zh-cn":"喷嘴 2"},
        tool3Color:{"en":"Nozzle 3","de":"Düse 3","ru":"Сопло 3","pt":"Bico 3","nl":"Mondstuk 3","fr":"Buse 3","it":"Ugello 3","es":"Boquilla 3","pl":"Dysza 3","uk":"Сопло 3","zh-cn":"喷嘴 3"},
        tool4Color:{"en":"Nozzle 4","de":"Düse 4","ru":"Сопло 4","pt":"Bico 4","nl":"Mondstuk 4","fr":"Buse 4","it":"Ugello 4","es":"Boquilla 4","pl":"Dysza 4","uk":"Сопло 4","zh-cn":"喷嘴 4"},
        bedColor:{"en":"Print bed","de":"Druckbett","ru":"Стол","pt":"Mesa","nl":"Printbed","fr":"Plateau","it":"Piano di stampa","es":"Cama de impresión","pl":"Stół","uk":"Стіл","zh-cn":"热床"},
        chamberColor:{"en":"Enclosure","de":"Einhausung","ru":"Камера","pt":"Câmara","nl":"Behuizing","fr":"Enceinte","it":"Camera","es":"Cámara","pl":"Komora","uk":"Камера","zh-cn":"腔体"},
        cameraStateId:{en:'Stream state ID',de:'Stream-Datenpunkt'}, cameraMode:{en:'Stream format',de:'Stream-Format'},
        appearanceTheme:{en:'Base theme',de:'Grunddesign'},
        panelColor:{en:'Panel background',de:'Panel-Hintergrund'}, cardColor:{en:'Card background',de:'Karten-Hintergrund'},
        textColor:{en:'Text color',de:'Textfarbe'}, mutedColor:{en:'Secondary text color',de:'Nebentextfarbe'},
        warningColor:{en:'Warning color',de:'Warnfarbe'}, alarmColor:{en:'Alarm color',de:'Alarmfarbe'},
        fontPreset:{en:'Font',de:'Schriftart'}, fontFamily:{en:'Custom font',de:'Eigene Schriftart'},
        fontSize:{en:'Font size (px)',de:'Schriftgröße (px)'}, fontWeight:{en:'Font weight',de:'Schriftstärke'},
        fontItalic:{en:'Italic',de:'Kursiv'}, fontUnderline:{en:'Underline',de:'Unterstrichen'}
    };
    var editorTranslations = {
        "ru": {
            "Snapmaker U1 instance": "Экземпляр Snapmaker U1",
            "Animate active spool": "Вращать активную катушку",
            "Optional battery state ID": "Дополнительный идентификатор состояния батареи",
            "Camera 1 stream state ID": "Идентификатор состояния потока камеры 1",
            "Camera 2 stream state ID": "Идентификатор состояния потока камеры 2",
            "Camera 1 format": "Формат камеры 1",
            "Camera 2 format": "Формат камеры 2",
            "Base theme": "Базовая тема",
            "Panel background": "Фон панели",
            "Card background": "Фон карточки",
            "Text color": "Цвет текста",
            "Secondary text color": "Дополнительный цвет текста",
            "Warning color": "Предупреждающий цвет",
            "Alarm color": "Цвет сигнала тревоги",
            "Font": "Шрифт",
            "Custom font": "Пользовательский шрифт",
            "Font size (px)": "Размер шрифта (пикселей)",
            "Font weight": "Насыщенность шрифта",
            "Italic": "Курсив",
            "Underline": "Подчеркнуть",
            "Appearance": "Внешний вид",
            "Auto": "Авто",
            "Light": "Светлая",
            "Dark": "Тёмная"
        },
        "pt": {
            "Snapmaker U1 instance": "Instância do Snapmaker U1",
            "Animate active spool": "Girar carretel ativo",
            "Optional battery state ID": "ID opcional do estado da bateria",
            "Camera 1 stream state ID": "ID do estado do stream da câmera 1",
            "Camera 2 stream state ID": "ID do estado do fluxo da câmera 2",
            "Camera 1 format": "Formato da câmera 1",
            "Camera 2 format": "Formato da câmera 2",
            "Base theme": "Tema básico",
            "Panel background": "Fundo do painel",
            "Card background": "Fundo do cartão",
            "Text color": "Cor do texto",
            "Secondary text color": "Cor do texto secundário",
            "Warning color": "Cor de aviso",
            "Alarm color": "Cor do alarme",
            "Font": "Fonte",
            "Custom font": "Fonte personalizada",
            "Font size (px)": "Tamanho da fonte (px)",
            "Font weight": "Espessura da fonte",
            "Italic": "Itálico",
            "Underline": "Sublinhado",
            "Appearance": "Aparência",
            "Auto": "Automático",
            "Light": "Claro",
            "Dark": "Escuro"
        },
        "nl": {
            "Snapmaker U1 instance": "Snapmaker U1-instantie",
            "Animate active spool": "Actieve spoel draaien",
            "Optional battery state ID": "Optionele batterijstatus-ID",
            "Camera 1 stream state ID": "Camera 1 streamstatus-ID",
            "Camera 2 stream state ID": "Camera 2 streamstatus-ID",
            "Camera 1 format": "Formaat camera 1",
            "Camera 2 format": "Formaat camera 2",
            "Base theme": "Basisthema",
            "Panel background": "Paneelachtergrond",
            "Card background": "Kaartachtergrond",
            "Text color": "Tekstkleur",
            "Secondary text color": "Secundaire tekstkleur",
            "Warning color": "Waarschuwingskleur",
            "Alarm color": "Alarmkleur",
            "Font": "Lettertype",
            "Custom font": "Aangepast lettertype",
            "Font size (px)": "Lettergrootte (px)",
            "Font weight": "Lettergewicht",
            "Italic": "Cursief",
            "Underline": "Onderstreep",
            "Appearance": "Uiterlijk",
            "Auto": "Auto",
            "Light": "Licht",
            "Dark": "Donker"
        },
        "fr": {
            "Snapmaker U1 instance": "Instance Snapmaker U1",
            "Animate active spool": "Faire tourner la bobine active",
            "Optional battery state ID": "ID d'état de la batterie en option",
            "Camera 1 stream state ID": "ID d’état du flux de la caméra 1",
            "Camera 2 stream state ID": "ID de l'état du flux de la caméra 2",
            "Camera 1 format": "Format de la caméra 1",
            "Camera 2 format": "Format de la caméra 2",
            "Base theme": "Thème de base",
            "Panel background": "Fond du panneau",
            "Card background": "Fond de la carte",
            "Text color": "Couleur du texte",
            "Secondary text color": "Couleur du texte secondaire",
            "Warning color": "Couleur d'avertissement",
            "Alarm color": "Couleur de l'alarme",
            "Font": "Police",
            "Custom font": "Police personnalisée",
            "Font size (px)": "Taille de la police (px)",
            "Font weight": "Graisse de la police",
            "Italic": "Italique",
            "Underline": "Souligner",
            "Appearance": "Apparence",
            "Auto": "Auto",
            "Light": "Clair",
            "Dark": "Sombre"
        },
        "it": {
            "Snapmaker U1 instance": "Istanza Snapmaker U1",
            "Animate active spool": "Ruota la bobina attiva",
            "Optional battery state ID": "ID stato batteria opzionale",
            "Camera 1 stream state ID": "ID dello stato del flusso della telecamera 1",
            "Camera 2 stream state ID": "ID dello stato del flusso della telecamera 2",
            "Camera 1 format": "Formato telecamera 1",
            "Camera 2 format": "Formato telecamera 2",
            "Base theme": "Tema di base",
            "Panel background": "Sfondo del pannello",
            "Card background": "Sfondo della scheda",
            "Text color": "Colore del testo",
            "Secondary text color": "Colore del testo secondario",
            "Warning color": "Colore di avviso",
            "Alarm color": "Colore dell'allarme",
            "Font": "Carattere",
            "Custom font": "Carattere personalizzato",
            "Font size (px)": "Dimensione carattere (px)",
            "Font weight": "Spessore del carattere",
            "Italic": "Corsivo",
            "Underline": "Sottolineare",
            "Appearance": "Aspetto",
            "Auto": "Auto",
            "Light": "Chiaro",
            "Dark": "Scuro"
        },
        "es": {
            "Snapmaker U1 instance": "Instancia Snapmaker U1",
            "Animate active spool": "Girar la bobina activa",
            "Optional battery state ID": "ID de estado de batería opcional",
            "Camera 1 stream state ID": "ID de estado de transmisión de la cámara 1",
            "Camera 2 stream state ID": "ID de estado de transmisión de la cámara 2",
            "Camera 1 format": "Formato de cámara 1",
            "Camera 2 format": "Formato de cámara 2",
            "Base theme": "Tema base",
            "Panel background": "Fondo del panel",
            "Card background": "Fondo de la tarjeta",
            "Text color": "Color del texto",
            "Secondary text color": "Color de texto secundario",
            "Warning color": "Color de advertencia",
            "Alarm color": "Color de alarma",
            "Font": "fuente",
            "Custom font": "Fuente personalizada",
            "Font size (px)": "Tamaño de fuente (px)",
            "Font weight": "Grosor de fuente",
            "Italic": "cursiva",
            "Underline": "subrayado",
            "Appearance": "Apariencia",
            "Auto": "Auto",
            "Light": "Claro",
            "Dark": "Oscuro"
        },
        "pl": {
            "Snapmaker U1 instance": "Instancja Snapmakera U1",
            "Animate active spool": "Obracaj aktywną szpulę",
            "Optional battery state ID": "Opcjonalny identyfikator stanu baterii",
            "Camera 1 stream state ID": "Identyfikator stanu strumienia kamery 1",
            "Camera 2 stream state ID": "Identyfikator stanu strumienia kamery 2",
            "Camera 1 format": "Format kamery 1",
            "Camera 2 format": "Format kamery 2",
            "Base theme": "Motyw bazowy",
            "Panel background": "Tło panelu",
            "Card background": "Tło karty",
            "Text color": "Kolor tekstu",
            "Secondary text color": "Dodatkowy kolor tekstu",
            "Warning color": "Kolor ostrzegawczy",
            "Alarm color": "Kolor alarmowy",
            "Font": "Czcionka",
            "Custom font": "Niestandardowa czcionka",
            "Font size (px)": "Rozmiar czcionki (px)",
            "Font weight": "Grubość czcionki",
            "Italic": "Kursywa",
            "Underline": "Podkreśl",
            "Appearance": "Wygląd",
            "Auto": "Auto",
            "Light": "Jasny",
            "Dark": "Ciemny"
        },
        "uk": {
            "Snapmaker U1 instance": "Примірник Snapmaker U1",
            "Animate active spool": "Обертати активну котушку",
            "Optional battery state ID": "Додатковий ідентифікатор стану батареї",
            "Camera 1 stream state ID": "Ідентифікатор стану потоку камери 1",
            "Camera 2 stream state ID": "Ідентифікатор стану потоку камери 2",
            "Camera 1 format": "Формат камери 1",
            "Camera 2 format": "Формат камери 2",
            "Base theme": "Основна тема",
            "Panel background": "Фон панелі",
            "Card background": "Фон картки",
            "Text color": "Колір тексту",
            "Secondary text color": "Вторинний колір тексту",
            "Warning color": "Колір попередження",
            "Alarm color": "Колір сигналізації",
            "Font": "Шрифт",
            "Custom font": "Спеціальний шрифт",
            "Font size (px)": "Розмір шрифту (px)",
            "Font weight": "Товщина шрифту",
            "Italic": "Курсив",
            "Underline": "Підкреслити",
            "Appearance": "Зовнішній вигляд",
            "Auto": "Авто",
            "Light": "Світла",
            "Dark": "Темна"
        },
        "zh-cn": {
            "Snapmaker U1 instance": "Snapmaker U1 实例",
            "Animate active spool": "旋转当前线轴",
            "Optional battery state ID": "可选电池状态ID",
            "Camera 1 stream state ID": "摄像机1流状态ID",
            "Camera 2 stream state ID": "摄像机2流状态ID",
            "Camera 1 format": "摄像头 1 格式",
            "Camera 2 format": "摄像头 2 格式",
            "Base theme": "基础主题",
            "Panel background": "面板背景",
            "Card background": "卡片背景",
            "Text color": "文字颜色",
            "Secondary text color": "辅助文字颜色",
            "Warning color": "警告色",
            "Alarm color": "报警颜色",
            "Font": "字体",
            "Custom font": "自定义字体",
            "Font size (px)": "字体大小（像素）",
            "Font weight": "字体粗细",
            "Italic": "斜体",
            "Underline": "下划线",
            "Appearance": "外观",
            "Auto": "自动",
            "Light": "浅色",
            "Dark": "深色"
        }
    };
    var supportedLanguages = ['ru','pt','nl','fr','it','es','pl','uk','zh-cn'];
    Object.keys(words).forEach(function (name) {
        supportedLanguages.forEach(function (language) { if (!words[name][language]) words[name][language] = editorTranslations[language][words[name].en]; });
    });
    if (vis.editMode && root.systemDictionary) {
        root.systemDictionary.group_snapmakerU1Appearance = {en:'Appearance',de:'Darstellung'};
        supportedLanguages.forEach(function (language) {
            root.systemDictionary.group_snapmakerU1Appearance[language] = editorTranslations[language].Appearance;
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
            setState: function (id, value) {
                return new Promise(function (resolve, reject) {
                    var jobCommand = value === true && /^snapmaker-u1\.\d+\.printer\.control\.job\.(pause|resume)$/.test(id);
                    var lightCommand = typeof value === 'boolean' && /^snapmaker-u1\.\d+\.printer\.light\.set$/.test(id);
                    if (!conn._isConnected || (!jobCommand && !lightCommand)) {
                        reject(new Error('Printer control is unavailable'));
                        return;
                    }
                    conn.setState(id, {val: value, ack: false}, function (error) {
                        if (error) reject(error); else resolve();
                    });
                });
            },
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
        return word[language] || (editorTranslations[language] && editorTranslations[language][word.en]) || word.en;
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
        ['camera1Mode','camera2Mode','cameraMode'].forEach(function (name) { meta[name].options = [{value:'iframe',label:'WebRTC / HTML'},{value:'mjpeg',label:'MJPEG'}]; });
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
                attrs = attrs.replace('cameraMode[iframe]/select,iframe,mjpeg', 'cameraMode[iframe]/custom,snapmakerU1.editCameraMode');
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
            if (name === 'fontSize' || name === 'spoolSize') value = Number(value);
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
        renderCompact: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-compact'); },
        renderHistory: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-history'); },
        renderPreview: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-preview'); },
        renderControl: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-control'); },
        renderTemperature: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-temperature'); },
        renderCamera: function (element, data) { return bridge.render(element, data, 'snapmaker-u1-vis1-camera'); },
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
