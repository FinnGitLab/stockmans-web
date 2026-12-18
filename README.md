# Jordana Stockmans – Systemische Beratung in Goch

Statische One-Page-Website, ohne Build-Schritt und ohne Abhängigkeiten. Sie läuft auf jedem Webserver und ist für Netlify vorbereitet. Veröffentlicht wird nur der Ordner `public/`.

## Struktur

```
public/                       alles, was veröffentlicht wird
  index.html                  Startseite (One-Pager)
  impressum.html              Impressum
  datenschutz.html            Datenschutzerklärung
  404.html                    Fehlerseite (wird von Netlify automatisch genutzt)
  css/style.css               Alle Styles (Desktop, Mobile, Unterseiten)
  js/boot.js                  Setzt die Klasse "js" (für die Einblend-Animationen)
  js/nav.js                   Mobiles Menü, auf allen Seiten
  js/main.js                  Startseite: Scroll-Effekte, Akkordeons, Sprungmarken, 3D-Eukalyptus
  js/vendor/                  three.js r158, schlanker Build, wird erst nach dem Laden der Seite nachgeladen
  fonts/                      Jost und Figtree als WOFF2, selbst gehostet (SIL OFL 1.1)
  img/                        Social-Media-Vorschau (og-image.jpg), Apple-Touch-Icon
  favicon.svg                 Logo (Eukalyptuszweig), auch im Footer verwendet
  robots.txt, sitemap.xml
netlify.toml                  Veröffentlichungsordner, Sicherheits-Header (CSP, HSTS …) und Caching
tools/three-entry.js          Quelle für den three.js-Build (siehe unten)
```

## Lokal ansehen

Die Seite über einen lokalen Server öffnen, nicht per Doppelklick (`file://`), sonst greifen Schriften und Skripte nicht richtig:

```bash
python3 -m http.server 8000 -d public
# dann http://localhost:8000 öffnen
```

In IntelliJ/WebStorm geht auch: `public/index.html` öffnen und oben rechts das Browser-Symbol anklicken.

## Veröffentlichen auf Netlify

1. Repository auf GitHub anlegen und diesen Ordner pushen.
2. In Netlify „Add new site → Import an existing project“ wählen und das Repository verbinden.
3. Build command leer lassen, Publish directory `public` (steht schon in `netlify.toml`).
4. Eigene Domain unter „Domain management“ verbinden. HTTPS aktiviert Netlify automatisch.

## Vor dem Livegang: Platzhalter ersetzen

Alle Stellen sind im Code mit `PLATZHALTER` markiert und auf der Seite gut sichtbar:

```bash
grep -rn "PLATZHALTER\|wird ergänzt\|Lorem\|20XX\|IHRE-DOMAIN" public
```

- **Kontakt** (`index.html`): Telefonnummer und E-Mail eintragen und die Links auf `tel:+49…` bzw. `mailto:…?subject=Terminanfrage` setzen. Außerdem Telefonzeiten, Praxisadresse und im Link „Route planen“ die volle Adresse.
- **Häufige Fragen** (`index.html`): alle Antworten mit „wird ergänzt“ (Honorar, Absageregel, Online-Termine, Anfahrt und Barrierefreiheit, Wartezeit).
- **So arbeite ich** (`index.html`): Lorem-ipsum-Texte der vier Wegstationen und des Schlussgedankens.
- **Gut zu wissen** (`index.html`): Dauer und Kosten des Erstgesprächs, Praxisadresse und Kosten.
- **Über mich** (`index.html`): Lorem-ipsum-Texte, Zitat, Werdegang (inkl. Weiterbildungsinstitut, Verband, Supervision) und Porträtfoto. Das Foto als `img/portrait.jpg` ablegen (ca. 800 × 1000 px, als JPG oder WebP komprimiert) und den Platzhalter im `.portrait`-Block durch das `<img>` aus dem Kommentar ersetzen.
- **Impressum** und **Datenschutz**: alle Angaben in `[eckigen Klammern]`. Danach den gelben Hinweis-Kasten löschen.
- **Domain**: in `index.html` die auskommentierten Zeilen für `canonical`, `og:url` und `og:image` aktivieren und `IHRE-DOMAIN` ersetzen, ebenso in `sitemap.xml` und `robots.txt`.
- **Strukturierte Daten** (`index.html`, Block `application/ld+json`): Telefon, E-Mail, Website und Straße ergänzen, sobald bekannt. Danach mit dem Google-Test für Rich-Suchergebnisse prüfen.

Impressum und Datenschutzerklärung sind sorgfältige Entwürfe, aber keine Rechtsberatung. Sie sollten vor dem Livegang geprüft werden, zum Beispiel mit einem Generator wie dem von eRecht24 oder durch eine Anwältin bzw. einen Anwalt. Das gilt besonders für die Berufsangaben und die Rechtsgrundlagen für Gesundheitsdaten.

**Wichtig zur Wortwahl:** Jordana hat keine Heilpraktikererlaubnis und keine Approbation. Die Seite spricht deshalb bewusst nur von *Beratung*, nicht von *Therapie*, *Therapeutin* oder *Behandlung*, und stellt klar, dass Beratung keine Psychotherapie ist. Bei neuen Texten bitte dabei bleiben und keine Heilversprechen machen (z. B. „hilft gegen Depressionen“), sonst drohen Abmahnungen.

## Datenschutz by Design

- keine Cookies, kein Tracking, keine Analyse
- keine externen Anfragen: Schriften und Skripte kommen vom eigenen Server (kein Google Fonts, kein CDN)
- kein Kontaktformular, Kontakt nur per Telefon und E-Mail
- keine Einbettungen: „Route planen“ ist ein normaler Link zu OpenStreetMap, keine eingebettete Karte
- three.js wird im Datensparmodus des Browsers gar nicht geladen
- strenge Content-Security-Policy in `netlify.toml`, die nur Dateien der eigenen Domain erlaubt

Wenn später doch ein externer Dienst eingebunden wird (z. B. Karte, Terminbuchung, Statistik), müssen die CSP in `netlify.toml` und die Datenschutzerklärung angepasst werden.

## Texte ändern

Alle Texte stehen direkt in `index.html`. Die Angebote sind ein Akkordeon: Jeder Eintrag ist ein `<div class="item">` mit einem Button (Titel und Kurzbeschreibung) und einem `<div class="body">` mit den Absätzen. Für einen neuen Eintrag einen Block kopieren und die IDs (`o00`, `b-o00` …) eindeutig anpassen.

## three.js neu bauen (nur falls nötig)

`public/js/vendor/three.custom.min.js` enthält nur die Klassen, die `public/js/main.js` nutzt (siehe `tools/three-entry.js`). Wer im 3D-Code weitere three.js-Klassen verwendet, ergänzt sie dort und baut neu:

```bash
npm i three@0.158.0 esbuild
npx esbuild tools/three-entry.js --bundle --minify --format=iife --global-name=THREE --outfile=public/js/vendor/three.custom.min.js
```

## Barrierefreiheit und Bewegung

- „Zum Inhalt springen“-Link, Tastaturbedienung, sichtbare Fokus-Rahmen
- Akkordeons mit `aria-expanded`; zugeklappte Texte sind `hidden="until-found"`: Screenreader überspringen sie, die Suche im Browser (Strg/Cmd + F) findet sie trotzdem und klappt sie auf. Ohne JavaScript sind alle Texte aufgeklappt lesbar
- Sprungmarken und „Zum Inhalt springen“ setzen auch den Tastaturfokus; das offene mobile Menü hält den Fokus und sperrt das Scrollen dahinter
- Hinweis auf die TelefonSeelsorge und den Notruf im Kontaktbereich und im Footer jeder Seite
- bei aktivierter Einstellung „Bewegung reduzieren“ im Betriebssystem laufen keine Animationen; der Eukalyptus ist dann ein ruhiges Standbild
- ohne WebGL fällt das 3D-Bild still weg, der Rest funktioniert normal
- auf Smartphones läuft eine leichtere 3D-Variante (ohne Schatten, geringere Auflösung, 30 Bilder pro Sekunde)

## Lizenzen

- Schriften Jost und Figtree: SIL Open Font License 1.1 (`fonts/LICENSE-*.txt`)
- three.js: MIT License
