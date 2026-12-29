# Dropic Landingpage

Responsive Fashion-Landingpage mit Discover-Vorschau, Brand-Bereich, Kontaktformular und rechtlichen Entwürfen.

## Lokal starten

Node.js 18 oder neuer installieren. Im Ordner `dropic` ausführen

```sh
npm start
```

Danach http://localhost:3000 öffnen. Es sind keine zusätzlichen Pakete nötig.

## Inhalte anpassen

In `config.js` die direkte App-Store-URL sowie den vollständigen rechtlichen Namen, Anschrift, Vertretung, Kontaktadresse, gegebenenfalls Registerangaben und Hosting-Daten eintragen. Bis dahin führt der App-Store-Button zur Suche nach Dropic. Die rechtlichen Texte in `app.js` sind Entwürfe und müssen vor Veröffentlichung anhand des Sitzes, der Zielmärkte und der tatsächlichen Verarbeitung geprüft und vervollständigt werden. Die Schreibweise Alpineode stammt aus der Anfrage und sollte bestätigt werden.

Texte und Seitenstruktur stehen in `index.html`, Gestaltung in `style.css`. Die Vorschau-Beispiele stehen in `app.js`. Logo und Bilder liegen in `assets/`.

## Kontaktformular

Der mitgelieferte Node-Server speichert eingehende Nachrichten als einzelne JSON-Zeilen in `.dropic-data/messages.jsonl`. Es erfolgt kein automatischer E-Mail-Versand. Mit `DROPIC_DATA_DIR` kann ein anderer Speicherort eingestellt werden. Den Ordner nur für befugte Personen zugänglich halten und eine passende Löschfrist festlegen. Die Website muss über den Server laufen, damit das Formular funktioniert. Bei rein statischem Hosting ist ein eigener Formular-Endpunkt erforderlich.

Für einen gehosteten Betrieb können `PORT` und `HOST` gesetzt werden. Der Server bindet standardmäßig nur lokal. Vor öffentlichem Betrieb Hosting, Betriebsabläufe und Datenschutz passend zur Umgebung einrichten. Den Nachrichtenordner persistent und außerhalb öffentlich ausgelieferter Dateien halten.

## Bildmaterial

Dropic-Logo und Icon sowie das Alpineode-Icon stammen aus den bereitgestellten Dateien. Die Fashion-Fotos sind illustrative Unsplash-Bilder. Sie dienen als Platzhalter für eigene Kampagnen. Vor Veröffentlichung Nutzungsrechte, abgebildete Personen und sichtbare Marken für den konkreten Einsatz prüfen.

Bildquellen über images.unsplash.com

- hero: photo-1529139574466-a303027c1d8b
- editorial: photo-1515886657613-9f3515b0c78f
- street: photo-1539109136881-3be0616acf4b
- clothes: photo-1525507119028-ed4c629a60a3
- jewelry: photo-1535632066927-ab7c9ab60908
- shirt: photo-1523398002811-999ca8dec234

Unsplash-Lizenz: https://unsplash.com/license
