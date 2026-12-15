# Übernahmeprüfung

AGENTS.md, README.md und START.md vollständig gelesen. Der ursprüngliche Lernplan, alle 19 Prüfungstermine, die 74 Lernblöcke mit 3000 Minuten sowie die ICS-Dateien bleiben unverändert.

`node tools/check.cjs`: bestanden, inklusive Zeitfenster, Pausen, Projekt Gaming und ICS-Abgleich.

Browserprüfung in Chromium: Desktop 1440 × 1000 und simuliertes Smartphone 390 × 844. Lernboard, Wochenplan und Prüfungsübersicht visuell anhand der sechs PNG-Dateien geprüft; keine horizontale Überbreite. Jahreswechsel, Fachfilter, Ablehnung eines Lernblocks am Prüfungstag, Ablehnung eines Zeitkonflikts, Notizen nach Neuladen, Erledigt und Rückgängig, Timer Start/Pause sowie tatsächlicher JSON-Download und Rückimport bestanden. Keine JavaScript-Laufzeitfehler im abschliessenden Durchlauf. Testdaten ausschliesslich in isolierten Browserkontexten, danach verworfen.

Ein Fehler wurde behoben: Die zentrale Button-Erzeugung maskiert jetzt Anführungszeichen im onclick-Attribut. Dadurch funktioniert die zuvor defekte JSON-Sicherung; auch andere Buttons mit Anführungszeichen werden korrekt erzeugt.

`browser-check.cjs` dokumentiert den Durchlauf. Benötigt Playwright und Chromium (in dieser Cloud-Umgebung vorhanden) sowie den laufenden lokalen Server auf Port 3000. Keine Prüfung auf einem physischen Mobilgerät oder in Safari.

Die App läuft im privaten Projekt auf Port 3000 unter /Lerncourt.html. Die Cloud-Preview erfordert die Anmeldung des Eigentümers.
