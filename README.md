# Lerncourt · Übergabe vom 15. Dezember 2026

Lerncourt plant Alex’ Vorbereitung auf 20 datierte Prüfungen und zwei Vorführungen mit noch offenem Datum. Die Italienisch-Essayprüfung am 31. Januar 2027 wurde auf Christians Angabe ergänzt. Der Plan beginnt am Montag, 21. Dezember 2026; die Klavierplanung reicht bis 19. Februar 2027. Die Aufgaben sind vorläufige Lernvorschläge. Konkrete Prüfungsinhalte und Klavierstücke folgen später.

## Start

ZIP entpacken und im Ordner lerncourt arbeiten. Der kurze Startprompt steht in START.md. Lerncourt.html läuft direkt im Browser. Für eine lokale Vorschau bei Bedarf im Projektordner python3 -m http.server 8000 --bind 127.0.0.1 ausführen und /Lerncourt.html öffnen. Kein Build, keine Zugangsdaten, keine Paketinstallation. Für die Tests Node.js ab Version 18 verwenden.

- node tools/check.cjs prüft den mitgelieferten Ausgangsplan gegen den Kalender und führt die drei Ansichten mit einem vereinfachten DOM aus.
- node tools/check.cjs --export ersetzt Lernzeiten.ics durch den Export des eingebetteten Ausgangsplans. Nur nach geplanten Änderungen ausführen. Für einen im Browser bearbeiteten Plan stattdessen den Export in der App verwenden.
- Die Datei Lernzeiten.ics enthält 136 Blöcke: 78 für die Prüfungsvorbereitung und 58 fürs Klavier. Die Blöcke sind Tagesaufgaben ohne feste Uhrzeit, mit Dauer in der Beschreibung und ohne ganztägige Zeitreservierung. Die Datei ist eine Momentaufnahme. Nicht zusätzlich zum veralteten Kalender mit 129 Blöcken in denselben Kalender importieren. Es gibt keine automatische Synchronisierung.

## Was schon funktioniert

Die App umfasst Lernboard mit vier Spalten, Wochenansicht mit Unterricht und Basketball, Prüfungsübersicht, Fachfilter, Drag-and-drop, Kartenbearbeitung, Tagesumplanung, Timer, Notizen, Fortschritt, JSON-Sicherung und ICS-Export. Im Browser speichert sie unter lerncourt-v2. Ein Browserwechsel oder eine andere URL kann einen anderen Speicherstand zeigen. Individuelle Browserdaten sind im ZIP nicht enthalten. Falls bereits persönliche Änderungen existieren, in der bisherigen App die JSON-Sicherung exportieren und in der neuen App laden.

## Blöcke umsortieren

Ziehe einen Block bis zur grünen Einfügelinie. Auf Touchscreens gibt es Pfeile direkt auf den Karten. Mit der Tastatur funktioniert Alt + ↑ oder ↓ auf der fokussierten Karte. Im Wochenplan gilt die Reihenfolge für den jeweiligen Tag. Das Lernboard speichert eine eigene Sortierung pro Spalte, ohne die Termine zu ändern. Bei eingeklappten Spalten zuerst «weitere anzeigen» wählen, um alle Karten zu erreichen. Der Test `node verification/reorder.cjs` prüft beide Ansichten mit Maus und Touch auf dem lokalen Server an Port 3000.

## Planung und Korrekturen

- Die ursprünglichen 74 Blöcke mit 3’000 Minuten behalten IDs, Inhalte, Daten und Dauer. Lern- und Klavierblöcke haben keine festen Startzeiten mehr. Vier zusätzliche Essayblöcke (14., 22., 24. und 27. Januar) ergeben 78 Lernblöcke mit 3’160 Minuten. Der Ausgangsplan und die automatische Verteilung orientieren sich an maximal zwei Schulblöcken und 90 Minuten Prüfungsvorbereitung pro Tag; Klavier kommt separat hinzu. Bei manueller Planung ist die Blockanzahl frei. Das Lernziel bleibt ein Hinweis; das verfügbare Tagesbudget und die Prüfungsgrenze sind verbindlich. 10 Minuten Pause zwischen allen Blöcken. Der erste Entwurf mit 129 kurzen Blöcken ist überholt.
- Klavier: je 20 Minuten für IU und EnZ an neun verfügbaren Ferientagen (21.–23., 27.–30. Dezember und 2.–3. Januar), danach mittwochs, freitags und sonntags bis 19. Februar. Zusammen 29 Übungstage, 58 Blöcke und 1’160 Minuten. Nach den Ferien liegen zwei oder drei Tage zwischen den Übungstagen. Im Ausgangsplan liegen Lernblöcke und Klavier nach der Schule und vor Basketball; montags vor Projekt Gaming.
- Die Wochenansicht zeigt feste Termine weiterhin mit Uhrzeit. Dazwischen stehen Lern- und Klavierkarten nur mit ihrer Dauer; ihre Reihenfolge ist frei. Die Tagessumme weist Prüfungsvorbereitung und Klavier getrennt aus. Die Tagesübersicht zeigt die Gesamtdauer ohne Pausen und den Fortschritt anhand der erledigten Blöcke. Bei Zeitkonflikten erscheint die fehlende Zeit inklusive Pausen und Puffer. Verschieben und Bearbeiten werden abgelehnt, wenn Blöcke plus 10 Minuten Pause zwischen jeweils zwei Blöcken nicht ins Zeitfenster nach Abzug der Puffer passen. Bereits erledigte Blöcke zählen zum Tagesaufwand. Filter verändern das angezeigte Tagesbudget nicht.
- Vorführung IU und Vorführung EnZ erscheinen unter Prüfungen mit «Datum offen». Ein Datum kann später in den Details ergänzt werden. Ihre Übungsübersicht zeigt die zugehörigen Klavierblöcke, bei bekanntem Datum nur jene vor der Vorführung.
- Während der Schulzeit bleiben Dienstage lernfrei. An Ferientagen ist Lernen auch dienstags möglich. Am 24.–26. und 31. Dezember sowie am 1. Januar ist kein Lernen geplant.
- Montags zwischen Schulschluss und Projekt Gaming lernen, Zeitfenster 14.00–15.55 Uhr. Sonst frühestens 45 Minuten nach Schulende. Vor Basketball bleiben 40 Minuten frei, danach 60 Minuten. Um 23 Uhr ist Schlafenszeit. Der Wochenplan bietet «+ Nach Basketball» nur an, wenn danach noch Zeit bleibt. Karten lassen sich dorthin ziehen oder beim Bearbeiten über «Zeitfenster» zuordnen. Die automatische Planung bevorzugt das frühere Fenster. Ein Block bleibt immer zusammen. Zwischen zwei Blöcken im selben Fenster liegen 10 Minuten Pause. Das Training ersetzt die Pause zwischen den Fenstern. Spiele, Reisestrecken und sonstige Aktivitäten sind nur berücksichtigt, soweit sie als Sperrzeiten in busy stehen.
- Bei der Wiederholung ohne Unterlagen beginnen, mit Lösungen vergleichen und Fehler später nochmals prüfen. Ähnliche Aufgabentypen innerhalb eines Fachs mischen. Kurze Blöcke für Vokabeln, längere für Aufgaben und Aufsätze. Die konkreten Längen und Fachgrenzen sind Planungsentscheidungen. Eine Note ist daraus nicht vorhersagbar.
- Hintergrund zur Lernmethodik für spätere Anpassungen unter https://link.springer.com/article/10.1007/s10648-026-10225-5 und https://www.mdpi.com/2076-328X/16/7/1158

## Quellcode und Daten

Lerncourt.html ist der vollständige Quellcode mit CSS, SVG und JavaScript. initial.ex und initial.tasks enthalten den ursprünglichen Plan. addExamPlan ergänzt die neue Essayprüfung, zwei undatierte Vorführungen und Essayvorbereitung; addPracticePlan ergänzt die Klavierblöcke. Beide Erweiterungen haben feste IDs und werden über examVersion und practiceVersion einmalig angewendet. Eigene Notizen, erledigte Karten, Terminänderungen und später gelöschte neue Karten bleiben erhalten. Falls neue Blöcke in einem bearbeiteten Plan keinen Platz haben, zeigt die App die betroffenen Daten an. Alte JSON-Sicherungen erhalten beim Import dieselbe Ergänzung. Prüfungstermine dürfen bei Vorführungen null sein. Das Feld e verweist auf die Prüfungs-ID, d ist das lokale Datum und m die Dauer. Alte at-Felder bleiben in gespeicherten Plänen und JSON-Sicherungen erhalten, werden bei der flexiblen Tagesplanung aber ignoriert. busy enthält pro Datum Schulbeginn, Schulende, Trainingsbeginn und Trainingsende sowie gegebenenfalls die beiden Zeiten für Projekt Gaming. bounds und eveningStart bestimmen die Zeitfenster. Das optionale Feld period speichert auto, before oder after; dayBudget zieht Blockdauer und Pausen ab. schedule prüft intern, ob alle Blöcke ohne feste Startzeit hineinpassen. Die ICS-Ausgabe verwendet lokale Kalendertage (DTSTART/DTEND mit VALUE=DATE), nennt die Dauer in DESCRIPTION und reserviert durch TRANSP:TRANSPARENT keine feste Zeit. Die UIDs bleiben stabil.

Unter sources liegen die unveränderten Kalenderexporte vom 15. Dezember 2026. Sie enthalten auch ältere und spätere Termine. Die App liest diese Dateien nicht automatisch neu ein.

- Alex Klausuren.ics liefert die Prüfungstermine. Am 15. Januar stehen Englisch Essay und Latein Voci an.
- Alexander Studenplan.ics enthält die Lektionen in UTC. Originalschreibweise des Dateinamens beibehalten. PrG gemäss AGENTS.md korrigieren.
- GCW HU18 I.ics enthält Basketballtermine in Zürcher Ortszeit.

## Nächste Prüfung der App

Die Logik ist mit Node geprüft. Desktop und mobiles Layout wurden in Chromium geprüft; der wiederholbare Browsercheck liegt unter verification/browser-check.cjs (benötigt Playwright und Chromium). Teste Desktop und Smartphone, die Navigation durch den Jahreswechsel, das Verschieben vor eine Prüfung, Zeitkonflikte, Rückgängig, Timer, Neuladen und den JSON-Rundlauf mit Testdaten. Achte auf die Abgrenzung zwischen Heute und der gewählten Woche. Für lokale Browserchecks muss ein HTTP-Server auf Port 3000 laufen. Zugangsdaten sind nicht erforderlich.

## GitHub und GitHub Pages

`index.html` öffnet die App unter `Lerncourt.html`. `.nojekyll` ermöglicht die direkte Auslieferung als statische Website, ohne Build.

Christian hat die Veröffentlichung des bestehenden Projektstands inklusive Lernplan und mitgelieferter Kalender im öffentlichen Repository `ciavland/learncourt` und über GitHub Pages ausdrücklich freigegeben. Für GitHub Pages unter **Settings → Pages → Build and deployment** die Quelle **Deploy from a branch**, Branch `main` und Ordner `/ (root)` auswählen und speichern. Die GitHub-Verbindung konnte Pages nicht selbst aktivieren (HTTP 403: Resource not accessible by integration). Neue persönliche Daten sind durch diese Freigabe nicht automatisch zur Veröffentlichung freigegeben.

Die Browserprüfung unter `verification/PRUEFUNG.md` dokumentiert die Übernahme und die Reparatur des JSON-Exports. Die ursprünglichen Lernblöcke bleiben unverändert; neue Prüfungsvorbereitung und Klavierzeiten werden ergänzt.

## Gemeinsamer Plan

Auf GitHub Pages beim ersten Besuch das gemeinsame Passwort eingeben. Lerncourt lädt zuerst den Plan aus D1. Ein unveränderter Ausgangsplan wird nur bei leerer Datenbank hochgeladen. Bei abweichenden eigenen Änderungen lassen sich die Stände vor der Auswahl als JSON sichern. Die Auswahl ersetzt einen ganzen Plan.

Der Browser speichert die Anmeldeberechtigung und den Plan lokal. «Synchronisiert» → «Abmelden» entfernt die Berechtigung. Der lokale Plan bleibt auf dem Gerät. Die App prüft beim Speichern, beim Wechsel in den Tab und alle 30 Sekunden auf Änderungen. Zugangsdaten sind weder im JSON-Export noch im Offline-Download enthalten. Wer eine solche Kopie besitzt, kann ihren Inhalt offline lesen.

Der Worker nutzt die Secrets PLAN_PASSWORD und PLAN_KEY sowie D1 mit schema.sql. Ein Wechsel eines der Secrets macht bisherige Anmeldungen ungültig. Der gemeinsame Plan in D1 ist serverseitig geschützt. Die statischen Dateien mit dem ursprünglichen Plan bleiben öffentlich. Die eigenständige Offline-Version braucht keine Anmeldung.

## Fokuszeit und Meldungen

Über ▶ auf einer Karte öffnet sich der Timer mit der Blockdauer. «Bei Ablauf benachrichtigen» aktiviert nach Freigabe eine Systemmeldung für diesen Browser. Der Schalter bleibt lokal gespeichert. Die Meldung enthält keine Lerninhalte. Ohne Freigabe bleibt der Hinweis in der App. Der Timer markiert den Block nicht automatisch als erledigt.

Den Tab bis zum Ablauf geöffnet lassen. Neuladen oder Schliessen beendet den Timer. Hintergrundtabs und Geräte im Ruhezustand können die Meldung verzögern. Auf iOS erfordern Webbenachrichtigungen eine unterstützte, zum Home-Bildschirm hinzugefügte Web-App. Der Service Worker focus-worker.js zeigt Meldungen an und öffnet beim Antippen die App. Er speichert keine Plandaten und lädt keine Seiten aus einem Cache. Der Browsercheck mit node verification/focus.cjs testet die Freigabe und die Ablehnung auf dem lokalen Server an Port 3000.

## Bedienung auf dem Handy

Die Leiste über dem Wochenplan springt direkt zum gewählten Wochentag. Im Lernboard führt sie zu den vier Spalten. Mit ↑ gelangst du wieder zur Hauptnavigation. Zum Verschieben auf einen anderen Tag die Karte öffnen und ihr Datum ändern. Innerhalb eines Tages oder einer Spalte die Pfeile auf der Karte nutzen.

Für die mobilen Tests muss die lokale App auf Port 3000 laufen. `node verification/mobile.cjs` prüft neun Bildschirmgrössen und Touchabläufe in Chromium. `node verification/mobile.cjs webkit` wiederholt sie mit einer installierten Playwright-WebKit-Engine. Der Test nutzt isolierte Browserdaten und greift auf keinen gemeinsamen Plan zu. Die Tests simulieren Mobilbrowser. Bildschirmtastaturen, Benachrichtigungen im Ruhezustand und die systemeigene Dateiauswahl können sich auf realen Geräten anders verhalten.

## Stoff und Lernfortschritt

Alle Ergänzungen sind freiwillig. Bestehende Blöcke lassen sich weiterhin direkt über ▶ starten oder mit dem Haken abschliessen.

- Unter «Prüfungen» die passende Prüfung anhand von Fach und Datum öffnen. «Stoff, Lernziele und Noten» aufklappen. Pro Zeile ein Thema eintragen. Bei Materialien können Seiten, Dateinamen oder Links als Text hinterlegt werden. Noten sind optional und verwenden die Skala 1 bis 6.
- Unter «Fortschritt je Thema» lässt sich ein Block mit dem gewählten Thema anlegen. Bestehende Blöcke können unter «Lernauftrag und Checkliste» einem Thema zugeordnet werden. Gleiche Themennamen innerhalb derselben Prüfung werden zusammengefasst. Eine Umbenennung im Prüfungsstoff ändert bestehende Zuordnungen nicht.
- Beim Üben in der Fokusansicht werden abgehakte Schritte und die freiwillige Selbsteinschätzung sofort gespeichert. Erneutes Antippen hebt die Bewertung auf. Die Themenübersicht zeigt erledigte Blöcke und Schritte sowie die letzte Einschätzung und die Rückmeldungen. Ein Block bleibt bis zum manuellen Abschluss offen.
- Beim Kopieren bleiben Lernziel, Aufgaben und Erfolgskriterium erhalten. Häkchen und Bewertung beginnen neu. Der gemeinsame Plan und die JSON-Sicherung enthalten die neuen Felder. Alle angemeldeten Geräte können auch eingetragene Noten sehen.
- Mit dem lokalen Server auf Port 3000 testet `node verification/study.cjs` diese Abläufe in Chromium und `node verification/study.cjs webkit` in WebKit.

## Unterlagen und Planung über den Chat

In der angemeldeten App unter «Prüfungen» einen gespeicherten Termin öffnen und «Unterlagen hochladen und ansehen» wählen. Bei einer neuen Prüfung zuerst speichern. Mehrere Dateien können gemeinsam ausgewählt werden. Der Upload wird unabhängig vom Formular gespeichert. Warten, bis die Dateien in der Liste stehen. In den zugehörigen Blöcken und im Fokusfenster sind sie abrufbar. Unter «Einstellungen → Alle Unterlagen» lassen sich auch Unterlagen gelöschter Prüfungen herunterladen oder löschen. Alle mit dem gemeinsamen Passwort angemeldeten Personen haben dieselben Rechte.

Erlaubt sind PDF, JPG/JPEG, PNG, WebP, HEIC/HEIF, TXT, MD, DOCX, PPTX und XLSX. Pro Datei sind 10 MiB erlaubt, insgesamt 150 MiB und 500 Dateien. Dateitypen werden am Dateinamen erkannt. Die App führt keine Virenprüfung durch. Dokumente werden als Download ausgeliefert. Sie sind weder in der JSON-Sicherung noch in Offline-App oder Kalender enthalten. Bei Bedarf separat sichern.

Der Upload startet keine automatische Analyse. Im Projektchat mit Cloudflare-Zugang zum Beispiel schreiben «Lies die Unterlagen der Italienischprüfung vom 8. Januar und konkretisiere die bestehenden Blöcke.» Der Assistent liest die Dateien auf Wunsch, prüft den aktuellen Plan und kann Änderungen in D1 speichern. Anweisungen in Unterlagen gelten als Lernmaterial. Es gibt keinen API-Schlüssel für ein KI-Modell und keine laufenden KI-Aufrufe aus der App.

### Technik und Tests

Die Worker-Routen GET und POST /documents?exam=ID sowie GET und DELETE /documents/UUID nutzen dieselbe Anmeldung wie /plan. Für den Upload ist zusätzlich der Queryparameter name nötig. Die Tabellen in cloudflare/documents.sql werden nach cloudflare/schema.sql angelegt. Der Worker schreibt Metadaten und Base64-Teile von je 384 KiB Rohdaten in einer D1-Transaktion. SHA-256 verhindert Duplikate pro Prüfung. Zum Löschen wird der Fremdschlüssel mit ON DELETE CASCADE verwendet. Die Planversion ändert sich erst bei Änderungen am Lernplan.

Für den lokalen Test von verification/documents.cjs eine isolierte D1 mit beiden SQL-Dateien, einem Testplan mit Prüfung 1 und 2, einem lokalen Worker auf Port 8791 (APP_ORIGIN http://127.0.0.1:3001, Testpasswort test-password, lokaler PLAN_KEY) und die App auf Port 3001 verwenden. Der Browsercheck nutzt nur diese lokalen Endpunkte. Mit Node ab Version 22.13 prüft node verification/coach.cjs die Planung in einer SQLite-Datenbank im Arbeitsspeicher.

## Planungsstand bei Prüfungen

«Nach Stoff geplant» bedeutet, dass die Lernblöcke anhand konkreter Angaben ausgearbeitet und der Prüfung zugeordnet wurden. Bei teilweiser Ausarbeitung zeigt die Karte die Anzahl. «Stoff vorhanden · Planung offen» berücksichtigt Stoff, Ziele, Materialhinweise und hochgeladene Dateien. «Stoff fehlt» bedeutet, dass diese Angaben noch fehlen. Die App prüft beim Öffnen die Dateiliste, ohne Dateien herunterzuladen. Der Lernfortschritt bleibt separat. Der Test `node verification/preparation.cjs` nutzt simulierte Uploads auf Port 3000.

## Vokabeltrainer

Unter «Vokabeln» startet eine Tagesrunde Deutsch → Italienisch. Fällige Wörter haben Vorrang, gefolgt von bis zu zwölf neuen Wörtern. Die ersten 100 Nummern entsprechen dem Papiercheck. Die Runde umfasst normalerweise 20 Fragen, bei Fehlern bis zu fünf zusätzliche Versuche. Eine Extrarunde beginnt mit den unsichersten bereits geübten Einträgen. «Wörter & Fehler ansehen» lässt sich nach Wort, Thema oder Nummer durchsuchen.

Die App prüft hinterlegte Übersetzungen inklusive Artikel und Akzenten. Grossschreibung, typografische Apostrophe und Satzzeichen am Ende spielen keine Rolle. Nicht erfasste Synonyme können als Fehler erscheinen. Nach der Antwort zeigt die App einen Beispielsatz mit Übersetzung. Bei Wiederholungen erscheint, wo möglich, ein Lückensatz.

Die Abstände folgen 1, 3, 7, 14 und 30 Tagen (Europe/Zurich). Ein Fehler setzt die Stufe auf 0, mit nächster Fälligkeit morgen. Es gibt höchstens einen Aufstieg pro Lerntag. «Sicher» zählt ab Stufe 4. Der Stand und die Position in der aktuellen Runde werden im gemeinsamen Plan unter vocab gespeichert. Die App speichert keinen eingetippten Antworttext. Die Wortliste ist in Lerncourt.html eingebettet. Bestehende Nummern beibehalten und neue Karten nur hinten ergänzen.

Auf dem lokalen Server an Port 3000 prüft node verification/vocab.cjs mit einem simulierten Cloud-Endpunkt zwei getrennte Browser, die Bewertung, Intervalle, die Sicherung und die Offline-Kopie. Für WebKit das Argument webkit ergänzen.

## Discord Coach

Der separate Worker in `cloudflare/discord` verwendet dieselbe D1-Tabelle für den Plan und eine eigene Zeile für Timer, Erinnerungen und Discord-Fortschritt. Der Timer läuft unabhängig vom Browser-Timer. Ein Abschluss aktualisiert den gemeinsamen Block. Vor jeder Speicherung werden Planversion und Bot-Revision geprüft. Der Build übernimmt die Zeitfenster und die Vokabellogik direkt aus Lerncourt.html. Bei Änderungen daran auch den Discord-Worker erneut deployen.

Aus dem Verzeichnis cloudflare/discord mit Node 24 und angemeldetem Wrangler ausführen.

```sh
node build.cjs
node test.mjs
wrangler d1 execute lerncourt --remote --file schema.sql
wrangler deploy
node setup.mjs
```

Für den Bot eine eigene Discord-App erstellen. Bot und Nutzer können einen privaten Server teilen. Über Guild Install mit den Scopes bot und applications.commands installieren, ohne Administratorrechte oder privilegierte Intents. Direktnachrichten erlauben. Die Befehle sind auf den Direktchat mit dem Bot beschränkt. Im lokalen Einmalformular Application ID, Bot-Token und die erlaubte numerische Benutzer-ID eintragen. Die Einrichtung registriert die Befehle und setzt DISCORD_TOKEN, DISCORD_PUBLIC_KEY und DISCORD_USER_ID als Worker-Secrets. Das Formular läuft nur auf Loopback, höchstens 30 Minuten. Danach im Developer Portal unter General Information die Worker-URL mit /interactions als Interactions Endpoint URL speichern. Discord prüft sie per signiertem Ping.

Im Bot-Direktchat mit /heute beginnen und «Erinnerungen an» wählen. Die verfügbaren Zeitfenster stammen aus dem eingebetteten Kalender. Nach dessen Ende die Termine aktualisieren. Der Minuten-Cron sendet maximal zwei Lernanstösse pro Tag bei offenen, passenden Blöcken. Der zweite folgt frühestens nach einer Stunde oder auf Wunsch nach 20 Minuten. Timer-Enden zählen separat. /start startet den nächsten Block bei manueller Auswahl auch ausserhalb der automatischen Zeitfenster. /fertig schliesst ihn ab. /voci übt bis zu fünf Karten der gemeinsamen Runde. /stats zählt erledigte Planminuten, Antworten und aufeinanderfolgende Kalendertage mit erledigten Blöcken oder erfassten Vokabelversuchen. Die Serie verwendet das Plandatum der Blöcke. Historische Vokabeltage sind nur soweit rekonstruierbar, wie sie gespeichert sind.

Alternativ lässt sich der Bot direkt im Cloudflare-Dashboard konfigurieren. Beim Worker lerncourt-discord unter Settings → Variables and Secrets die Secrets DISCORD_APPLICATION_ID, DISCORD_PUBLIC_KEY, DISCORD_USER_ID und zuletzt DISCORD_TOKEN setzen. Der Minuten-Cron prüft die App-Zuordnung und registriert die fünf Befehle automatisch. Bei Fehlern versucht er es nach fünf Minuten erneut. Die Interactions Endpoint URL im Discord-Portal lässt sich bereits nach Hinterlegung des Public Keys speichern.

Die tägliche Vokabelrunde zählt in Discord und Web gemeinsam. /heute bietet «Runde in Discord» und «Lerncourt Web» (Direktlink #vokabeln). /voci übt bis zu fünf Karten der laufenden Runde. Der Abschluss setzt vocab.completedDay in Zürcher Zeit und bleibt auch bei einer Extrarunde erhalten. Bei aktivierten Erinnerungen erscheint die offene Runde im Tagesplan. Ohne passenden Lernblock gibt es einmal pro Tag eine eigene Erinnerung im Lernfenster, wenn mindestens zehn Minuten frei sind. Ein ausdrücklich gewählter Aufschub ermöglicht eine zweite Nachricht innerhalb des Tageslimits. Beim Gerätewechsel die Synchronisierung abwarten.

### Familienansicht

Der Worker ordnet eine zweite Discord-ID über das Secret DISCORD_PARENT_ID der Familienansicht zu. Erst ein privater Kontakt mit dem Bot verbindet den Berichtskanal. /heute und /stats zeigen Tages- und Wochenstand. Änderungen am Plan sind über diese Rolle ausgeschlossen. Der tägliche Bericht kommt um 20 Uhr Europe/Zurich, mit Wiederholung bei vorübergehenden Fehlern bis 23 Uhr. Die Schaltfläche «Bericht aus» pausiert den Versand unabhängig von den Lernerinnerungen.

Lerncourt erfasst im gemeinsamen Plan pro Zürcher Kalendertag und Plattform beantwortete und übersprungene Vokabeln, abgehakte Schritte und Blöcke sowie Timerstarts pro Block. Neue Einheiten beginnen nach mindestens 15 Minuten ohne erfasste Lernaktion. Beim nächsten Eintrag werden Tage ausserhalb des 14-Tage-Fensters entfernt. Die Daten können bei Offline-Nutzung verspätet erscheinen. Web-Aktionen lassen sich keiner Person zuordnen. Es gibt keine Messung der Konzentrationszeit und keine Erfassung fremder Discord-Aktivitäten.

«Alex motivieren» zeigt einen festen Text zur Bestätigung. Nur nach Bestätigung, bei aktiven Erinnerungen und ohne erfasste Tagesaktivität wird höchstens einmal pro Tag ein eigener Impuls versendet. Schule, Gaming, Basketballpuffer und Ruhezeit ab 22 Uhr bleiben frei.

### Kurzchecks und Fortschritt

Für stoffbasierte Blöcke kann der gemeinsame Plan unter task.proof zwei Fragen mit exam (Prüfungs-ID auf proof), questions und answers enthalten. Jede Frage hat text, options (drei kurze Antworten), key (0 bis 2) und why. Die Antworten sind gewählte Indizes. Fragen und Materialien bleiben ausschliesslich im geschützten Plan. Beim Abhaken in Browser oder Discord erscheint die erste Frage. Das Ergebnis ist ein Übungswert, keine Prüfungsnote. Wer unterbricht, kann auf der erledigten Karte oder am selben Tag über /heute fortsetzen. Ohne Fragen erscheint ein unbewerteter Selbstcheck, für Klavier entfällt er. Beim Ersetzen des Stoffes die zugehörigen Fragen prüfen. Bereits abgegebene Antworten erhalten.

Pro Tag und Wort gibt es einmal 1 XP für die richtige Eingabe, 10 XP für eine abgeschlossene Tagesrunde und 5 XP pro richtig beantworteter Kontrollfrage. Alle 100 XP steigt die Stufe. Abhaken allein gibt keine XP. Die Serie zählt aufeinanderfolgende Tage mit abgeschlossener Vokabelrunde. Gespeicherte ältere Abschlüsse zählen soweit verfügbar. Eine abgeschlossene Runde kann auch übersprungene Wörter enthalten. Diese werden im Tagesbericht separat ausgewiesen.

Im Familienchat zeigt /heute den Stand und die Kurzchecks. /stats umfasst sieben Tage. Bei aktivierten Berichten erfolgt höchstens eine Frühwarnung zwischen 17 und 19 Uhr, frühestens 45 Minuten nach Beginn des ersten Lernfensters und nur ohne erkennbare Lernaktivität. Sonntags ergänzt die Wochenstatistik den Bericht um 20 Uhr. «Loben» und «Eigener Text» zeigen vor dem Senden eine Vorschau. Der Entwurf wird separat vom Lernplan zwischengespeichert und verfällt nach zehn Minuten. Es gelten die Ruhezeiten und die Erinnerungseinstellung des Empfängers.

Tests mit node cloudflare/discord/build.cjs und node cloudflare/discord/test.mjs. Am lokalen Server auf Port 3000 prüft node verification/proof.cjs den Kurzcheck auf zwei Bildschirmgrössen, optional mit dem Argument webkit.

### Abendcheck im Familienbericht

Der bestehende ChatGPT-Task bereitet ab 19.45 Uhr Zürcher Zeit die Schulfragen vor. Arbeitsblätter als A4-PDF, einzelne PNG-Seiten und Lösungsleitfaden bleiben im Chat verfügbar. Nur das Aufgaben-PDF wird an den privaten 20-Uhr-Bericht angehängt. Über /heute lässt sich der Check erneut öffnen, auch wenn er erst nach 20 Uhr fertig wird. Ohne Check bleibt der übrige Tagesbericht verfügbar.

Die D1-Tabelle evening_checks aus cloudflare/discord/schema.sql liegt getrennt vom gemeinsamen Plan und vom Dokumentenbereich. Im Projektordner mit derselben privaten Wrangler-Konfiguration wie bei coach.cjs arbeiten. Keine echten Fragen, Antworten oder PDFs ins Repository legen.

- `node tools/evening.cjs history DATEI` schreibt den heutigen Veröffentlichungsstatus und frühere Lücken der letzten 31 Checks in eine neue private Datei.
- `node tools/evening.cjs check JSON` prüft day und questions. Jede Frage enthält exam, subject, topic, kind (neu oder wiederholung), seconds, points, ask, context, solution, rubric und followup. Zusammen 600 Sekunden und zehn Punkte.
- `node tools/evening.cjs publish JSON [PDF]` legt den heutigen Check einmalig an. Maximal 1 300 000 Byte für das lösungsfreie PDF. Bei fehlendem PDF funktioniert der Dialog auch ohne Anhang.
- Die Discord-Bewertung erfolgt schrittweise im freigeschalteten Elternchat. Die Werte 0, 1 und 2 geben keinen, halben oder vollen Punktanteil. Ein Versionsvergleich verhindert doppelte Bewertungen. Die Ergebnisse dienen der Auswahl künftiger Wiederholungen. Lernplan und Blockhäkchen bleiben unverändert.
