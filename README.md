# Lerncourt · Übergabe vom 15. Dezember 2026

Lerncourt plant Alex’ Vorbereitung auf 19 Termine vom 8. Januar bis 18. Februar 2027. Der Plan beginnt am Montag, 21. Dezember 2026. Die Aufgaben sind vorläufige Lernvorschläge. Die Termine stammen aus dem Kalender, die konkreten Prüfungsinhalte folgen später.

## Start

ZIP entpacken und im Ordner lerncourt arbeiten. Der kurze Startprompt steht in START.md. Lerncourt.html läuft direkt im Browser. Für eine lokale Vorschau bei Bedarf im Projektordner python3 -m http.server 8000 --bind 127.0.0.1 ausführen und /Lerncourt.html öffnen. Kein Build, keine Zugangsdaten, keine Paketinstallation. Für die Tests Node.js ab Version 18 verwenden.

- node tools/check.cjs prüft den mitgelieferten Ausgangsplan gegen den Kalender und führt die drei Ansichten mit einem vereinfachten DOM aus.
- node tools/check.cjs --export ersetzt Lernzeiten.ics durch den Export des eingebetteten Ausgangsplans. Nur nach geplanten Änderungen ausführen. Für einen im Browser bearbeiteten Plan stattdessen den Export in der App verwenden.
- Die Datei Lernzeiten.ics enthält ausschliesslich 74 Lernblöcke. Sie ist eine Momentaufnahme. Nicht zusätzlich zum veralteten Kalender mit 129 Blöcken in denselben Kalender importieren. Es gibt keine automatische Synchronisierung.

## Was schon funktioniert

Die App umfasst Lernboard mit vier Spalten, Wochenansicht mit Unterricht und Basketball, Prüfungsübersicht, Fachfilter, Drag-and-drop, Kartenbearbeitung, Tagesumplanung, Timer, Notizen, Fortschritt, JSON-Sicherung und ICS-Export. Im Browser speichert sie unter lerncourt-v2. Ein Browserwechsel oder eine andere URL kann einen anderen Speicherstand zeigen. Individuelle Browserdaten sind im ZIP nicht enthalten. Falls bereits persönliche Änderungen existieren, in der bisherigen App die JSON-Sicherung exportieren und in der neuen App laden.

## Planung und Korrekturen

- 74 Blöcke an 46 Lerntagen, 3’000 Minuten insgesamt, Median 45 Minuten. Höchstens zwei Blöcke und zwei Fächer pro Tag im Ausgangsplan, maximal 90 Minuten reine Lernzeit. 10 Minuten Pause zwischen Blöcken. Der erste Entwurf mit 129 kurzen Blöcken ist überholt.
- Während der Schulzeit bleiben Dienstage lernfrei. An Ferientagen ist Lernen auch dienstags möglich. Am 24.–26. und 31. Dezember sowie am 1. Januar ist kein Lernen geplant.
- Montags zwischen Schulschluss und Projekt Gaming lernen, Zeitfenster 14.00–15.55 Uhr. Sonst 45 Minuten nach Schulende und spätestens 60 Minuten vor dem Training. Diese Puffer sind Schätzwerte. Spiele, Reisestrecken und sonstige Aktivitäten sind nur berücksichtigt, soweit sie als Sperrzeiten in busy stehen.
- Bei der Wiederholung ohne Unterlagen beginnen, mit Lösungen vergleichen und Fehler später nochmals prüfen. Ähnliche Aufgabentypen innerhalb eines Fachs mischen. Kurze Blöcke für Vokabeln, längere für Aufgaben und Aufsätze. Die konkreten Längen und Fachgrenzen sind Planungsentscheidungen. Eine Note ist daraus nicht vorhersagbar.
- Hintergrund zur Lernmethodik für spätere Anpassungen unter https://link.springer.com/article/10.1007/s10648-026-10225-5 und https://www.mdpi.com/2076-328X/16/7/1158

## Quellcode und Daten

Lerncourt.html ist der vollständige Quellcode mit CSS, SVG und JavaScript. initial.ex enthält Termine, initial.tasks enthält Lernblöcke. Das Feld e verweist auf die Prüfungs-ID, d ist das lokale Datum, m die Dauer und at bei manueller Planung die Startminute ab Mitternacht. busy enthält pro Datum Schulbeginn, Schulende, Trainingsbeginn und Trainingsende sowie gegebenenfalls die beiden Zeiten für Projekt Gaming. bounds und schedule berechnen Zeitfenster und Startzeiten. Die ICS-Ausgabe verwendet für die vorliegenden Wintertermine UTC+1. Vor einer Erweiterung in die Sommerzeit auf Europe/Zurich mit Zeitumstellung umstellen.

Unter sources liegen die unveränderten Kalenderexporte vom 15. Dezember 2026. Sie enthalten auch ältere und spätere Termine. Die App liest diese Dateien nicht automatisch neu ein.

- Alex Klausuren.ics liefert die Prüfungstermine. Am 15. Januar stehen Englisch Essay und Latein Voci an.
- Alexander Studenplan.ics enthält die Lektionen in UTC. Originalschreibweise des Dateinamens beibehalten. PrG gemäss AGENTS.md korrigieren.
- GCW HU18 I.ics enthält Basketballtermine in Zürcher Ortszeit.

## Nächste Prüfung der App

Die Logik ist mit Node geprüft. Eine visuelle Prüfung im echten Browser steht aus. Teste Desktop und Smartphone, die Navigation durch den Jahreswechsel, das Verschieben vor eine Prüfung, Zeitkonflikte, Rückgängig, Timer, Neuladen und den JSON-Rundlauf mit Testdaten. Achte auf die Abgrenzung zwischen Heute und der gewählten Woche. Das Paket enthält keinen laufenden Server, keine Cloud-Konfiguration und keine Zugangsdaten.

## GitHub und GitHub Pages

`index.html` öffnet die App unter `Lerncourt.html`. `.nojekyll` ermöglicht die direkte Auslieferung als statische Website, ohne Build.

Christian hat die Veröffentlichung des bestehenden Projektstands inklusive Lernplan und mitgelieferter Kalender im öffentlichen Repository `ciavland/learncourt` und über GitHub Pages ausdrücklich freigegeben. Für GitHub Pages unter **Settings → Pages → Build and deployment** die Quelle **Deploy from a branch**, Branch `main` und Ordner `/ (root)` auswählen und speichern. Die GitHub-Verbindung konnte Pages nicht selbst aktivieren (HTTP 403: Resource not accessible by integration). Neue persönliche Daten sind durch diese Freigabe nicht automatisch zur Veröffentlichung freigegeben.

Die Browserprüfung unter `verification/PRUEFUNG.md` dokumentiert die Übernahme und die Reparatur des JSON-Exports. Der Lernplan ist unverändert.
