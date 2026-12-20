# einundleipzig

> **Archiv:** Das Projekt wird seit Mitte 2015 nicht mehr weitergeführt (letzter Blogbeitrag: 26. Mai 2015). Die Website
> und dieses Repository bleiben als Dokumentation der Debatte um Gentrifizierung in Leipzig bis 2015 bestehen. Inhalte
> und Daten haben den Stand von damals und werden nicht aktualisiert. Fehlerberichte und Pull Requests können
> unbeantwortet bleiben.

## Was ist einundleipzig?

einundleipzig versteht sich als lokales Projekt in Leipzig, das klassischen
Journalismus mit modernen Darstellungsformen verbindet und dabei den Ansatz
des Data Driven Journalism verfolgt. einundleipzig ist dabei nichtkommerziell
und offen - wir verstehen uns als **städtisches Gemeingut**, das die Bürgerschaft
über Stadtentwicklungsprozesse informieren soll.

## Lizenzen
einundleipzig versteht sich als Teil der "Open Knowledge Bewegung", weswegen -
so weit wie möglich - alle Inhalte mit möglichst freien Lizenzen zur Verfügung
gestellt werden.

Sofern nicht anders angegeben gilt:
* Von Autoren verfasste Texte stehen unter der [Creative Commons BY-NC-SA 4.0] Lizenz
* Daten stehen unter der [CC0 1.0] Lizenz
* Programmierte Elemente stehen unter der [GNU GPL]

Im Zweifelsfall bitte bei den unten stehenden Kontaktdaten melden.

## Tech
einundleipzig basiert auf folgenden Open Source Projekten:
* [jekyll] - Ein simpler Generator für statische Webseiten basierend auf Ruby

**Javascript:**
* [jquery]
* [jquery Quicksand] - Reorder and filter items with a nice shuffling animation
* [d3-queue.js]
* [OpenStreetMap]
* [leaflet]
* [video.js] - HTML5 Video Player
* [d3.js] - JavaScript-Bibliothek zur Visualisierung von Daten
* [c3.js] - Auf D3 basierende JavaScript-Bibliothek für Diagramme
* [impress.js] - An prezi angelehntes JavaScript-Tool für interaktive Präsentationen
* [timeline.js]
* [ekko-lightbox] - auf Bootstrap basierende Lightboxes

**CSS:**
* [bootstrap] - CSS Framework
* [bourbon] in Verbindung mit [bitters] - Eine SASS Mixin Bibliothek
* [font awesome] - Nice Icons

Visualisierungen bestehen aus einem Include in `_includes/visualizations/` (Markup und
Styles) und einem Skript in `_assets/js/`, Daten liegen im Ordner `_assets/visualizations/`.

Die Zeitleiste „Die Diskussion in den Medien“ (Lightbox auf `/was-ist-gentrifizierung/`)
liest ihre Einträge aus `_assets/visualizations/timeline/medien.json` im
[TimelineJS-Format](https://timeline.knightlab.com/docs/json-format.html). Die Bibliothek
wird in `_pages/was-ist-gentrifizierung/timeline-embed.html` in einer festen Version geladen.

## Lokal entwickeln

Voraussetzungen sind Ruby (Version siehe `.ruby-version`) mit bundler sowie [yarn].

    bundle install
    bundle exec rake build

`rake build` installiert die JavaScript-Abhängigkeiten sowie Bourbon und Bitters
und baut die Seite nach `_site/`. Die GitHub Actions in `.github/workflows`
verwenden denselben Befehl. `bundle exec rake serve` startet die Seite stattdessen
lokal unter http://localhost:4000.

Die JavaScript-Dateien in `_assets/js/` prüft `yarn lint` mit [ESLint]
(nach `yarn install`, das `rake build` ebenfalls ausführt). Die GitHub Actions
führen die Prüfung ebenfalls aus.

Bilder, Videos, Schriften und Daten liegen in `_assets/` und werden unter
`/assets/` ausgeliefert, also zum Beispiel `_assets/pages/index/header.jpg` als
`/assets/index/header.jpg`. In Templates liefert `{% asset index/header.jpg @path %}`
diese URL, `_plugins/assets.rb` kopiert die Datei dann in die Seite.

## Kontakt

* Bei inhaltlichen Anmerkungen wenden Sie sich bitte an allef@posteo.de
* Bei technischen Anmerkungen (Bug Reports etc.) bitte bei allef@posteo.de melden.

[yarn]: https://yarnpkg.com
[ESLint]: https://eslint.org
[GNU GPL]: http://www.gnu.org/copyleft/gpl.html
[CC0 1.0]: http://creativecommons.org/publicdomain/zero/1.0/deed.de
[Creative Commons BY-NC-SA 4.0]: http://creativecommons.org/licenses/by-nc-sa/4.0/
[jekyll]: http://www.jekyllrb.com
[jquery]: http://jquery.com
[jQuery Quicksand]: http://razorjack.net/quicksand/
[OpenStreetMap]: http://www.openstreetmap.org/
[video.js]: http://www.videojs.com/
[bootstrap]: http://www.getbootstrap.com
[bourbon]: http://bourbon.io
[bitters]: http://bitters.bourbon.io/
[d3.js]: http://d3js.org
[c3.js]: http://c3js.org
[impress.js]: http://bartaz.github.io/impress.js
[ekko-lightbox]: http://ashleydw.github.io/lightbox/
[font awesome]: http://fortawesome.github.io/Font-Awesome/
[leaflet]: http://leafletjs.com/
[timeline.js]: http://timeline.knightlab.com/
[d3-queue.js]: https://github.com/mbostock/queue
