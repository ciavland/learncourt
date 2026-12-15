# Prüfstand: Wochenplan, Klavier und zusätzliche Termine

AGENTS.md und README.md gelesen. Die ursprünglichen 19 Prüfungstermine und 74 Lernblöcke bleiben mit ihren IDs, Inhalten, Daten und Startzeiten erhalten. Die Originalkalender unter sources sind unverändert.

## Erweiterung

- Italienisch Essay am 31. Januar 2027; vier Vorbereitungsblöcke mit insgesamt 160 Minuten.
- Vorführung IU und Vorführung EnZ unter Prüfungen mit offenem Datum. Die Übungsübersichten sind mit den jeweiligen Klavierblöcken verknüpft. Wird ein Termin gesetzt, zeigt die Übersicht nur die Übungen davor.
- Klavier: neun verfügbare Übungstage in den Weihnachtsferien, danach zwanzig Termine mittwochs/freitags/sonntags bis 19. Februar. Je 20 Minuten IU und EnZ, insgesamt 58 Übungsblöcke und 1160 Minuten.
- Zusammen 78 Lernblöcke und 58 Klavierblöcke, 4320 Minuten. Maximal zwei Schulblöcke und 90 Minuten Prüfungsvorbereitung pro Tag; Klavier wird separat ausgewiesen. Pausen und vorhandene Zeitfenster bleiben bestehen.
- Wochenansicht sortiert Schule, Lernkarten, Klavier, Gaming und Training chronologisch; Prüfungen ohne Uhrzeit stehen als Tageshinweis oben.
- Einmalige Ergänzung alter Browserstände und JSON-Sicherungen mit festen IDs und Versionsmarkierungen. Eigene Notizen und Erledigt-Status bleiben erhalten; später gelöschte neue Karten werden bei Neuladen nicht erneut eingefügt. Wenn individuelle Änderungen keinen Platz lassen, werden betroffene Daten angezeigt.

## Prüfung

`node tools/check.cjs` prüft den tatsächlichen App-Code: unveränderte ursprüngliche Karten und Startzeiten, zusätzliche Termine, 2–3 Tage Klavierabstand nach den Ferien, je 20 Minuten, konfliktfreie Zeitfenster und Pausen, chronologische Reihenfolge, einmalige Migration, Bewahrung eigener Änderungen, Konfliktanzeige und ICS-Abgleich. Der ICS-Export wurde bewusst auf 136 Ereignisse erweitert und neu erzeugt.

`node verification/browser-check.cjs` prüft in Chromium Desktop (1440 × 1000) und simuliertes Smartphone (390 × 844): alle drei Ansichten ohne horizontale Überbreite, zeitliche Reihenfolge in der Schulwoche, Klavierbearbeitung, offene Vorführungen und spätere Terminvergabe, Verknüpfung zum Lernboard, Jahreswechsel, Fachfilter, Prüfungsgrenze, Zeitkonflikte, Notizen nach Neuladen, Erledigt/Rückgängig, Timer Start/Pause, echten JSON-Download/Rückimport sowie Import alter Sicherungen und erneutes Laden ohne Duplikate. Der heruntergeladene Offline-Export wird als vollständiges HTML-Dokument ausgeführt und auf seinen Plan geprüft. Der Cloud-Browser sperrt file://-Navigation; deshalb erfolgt dieser letzte Test über setContent, nicht über einen lokalen Datei-Tab.

Testdaten bleiben in isolierten Browserkontexten und werden verworfen. Screenshots zeigen die drei Ansichten und zusätzlich die Schulwoche vom 4. Januar. Keine Prüfung auf einem physischen Smartphone oder in Safari.

Browsercheck benötigt Playwright und Chromium sowie den lokalen Server auf Port 3000. Die laufende Cloud-Preview bedient /workspace/learncourt/Lerncourt.html. Die öffentliche Bereitstellung erfolgt gemäss Freigabe in AGENTS.md.
