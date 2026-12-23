# Jordana Stockmans – Systemische Beratung

Statische Website: HTML, CSS, Vanilla JS. Kein Build, keine Abhängigkeiten, keine Drittanbieter-Requests. Deploy: Netlify, Publish-Dir `public/`.

## Struktur

```
public/
  index.html               One-Pager
  impressum.html, datenschutz.html
  404.html                 nur root-absolute Pfade
  css/style.css
  js/boot.js               setzt html.js (sync im <head>)
  js/nav.js                mobiles Menü, alle Seiten
  js/main.js               Startseite: Akkordeons, Scroll-Effekte, Reveal, SVG-Ranken, Sprungmarken
  fonts/                   Jost, Figtree (WOFF2, OFL 1.1)
  img/, favicon.*, robots.txt, sitemap.xml
netlify.toml               CSP/Security-Header, Caching
```

## Entwicklung

```bash
python3 -m http.server 8000 -d public
```

## Technik

- Scroll-Effekte: ein `rAF`-Pass pro Frame, erst Layout-Reads, dann Writes; nur `opacity`/`transform`.
- Ranken: prozedurales SVG ohne Bibliothek, Konfiguration in `LAYOUTS` (`wide`/`tall`), Animation per CSS.
- Akkordeons: `hidden="until-found"` + `beforematch`.
- Ohne JS alles sichtbar; `prefers-reduced-motion` deaktiviert alle Animationen.
- CSP nur `'self'`; `style-src-attr 'unsafe-inline'` wegen `style="--d:…"`. Neue externe Dienste erfordern Änderung von CSP und Datenschutzerklärung.
- `/fonts/*` ist `immutable` gecacht: bei Austausch Dateinamen ändern.

## Vor Livegang

Platzhalter ersetzen, bis diese Suche leer ist:

```bash
grep -rniE "platzhalter|ergänzt|lorem|20XX|IHRE-DOMAIN|zitatgeber|\[" public --include=*.html --include=*.txt --include=*.xml
```

Rechtstexte prüfen lassen. Wortwahl: nur *Beratung*, nie *Therapie*/*Behandlung*, keine Heilversprechen.
