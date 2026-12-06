# Snapmaker-U1-Widgets für VIS 1

[English](README.md)

Entwicklungsversion 0.0.10 für VIS 1. Die Änderungen für VIS 1.5.6 müssen vor einer Veröffentlichung auf einer echten Installation geprüft werden.

[Snapmaker U1 – Herstellerinformationen](https://www.snapmaker.com/en/snapmaker-u1)

## Voraussetzungen

VIS 1.5.6 oder neuer, js-controller 7.2.5 und Snapmaker-U1-Adapter 0.0.14; Spoolman muss im Hauptadapter eingerichtet sein. Das Widget liest nur native Zustände und schreibt keine Daten. Ein Browser mit ES-Modulen und Web Components ist erforderlich; die VIS-1-Cordova-App wird vom Host nicht unterstützt. Die Unterstützung für VIS 1.5.6 muss noch praktisch geprüft werden.

## Testinstallation

Sobald der Adapter im ioBroker-Latest-Repository verfügbar ist, kann er über den ioBroker Admin installiert werden. Eine Instanz dieses Widget-Adapters anlegen, falls sie nicht automatisch angelegt wird; VIS neu starten. Im VIS-1-Editor das Widget im Set „snapmaker-u1“ hinzufügen und die Snapmaker-U1-Instanz wählen. Auf einer Testansicht zunächst mit mehreren Widget-Instanzen, Ansichtswechsel und Neustart prüfen. Nach dem Update muss die Browserseite gegebenenfalls neu geladen oder der Cache geleert werden.

Das Instanzfeld schlägt gefundene Snapmaker-U1-Instanzen vor und erlaubt alternativ die manuelle Eingabe, zum Beispiel `snapmaker-u1.0`. Nach dem Herstellen der Verbindung das Widget erneut auswählen, um die Vorschläge zu aktualisieren.

Beim Aktualisieren eines bereits vorhandenen VIS-1-Widget-Sets zuerst die VIS-1-Instanz neu starten und warten, bis sie läuft. Anschließend auf dem ioBroker-Host `iobroker upload vis widgets` ausführen und den Editor im Browser vollständig neu laden. VIS 1.6.1 kopiert installierte Widget-Dateien beim Start, lädt geänderte Widget-Dateien aber möglicherweise nicht hoch, wenn sich die Widget-Set-Konfiguration nicht geändert hat. Der Befehl lädt die synchronisierten VIS-Widget-Dateien hoch; er installiert nicht die neue Adapterversion, deshalb den Adapter vorher aktualisieren.

Für vorhandene VIS-1-Views mit dem früheren Web-Component-Widget gibt es eine Kompatibilitätsvorlage, die die Einstellungen erhalten soll; dieser Weg muss auf dem echten Server geprüft werden. Vor dem Update die VIS-Projekte exportieren. Falls in einer VIS-2-View das Web-Component-Widget des VIS-1-Adapters verwendet wurde, muss es durch das Widget des VIS-2-Adapters ersetzt werden; die gespeicherten Widget-Typen sind unterschiedlich. Die Web-Komponente des VIS-2-Adapters kann in VIS 1 weiterhin unter „Web components“ erscheinen.

Das Widget zeigt bei nicht verfügbarer Verbindung einen Hinweis auf möglicherweise veraltete Werte. Bei fehlender Nennkapazität wird kein Füllstand erfunden. Schwellen: unter 300 g gelb, unter 100 g rot. Die optionale Rotation zeigt Druckstatus und gewählte AFC-Lane an, sie misst keinen tatsächlichen Filamentvorschub. Die Lane-Zuordnung ist am echten Drucker noch zu bestätigen. Radius und 3D-Ansicht sind Näherungen mit einheitlicher Spulengeometrie.

Filamentfarben werden als sechsstelliger RGB- oder achtstelliger RGBA-Hexcode mit oder ohne `#` akzeptiert. Das Widget zeigt den RGB-Anteil deckend und passend zur AFC-Farbe; die Transparenz des Filaments wird nicht dargestellt.

## Druckerübersicht und Kameras

Die Übersicht zeigt Druckauftrag, Fortschritt (der Adapter liefert bereits Prozentwerte), Layer, Z-Position, vier Extrudertemperaturen, Bett- und Kammertemperatur, geschätzte Restzeit und Verbindungsstatus. Optional kann der Datenpunkt eines Akkus über die Datenpunktauswahl gewählt werden. Fehlende Schätzungen werden als unbekannt angezeigt. Das Widget ist schreibgeschützt.

Das Medien-Widget zeigt die native Druckvorschau und bis zu zwei Kamerastreams. Snapmaker-Instanz wählen und den Stream-Datenpunkt jeder Kamera über die Datenpunktauswahl auswählen, beispielsweise `snapmaker-u1.0.cameras.<kamera-id>.streamUrl`. Für jede Kamera **WebRTC / HTML** oder **MJPEG** auswählen. Nicht benötigte Kamerafelder leer lassen. Vollbild hängt vom Browser ab. Kamera- und Vorschauladressen müssen vom Anzeigegerät erreichbar sein; HTTPS-Mixed-Content oder iframe-Regeln des Streamservers können die Anzeige verhindern. Die Kompatibilität der Kameradienste und echte Streams müssen getestet werden. Die automatische Auflösungsumschaltung ist noch nicht implementiert.

Kamera-Stream-Datenpunkte können aus beliebigen Adaptern stammen; der gewählte Datenpunkt muss eine HTTP(S)-URL enthalten.

## Darstellung

Jedes Widget besitzt eigene Einstellungen: automatisches, helles oder dunkles Grunddesign; Farben für Panel, Karten, Text, Nebentext, Warnung und Alarm; Schriftauswahl oder eigene Schriftart, Schriftgröße, Schriftstärke, Kursiv und Unterstreichung. Leere Farbfelder verwenden das Grunddesign. Eine eigene Schriftart hat Vorrang vor der Auswahl; die Schrift muss auf dem Anzeigegerät installiert oder anderweitig verfügbar sein. Die Filamentfarben stammen weiterhin aus Spoolman. Bei eigenen Farben auf ausreichenden Kontrast achten. Die Editor-Einstellungen müssen noch in VIS 1.6.1 praktisch geprüft werden.

## Entwicklung

`npm ci` und `npm test` im Repository. Das Paket ist eigenständig; die VIS-2-Version ist nicht erforderlich. Quellcode MIT, siehe LICENSE.

## Änderungen

### 0.0.10 (Entwicklung)

- Ältere VIS-Datenverbindung für Tests mit VIS 1.5.6 ergänzen.
- Unnötigen VIS-2-Neustart und ungenutzten Konfigurationswert entfernen.

### 0.0.9

- Verifizierte öffentliche Veröffentlichung vorbereiten.

### 0.0.8

- Erste öffentliche Beta mit Druckerübersicht, Kamera- und Spoolman-Widgets vorbereitet.

## Lizenz

MIT; siehe [LICENSE](LICENSE).

