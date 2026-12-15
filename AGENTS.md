# Lerncourt

Arbeite in diesem Projektordner. Christian möchte die App in Codex Cloud weiterentwickeln, ohne Spaces. Antworte auf Deutsch mit Schweizer Rechtschreibung. Die App ist für Alex in der 5. Klasse einer Zürcher Kantonsschule. Ziel ist eine Note ab 5. Die Lerninhalte und aktuellen Noten sind noch offen.

## Arbeitsweise

- Lies README.md und überprüfe den Ausgangsstand mit node tools/check.cjs. Bearbeite Lerncourt.html direkt. Die Offlinefähigkeit und die bestehende Bearbeitung eigener Karten sollen erhalten bleiben.
- Die drei Originalkalender und die App enthalten persönliche Daten eines Minderjährigen und Angaben zu Dritten. Christian hat die öffentliche Bereitstellung des bestehenden Projektstands im Repository ciavland/learncourt und über GitHub Pages ausdrücklich freigegeben. Dieser Stand darf inklusive Lernplan und mitgelieferter Kalender öffentlich gepusht und veröffentlicht werden. Keine Übertragung an externe Kalenderdienste. Neue persönliche Daten sind durch diese Freigabe nicht automatisch zur Veröffentlichung freigegeben.
- Bestehende lokale Notizen, Erledigt-Status und Terminänderungen respektieren. Vor einer Umstellung des Datenmodells JSON-Export und Rückimport prüfen. Behalte stabile IDs. Eine neue initial-Konstante überschreibt keinen vorhandenen Browserstand.
- Bei neuem Stoff zuerst die konkrete Prüfung über Fach UND Datum zuordnen. Beschriftungen wie «Italienisch» kommen mehrfach vor. Bestehende Vorschläge durch konkrete Übungen, Lernziele und prüfungsnahe Selbsttests mit Korrektur ersetzen. Keine Themen oder Noten erfinden.
- Projekt Gaming findet montags von 16.40 bis 18.15 Uhr statt. Die Dienstagsangabe PrG im Originalkalender ist falsch. Diese Korrektur bei jeder Neuerstellung anwenden.
- Bei Änderungen an der Planung beide Ausgaben abgleichen. Bei bewusst veränderten Zielwerten die entsprechenden Erwartungen in tools/check.cjs aktualisieren und begründen. Keine Prüfungen entfernen, um einen Fehler zu verdecken.
