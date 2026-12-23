# Jordana Stockmans – Systemische Beratung in Goch

Statische One-Page-Website. Handgeschriebenes HTML5, CSS und Vanilla-JavaScript (ES2020, IIFE-gekapselt), **kein Build-Schritt, keine Laufzeit- oder Entwicklungsabhängigkeiten, keine Requests an Dritte**. Deployment-Ziel ist Netlify. Veröffentlicht wird ausschließlich `public/`.

| | |
|---|---|
| Sprache / Markup | HTML5, `lang="de"`, semantische Landmarks, JSON-LD (`schema.org/ProfessionalService`) |
| Styles | eine Datei, Custom Properties als Design-Tokens, kein Präprozessor |
| Skripte | 3 Dateien, keine Module, keine Bibliotheken, kein Transpiling |
| Grafik | Hintergrund prozedural als Inline-SVG zur Laufzeit erzeugt, Animation per CSS |
| Schriften | Jost + Figtree als Variable Fonts (WOFF2, Latin-Subset), selbst gehostet |
| Hosting | Netlify, Header und Caching deklarativ in `netlify.toml` |

## Payload (Startseite, kritischer Pfad)

| Datei | roh | gzip -9 |
|---|---:|---:|
| `index.html` | 30,3 KB | 8,1 KB |
| `css/style.css` | 29,5 KB | 8,1 KB |
| `js/main.js` | 22,2 KB | 9,0 KB |
| `js/nav.js` | 1,3 KB | 0,7 KB |
| `js/boot.js` | 46 B | – |
| `fonts/jost-latin-var.woff2` | 26,6 KB | (bereits komprimiert) |
| `fonts/figtree-latin-var.woff2` | 20,2 KB | (bereits komprimiert) |
| **Summe übertragen** | | **≈ 73 KB** |

`img/og-image.jpg` (88 KB) wird nur von Crawlern/Link-Previews geladen, nicht vom Browser.

## Verzeichnisstruktur

```
public/                      Publish-Root (netlify.toml → [build] publish)
  index.html                 One-Pager: #start, #systemisch, #ueber-mich, #angebote, #arbeitsweise, #fragen, #kontakt
  impressum.html             Rechtstext, lädt nur nav.js
  datenschutz.html           Rechtstext, lädt nur nav.js
  404.html                   von Netlify für jeden unbekannten Pfad ausgeliefert → ausschließlich root-absolute URLs (/css/…)
  css/style.css              alle Styles inkl. Responsive, Reduced Motion, Print, Unterseiten (.page)
  js/boot.js                 synchron im <head>: setzt html.js
  js/nav.js                  mobiles Menü (alle Seiten)
  js/main.js                 Startseite: Akkordeons, Scroll-Pipeline, Nav-Indikator, Reveal, SVG-Ranken, Sprungmarken
  fonts/                     *.woff2 + OFL-Lizenzen
  img/                       og-image.jpg (1200×630), apple-touch-icon.png
  favicon.svg / favicon.ico  SVG-Icon + 32-px-ICO-Fallback
  robots.txt / sitemap.xml
netlify.toml                 Publish-Verzeichnis, Security-Header, Cache-Control
```

## Ladereihenfolge

```html
<link rel="preload" href="fonts/…woff2" as="font" type="font/woff2" crossorigin>  ×2
<link rel="stylesheet" href="css/style.css">
<script src="js/boot.js"></script>             <!-- render-blocking, absichtlich -->
<script src="js/nav.js" defer></script>
<script src="js/main.js" defer></script>
```

- **`boot.js`** läuft vor dem ersten Paint und setzt `document.documentElement.classList.add('js')`. Alle Initialzustände für Animationen hängen an `.js …` (z. B. `.js [data-r]{opacity:0}`, `.js .stem{--grow:0}`). Ohne JavaScript greifen diese Selektoren nicht: Inhalte sind sichtbar, Akkordeons offen. Ein externes Skript statt Inline-Code, damit die CSP ohne `'unsafe-inline'`/Hashes für `script-src` auskommt.
- **Fonts:** `preload` mit `crossorigin` (Fonts werden immer im CORS-Modus geholt; ohne das Attribut würde doppelt geladen). `font-display:swap` plus metrisch angepasste Fallback-Faces (`size-adjust`, `ascent-/descent-/line-gap-override` auf Arial/Helvetica/Roboto) minimieren CLS beim Font-Swap.
- **`defer`-Skripte** laufen nach dem Parsen in Dokumentreihenfolge, vor `DOMContentLoaded`.

## Rendering-Schichten

| z-index | Element | Zweck |
|---:|---|---|
| 0 | `#scene` (`position:fixed`, `aria-hidden`) | Hintergrundverlauf + SVG-Ranken |
| 1 | `#tint` (`position:fixed`, `pointer-events:none`) | weiße/salbeifarbene Ebene, die beim Scrollen über die Szene geblendet wird |
| 2 | `main`, `footer` | Inhalt |
| 8+ | Header, `.scrim`, `.sheet`, `.skip` | Navigation, mobiles Menü, Skip-Link |

## `js/main.js` im Detail

Alles in einer IIFE, kein globaler Zustand. `prefers-reduced-motion` wird einmal beim Start ausgewertet (`reduce`).

### Akkordeons (`.list > .item`)

- Pro Liste ist höchstens ein Item offen. Event-Delegation: ein Click-Listener pro `.list`.
- Zustand: `aria-expanded` am Button, Klasse `.on` am Item (steuert die CSS-Animation).
- Eingeklappter Inhalt bekommt `hidden="until-found"`: aus dem Accessibility-Tree entfernt, aber per Find-in-Page auffindbar. Das `beforematch`-Event öffnet das Item. Beim Schließen wird `hidden` erst nach 600 ms gesetzt (Dauer der Schließ-Transition, 0 ms bei Reduced Motion).
- Browser ohne `until-found` (Safari) behandeln das Attribut wie `hidden`; Find-in-Page findet dort nur geöffnete Items.
- Neues Item: Block kopieren, IDs eindeutig halten (`o00`/`b-o00`, `f0`/`b-f0`; `aria-controls` ↔ `id`, `aria-labelledby` ↔ Button-`id`).

### Scroll-Pipeline (`update()`)

Scroll und Resize setzen nur ein Flag; `update()` läuft höchstens einmal pro Frame via `requestAnimationFrame`. Innerhalb von `update()` strikt **erst alle Layout-Reads, dann alle Style-Writes**, damit kein Forced Synchronous Layout entsteht. Writes nur bei geänderten Werten (`lastE`, `lastT`, `bandOp[]`).

Mit `h = innerHeight`, `y = scrollY`:

| Effekt | Formel | Ziel |
|---|---|---|
| Szene tritt zurück | `p = clamp(y / 0.9h)`, `e = 1 − (1 − p)²` | `#tint.opacity = e`; Ranken `opacity = 1 − 0.55e`, `scale(1 + 0.04e)`; bei `e ≥ 1` `visibility:hidden` |
| Hero blendet aus | `t = clamp(y / 0.5h)` | `.hero-in`: `opacity = 1 − t`, `translateY(−30t px)` |
| Abschnitt verlässt Viewport | `k = clamp((0.5 − bottom/h) / 0.35)`, `o = 1 − 0.1·smoothstep(k)` | erstes Kind von `section.band`; Untergrenze 0,9 hält Kontrast ≥ 4,5 : 1 |
| Aktiver Abschnitt | größte sichtbare Höhe aller `main > section` | Nav-Indikator, `#tint.sage` für `.band` ohne `data-follow` |
| Stiel „Arbeitsweise“ | `clamp((0.62h − trail.top) / trail.height)` | Custom Property `--grow` → `transform:scaleY(var(--grow))` |

Alle animierten Properties sind compositor-fähig (`opacity`, `transform`). Ein früher animierter `filter: blur()` wurde aus Performancegründen entfernt.

### Nav-Indikator („Pill“)

`.links::before` wird über die Custom Properties `--px`/`--pw` (aus `offsetLeft`/`offsetWidth` des aktiven Links) positioniert. Neuberechnung bei Sektionswechsel, `resize` und `document.fonts.ready` (Linkbreiten ändern sich nach dem Font-Swap). Erscheint der Indikator aus dem Nichts, unterdrückt die Klasse `.snap` für einen Frame die Transition (erzwungener Reflow per `offsetWidth`). Klick auf die Marke setzt `pillHold`, damit der Indikator beim Hochscrollen nicht durch alle Sektionen wandert; aufgehoben bei `y < 2` oder bei `wheel`/`touchstart`/`keydown`.

### Reveal

`IntersectionObserver` mit `rootMargin: 0 0 -10% 0` auf alle `[data-r]`; setzt `.in` und beendet die Beobachtung. Elemente **oberhalb** des Viewports (`boundingClientRect.bottom < 0`, z. B. nach Reload mitten auf der Seite) werden ebenfalls sofort aufgedeckt. Staffelung per Inline-Custom-Property `style="--d:.08s"` → `transition-delay`.

Ein zweiter Observer (`rootMargin: 200px 0`) schaltet die Glow-Animation hinter „Gut zu wissen“ per `animation-play-state` nur ein, solange sie in Viewport-Nähe ist.

### Eukalyptusranken (prozedurales SVG)

Kein Canvas, kein WebGL, keine Bibliothek. Geometrie wird einmal pro Layout berechnet, danach läuft alles als CSS-Animation bzw. Transform.

**Einheiten und Layouts.** `u = max(min(W,H), 0.55·max(W,H)) / 100`. `LAYOUTS.wide` bzw. `LAYOUTS.tall` (Wahl über `W/H < 0.9`) definieren je Ranke: Ursprung am Rand (`at`, Bruchteile von W/H), Richtung (`dir`, Grad, 0 = rechts, 90 = unten), Maximallänge (`len`, in u), Mäander (`amp`, `waves`, `ph`), Drehsinn der Spitze (`curl`), Tiefe (`depth`, steuert Parallaxe und Deckkraft), Startzeit (`start`, s) und Seitentriebe (`shoots`, Abzweig bei Bruchteil `s` der Hauptlänge).

**Kurve (`walk`).** Explizite Integration der Krümmung mit Schrittweite `ds = 0.4u`:
`κ(s) = amp · sin(2π·waves·s/len + ph)`, auf dem letzten Stück (`curlL = min(13, 0.32·len)`) zusätzlich `curl · (0.04 + 0.75·c^2.4)` → Spirale an der Spitze. Daraus entstehen Punkte `{x, y, a, s}`.

**Stiel.** `stemOutline` erzeugt eine geschlossene, sich verjüngende Kontur (Breite `w0 → w1` mit Exponent 0.8) entlang der Normalen.

**Kollisionsvermeidung (`keepOut`, `fit`).** Sperrzonen sind die Zeilenboxen der Hero-Texte (`Range.getClientRects()` pro `h1`/`p`, also zeilengenau), die Buttons und die Navigationsleiste, jeweils mit Abstand; Scroll-Offset und die Hero-Verschiebung werden herausgerechnet, sodass Koordinaten immer „Seitenanfang“ entsprechen. Für Zonen mit `lf` gilt zusätzlich die Blattreichweite. `fit` verkürzt eine kollidierende Ranke iterativ um den Faktor 0,88 (gleiche Form) bis zu einer Mindestlänge; darunter wird sie weggelassen.

**Blätter.** Paarweise entlang des Stiels, Abstand und Größe nehmen zur Spitze ab; keine Blätter auf der Spirale, dafür zwei kleine am Spiralansatz. Eine gemeinsame Blattform (`<path id="leaf">`, identisch mit dem Logo) wird per `<use>` instanziert; drei lineare Verläufe als Schattierungen. Hintere Blätter → Stiele → vordere Blätter als Zeichenreihenfolge.

**Zufall.** Deterministischer Park-Miller-LCG (`seed·16807 mod 2³¹−1`, Seed 7): gleiches Bild bei jedem Aufruf.

**Wachstumsanimation.**
- Stiel: SVG-`<mask>` mit einer Linie entlang der Mittellinie, `pathLength="1"`, `stroke-dasharray:1 2`, Animation von `stroke-dashoffset` 1 → 0. Dauer = Länge / 26 u/s.
- Easing `growE(x) = 1 − (1 − x)^2.2`, als CSS-`linear()` mit 25 Stützstellen generiert (Feature-Detection via `CSS.supports`; sonst `linear`).
- Blätter starten bei `t0 + growInv(s/L)·dur`, also exakt wenn der Stiel sie erreicht (`growInv` ist die Umkehrfunktion).
- Nach `animationend` werden Maske und Attribut entfernt (weniger Rendering-Kosten). Nach dem letzten Blatt + 1,6 s bekommt der Container `.grown`; spätere Neuaufbauten (Resize) zeichnen sofort den Endzustand.

**Layer-Strategie.** Jede Ranke ist ein eigenes `div.vn` mit `will-change:transform` und genau so groß wie ihre Bounding-Box + Padding; das SVG nutzt einen eigenen `viewBox`, die Zeichnung wird per `translate(−x0 −y0)` hineingeschoben. Wiegen (`vineSway`, 11–16 s, zufällige negative Delays) und Parallaxe bewegen nur diese Layer → kein Repaint der Pfade.

**Interaktion.** `pointermove` (Touch ausgenommen) und Scroll-Fortschritt werden per Exponential-Smoothing (Faktor 0,08 bzw. 0,12) nachgeführt: Verschiebung `±14/±10 px · depth`, beim Scrollen zusätzlich bis zu `70 px · depth` nach außen (Richtung vom Bildmittelpunkt weg). Die rAF-Schleife läuft nur, solange sich noch etwas bewegt. Ab `p > 0.3` pausiert `.rest` die Wiege-Animationen, da sie unter `#tint` nicht mehr sichtbar sind.

**Resize.** Debounce 150 ms. Höhenänderungen < 160 px bei gleicher Breite werden ignoriert (Ein-/Ausblenden der mobilen Adressleiste).

**Reduced Motion.** Kein Wachsen, kein Wiegen, keine Parallaxe; es wird direkt das fertige Bild gerendert.

### Sprungmarken und Scroll-Position

- Klicks auf `a[href^="#"]` werden abgefangen: `scrollIntoView` (smooth, außer Reduced Motion) und Fokus auf das Ziel (`tabindex="-1"` wird bei Bedarf gesetzt, `focus({preventScroll:true})`). Der Hash landet **nicht** in der URL, damit ein Reload nicht mitten in die Seite springt.
- `history.scrollRestoration = 'manual'`. Beim `pagehide` wird `{y: scrollY}` per `history.replaceState` in den Verlaufseintrag geschrieben (kein Storage auf dem Gerät). Bei Navigationstyp `back_forward` (`PerformanceNavigationTiming`) wird diese Position wiederhergestellt, sonst Anfang der Seite.
- Einstieg über `/#fragen` (Links der Unterseiten): Hash wird per `replaceState` entfernt, Ziel fokussiert und angesprungen.
- `settle()` läuft dreimal (sofort, bei `load`, im Frame danach), da Fonts und späte Layoutänderungen die Zielposition verschieben können. `pageshow` deckt den bfcache ab.

## `js/nav.js`

Mobiles Menü unter 1100 px (`.links` wird ausgeblendet, `button.menu` eingeblendet).

- `header.open` + `html.lock` (`overflow:hidden`) sperren den Hintergrund-Scroll.
- Fokusfalle: Tab/Shift+Tab rotiert über `[menu, ...links]`. Beim Öffnen Fokus auf den ersten Link.
- Schließen per `Escape` oder Klick auf `.scrim` (Fokus zurück auf den Button), per Linkklick, oder automatisch, wenn das Fenster über 1100 px breit wird.

## CSS

- **Tokens** in `:root`: Farben (`--paper`, `--ink`, `--olive`, `--sage`, `--gum`, `--copper` …), `--ease: cubic-bezier(.25,1,.5,1)`, `--wrap: 1240px`, Font-Stacks `--head-f`/`--sans`.
- **Breakpoints:** `1100px` (Navigation → Menü), `1020px` (einspaltige Grids, Footer), `700px` (Mobile-Typo und -Abstände).
- **Eingesetzte neuere Features** mit Fallbacks: `hidden=until-found`, CSS `linear()`, `text-wrap:balance`, `overflow-x:clip`, `svh`, `backdrop-filter` (`@supports not` → opaker Hintergrund), `transform-box:view-box`, Font-Metric-Overrides. Ohne Unterstützung degradiert jeweils nur die Optik.
- **Reduced Motion:** alle Transitions auf `.01ms`, Reveal sofort sichtbar, Stiel voll gewachsen, Glow statisch, `scroll-behavior:auto`.
- **Print:** Szene, Tint und Header ausgeblendet, Reveal-/Scroll-Zustände zurückgesetzt, dunkler Kontaktblock invertiert.
- **Unterseiten** (`body.page`): eigener Abschnitt „Legal pages“; `.ph` markiert Platzhalter, `.notice` den Prüfhinweis.

## Sicherheit (`netlify.toml`)

Gilt für `/*`:

| Header | Wert / Begründung |
|---|---|
| `Content-Security-Policy` | `default-src 'self'`; `script-src 'self'` (kein Inline-JS, kein `eval`); `style-src 'self'`; `style-src-attr 'unsafe-inline'` **nur** für die `style="--d:…"`-Attribute in `index.html` (JS-Writes über CSSOM sind von der CSP nicht betroffen); `object-src 'none'`; `base-uri 'self'`; `form-action 'none'`; `frame-ancestors 'none'`; `upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains`. `includeSubDomains` nur behalten, wenn alle Subdomains HTTPS sprechen |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` (Legacy-Pendant zu `frame-ancestors`) |
| `Referrer-Policy` | `strict-origin-when-cross-origin`; zusätzlich `rel="noreferrer"` am OpenStreetMap-Link |
| `Permissions-Policy` | Kamera, Mikrofon, Geolocation, Payment, USB deaktiviert |
| `Cross-Origin-Opener-Policy` | `same-origin` |

`<script type="application/ld+json">` ist kein ausführbares Skript und fällt nicht unter `script-src`.

Wer einen externen Dienst einbindet (Karte, Buchung, Analytics), muss CSP **und** Datenschutzerklärung anpassen.

## Caching

| Pfad | `Cache-Control` | Hinweis |
|---|---|---|
| `/fonts/*` | `public, max-age=31536000, immutable` | Dateinamen sind **nicht** gehasht: bei Austausch einer Schrift den Dateinamen ändern |
| `/img/*` | `public, max-age=604800` | 7 Tage |
| alles andere | Netlify-Default (`max-age=0, must-revalidate` + ETag) | HTML/CSS/JS ohne Fingerprinting, daher Revalidierung bei jedem Aufruf (304 bei unverändert) |

## Datenschutz by Design

- keine Cookies, kein `localStorage`/`sessionStorage`, kein Tracking
- null Third-Party-Requests (Fonts, Skripte, Icons vom eigenen Origin), durch CSP erzwungen
- kein Formular (`form-action 'none'`), Kontakt nur über `tel:`/`mailto:`
- keine Embeds; „Route planen“ ist ein normaler Link zu OpenStreetMap
- Scroll-Position für „Zurück“ liegt im History-State des Browsers, nicht auf dem Gerät

## Barrierefreiheit

- Skip-Link auf `#inhalt` (`main tabindex="-1"`), Landmarks, `aria-label` an beiden `<nav>`
- `:focus-visible`-Outline global; programmatisch fokussierte Sprungziele (`[tabindex="-1"]:focus`) ohne Rahmen
- Akkordeons: `button[aria-expanded][aria-controls]` + `role="region"`/`aria-labelledby` bei den Angeboten
- Aktiver Nav-Link mit `aria-current="location"`
- Dekoration (`#scene`, SVGs mit `focusable="false"`) ist `aria-hidden`
- Kontrast: Abblenden von Abschnitten auf mindestens 90 % Deckkraft begrenzt, damit `--soft` auf Papier WCAG AA (4,5 : 1) hält
- Touch-Ziele im Menü ≥ 44 px
- Krisenhinweis (TelefonSeelsorge, Notruf) im Kontaktbereich und im Footer der Unterseiten

## Lokale Entwicklung

Über HTTP ausliefern, nicht über `file://` (Fonts werden im CORS-Modus geladen, root-absolute Pfade der 404-Seite funktionieren nur mit Server):

```bash
python3 -m http.server 8000 -d public   # → http://localhost:8000
```

Alternativ in IntelliJ/WebStorm `public/index.html` öffnen und den integrierten Browser-Preview nutzen. Die Netlify-Header greifen lokal nicht; zum Testen der CSP `npx netlify dev` verwenden.

Prüfen nach Änderungen:
- DevTools → Console: keine CSP-Verletzungen
- DevTools → Rendering → „Emulate prefers-reduced-motion: reduce“
- Performance-Panel: Scrollen ohne „Forced reflow“-Warnungen
- JavaScript deaktivieren: alle Inhalte lesbar, Akkordeons offen

## Deployment (Netlify)

1. Repository verbinden („Add new site → Import an existing project“).
2. Build command leer lassen; Publish directory `public` wird aus `netlify.toml` gelesen.
3. Custom Domain unter „Domain management“ verbinden, TLS stellt Netlify automatisch aus (Let’s Encrypt).
4. Header prüfen: `curl -sI https://<domain>/ | grep -iE 'content-security|strict-transport'`.

`404.html` im Publish-Root wird von Netlify automatisch für unbekannte Pfade ausgeliefert. Sie kann unter jeder Tiefe erscheinen, deshalb nutzt sie nur root-absolute Pfade.

## Vor dem Livegang: Platzhalter

Alle offenen Stellen sind mit `PLATZHALTER` kommentiert und im Frontend sichtbar. Diese Suche muss leer sein:

```bash
grep -rniE "platzhalter|ergänzt|lorem|20XX|IHRE-DOMAIN|zitatgeber|\[" public --include=*.html --include=*.txt --include=*.xml
```

| Bereich | Datei | Aufgabe |
|---|---|---|
| Kontakt | `index.html` | `tel:+49…`, `mailto:…?subject=Terminanfrage`, Telefonzeiten, Praxisadresse, Adresse im Link „Route planen“ |
| Häufige Fragen | `index.html` | alle „wird ergänzt“ (Honorar, Absageregel, Online-Termine, Anfahrt/Barrierefreiheit, Wartezeit) |
| So arbeite ich | `index.html` | Lorem ipsum der vier Stationen und der Coda |
| Gut zu wissen | `index.html` | Dauer/Kosten Erstgespräch, Adresse, Kosten |
| Über mich | `index.html` | Texte, Zitat, Werdegang; Porträt als `img/portrait.jpg` (~800×1000, JPG/WebP) und Platzhalter im `.portrait`-Block durch das auskommentierte `<img>` ersetzen |
| Rechtstexte | `impressum.html`, `datenschutz.html` | alle `[…]`, danach `.notice` entfernen |
| Domain | `index.html`, `sitemap.xml`, `robots.txt` | `canonical`, `og:url`, absolutes `og:image` einkommentieren, `IHRE-DOMAIN` ersetzen, relatives `og:image` löschen; `<lastmod>` pflegen |
| OG-Bild | `img/og-image.jpg` | 1200×630; bei Änderung des Hero-Texts neu erzeugen |
| Footer | alle 4 HTML-Seiten | Copyright-Jahr |
| JSON-LD | `index.html` | `telephone`, `email`, `url`, `streetAddress`, `geo`, `openingHours`; danach mit dem Rich-Results-Test validieren |

Impressum und Datenschutzerklärung sind Entwürfe, keine Rechtsberatung. Vor dem Livegang prüfen lassen (Generator wie eRecht24 oder anwaltlich), insbesondere Berufsangaben und Rechtsgrundlagen für Gesundheitsdaten (Art. 9 DSGVO).

**Wortwahl (rechtlich relevant):** Jordana hat weder Heilpraktikererlaubnis noch Approbation. Texte sprechen ausschließlich von *Beratung*, nie von *Therapie*, *Therapeutin* oder *Behandlung*, und grenzen Beratung ausdrücklich von Psychotherapie ab. Keine Heilversprechen (z. B. „hilft gegen Depressionen“), sonst Abmahnrisiko (HWG/UWG).

## Lizenzen

- Jost, Figtree: SIL Open Font License 1.1 (`public/fonts/LICENSE-*.txt`)
