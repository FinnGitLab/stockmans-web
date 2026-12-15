# Jordana Stockmans – Systemische Beratung & Therapie

Statische One-Page-Website, ohne Build-Schritt und ohne Abhängigkeiten. Sie läuft auf jedem Webserver und ist für Netlify vorbereitet.

## Struktur

```
index.html            Startseite (One-Pager)
impressum.html        Impressum
datenschutz.html      Datenschutzerklärung
404.html              Fehlerseite (wird von Netlify automatisch genutzt)
css/style.css         Alle Styles (Desktop, Mobile, Unterseiten)
js/boot.js            Setzt die Klasse "js" (für die Einblend-Animationen)
js/main.js            Startseite: Navigation, Scroll-Effekte, Akkordeon, 3D-Eukalyptus
js/page.js            Unterseiten: mobiles Menü
js/vendor/            three.js r158, schlanker Build mit nur den genutzten Klassen
fonts/                Jost und Figtree als WOFF2, selbst gehostet (SIL OFL 1.1)
img/                  Social-Media-Vorschau (og-image.jpg), Apple-Touch-Icon
favicon.svg           Logo (Eukalyptuszweig)
netlify.toml          Sicherheits-Header (CSP, HSTS …) und Caching
robots.txt
tools/three-entry.js  Quelle für den three.js-Build (siehe unten)
```

## Lokal ansehen

Die Seite über einen lokalen Server öffnen, nicht per Doppelklick (`file://`), sonst greifen Schriften und Skripte nicht richtig:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

In IntelliJ/WebStorm geht auch: `index.html` öffnen und oben rechts das Browser-Symbol anklicken.

## Veröffentlichen auf Netlify

1. Repository auf GitHub anlegen und diesen Ordner pushen.
2. In Netlify „Add new site → Import an existing project“ wählen und das Repository verbinden.
3. Build command leer lassen, Publish directory `.` (steht schon in `netlify.toml`).
4. Eigene Domain unter „Domain management“ verbinden. HTTPS aktiviert Netlify automatisch.

## Vor dem Livegang: Platzhalter ersetzen

Alle Stellen sind im Code mit `PLATZHALTER` markiert und auf der Seite gut sichtbar:

```bash
grep -rn "PLATZHALTER\|wird ergänzt\|Lorem\|20XX" *.html
```

- **Kontakt** (`index.html`): Telefonnummer und E-Mail eintragen und die Links auf `tel:+49…` bzw. `mailto:…` setzen. Außerdem die Praxisadresse.
- **So arbeite ich** (`index.html`): Lorem-ipsum-Texte der vier Wegstationen und des Schlussgedankens.
- **Gut zu wissen** (`index.html`): Dauer und Kosten des Erstgesprächs, Praxisadresse und Kosten.
- **Über mich** (`index.html`): Lorem-ipsum-Texte, Zitat, Werdegang und Porträtfoto. Das Foto als `img/portrait.jpg` ablegen (ca. 800 × 1000 px, als JPG oder WebP komprimiert) und den Platzhalter im `.portrait`-Block durch das `<img>` aus dem Kommentar ersetzen.
- **Impressum** und **Datenschutz**: alle Angaben in `[eckigen Klammern]`. Danach den gelben Hinweis-Kasten löschen.
- **Domain**: nach dem Livegang in `index.html` `<link rel="canonical">` ergänzen und `og:image` als volle URL angeben.

Impressum und Datenschutzerklärung sind sorgfältige Entwürfe, aber keine Rechtsberatung. Sie sollten vor dem Livegang geprüft werden, zum Beispiel mit einem Generator wie dem von eRecht24 oder durch eine Anwältin bzw. einen Anwalt. Das gilt besonders für die Berufsangaben (z. B. ob eine Heilpraktikererlaubnis vorliegt) und die Rechtsgrundlagen für Gesundheitsdaten.

## Datenschutz by Design

- keine Cookies, kein Tracking, keine Analyse
- keine externen Anfragen: Schriften und Skripte kommen vom eigenen Server (kein Google Fonts, kein CDN)
- kein Kontaktformular, Kontakt nur per Telefon und E-Mail
- strenge Content-Security-Policy in `netlify.toml`, die nur Dateien der eigenen Domain erlaubt

Wenn später doch ein externer Dienst eingebunden wird (z. B. Karte, Terminbuchung, Statistik), müssen die CSP in `netlify.toml` und die Datenschutzerklärung angepasst werden.

## Texte ändern

Alle Texte stehen direkt in `index.html`. Die Angebote sind ein Akkordeon: Jeder Eintrag ist ein `<div class="item">` mit einem Button (Titel und Kurzbeschreibung) und einem `<div class="body">` mit den Absätzen. Für einen neuen Eintrag einen Block kopieren und die IDs (`o00`, `b-o00` …) eindeutig anpassen.

## three.js neu bauen (nur falls nötig)

`js/vendor/three.custom.min.js` enthält nur die Klassen, die `js/main.js` nutzt (siehe `tools/three-entry.js`). Wer im 3D-Code weitere three.js-Klassen verwendet, ergänzt sie dort und baut neu:

```bash
npm i three@0.158.0 esbuild
npx esbuild tools/three-entry.js --bundle --minify --format=iife --global-name=THREE --outfile=js/vendor/three.custom.min.js
```

## Barrierefreiheit und Bewegung

- „Zum Inhalt springen“-Link, Tastaturbedienung, sichtbare Fokus-Rahmen
- Akkordeon mit `aria-expanded`; ohne JavaScript sind alle Texte aufgeklappt lesbar
- bei aktivierter Einstellung „Bewegung reduzieren“ im Betriebssystem laufen keine Animationen
- ohne WebGL fällt das 3D-Bild still weg, der Rest funktioniert normal

## Lizenzen

- Schriften Jost und Figtree: SIL Open Font License 1.1 (`fonts/LICENSE-*.txt`)
- three.js: MIT License
