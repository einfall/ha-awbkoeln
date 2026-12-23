# AWB Köln für Home Assistant

Abfuhrtermine der AWB Köln mit Kalender, Countdown und eigener Dashboard-Karte. Die inoffizielle Integration unterstützt mehrere Adressen und Hausnummernzusätze.

## Vorschau

### Dashboard-Karte

![Farbige Tonnen, Countdown, Monatskalender und kommende Verschiebungen](docs/images/dashboard.png)

### Geräteansicht in Home Assistant

![Abfuhrkalender und fünf Sensoren mit farbigen Symbolen](docs/images/sensoren.png)

## Installation über HACS

[Repository in HACS öffnen](https://my.home-assistant.io/redirect/hacs_repository/?owner=einfall&repository=ha-awbkoeln&category=integration)

1. In HACS unter „Benutzerdefinierte Repositories“ die URL `https://github.com/einfall/ha-awbkoeln` als **Integration** hinzufügen.
2. **AWB Köln** herunterladen und Home Assistant neu starten.
3. Unter Einstellungen → Geräte & Dienste → Integration hinzufügen **AWB Köln** auswählen. Pro Zeile eine Straße mit Hausnummer eingeben. Für getrennt verwaltete Adressen einzelne Einträge anlegen.
4. Die Oberfläche neu laden. Im gewünschten Dashboard über Bearbeiten → Karte hinzufügen → **AWB Köln** den Kalender auswählen. Die Karte wird automatisch registriert. Es ist keine zusätzliche Dashboard-Ressource nötig.

Wer bereits Version 1.1.0 manuell installiert hat, kann die Integration über HACS im selben Ordner aktualisieren. Die bestehenden Integrationseinträge bleiben erhalten. Nach Updates Home Assistant neu starten und das Dashboard neu laden.

## Funktionen

- Pro Adresse ein Kalender und fünf Sensoren für Restmüll, Bio, Papier, Wertstoff und die nächste Abholung.
- Anzeige „Heute“, „Morgen“ oder „In N Tagen“. Für Automationen steht das numerische Attribut `tage` zur Verfügung.
- Visueller Karteneditor mit farbigen Tonnen, Monatsansicht und bis zu fünf vermuteten Verschiebungen.
- Aktuelles Jahr und Folgejahr, soweit bei der AWB verfügbar. Aktualisierung alle zwölf Stunden. Für den Tageswechsel die Zeitzone Europe/Berlin verwenden.

Die Abholtage stammen aus dem [AWB-Abfuhrkalender](https://www.awbkoeln.de/abfuhrkalender/). Die ursprünglichen Termine bei Abweichungen sind Schätzungen anhand der üblichen Wochentage. Bei unregelmäßiger Abholung können Hinweise fehlen oder falsch sein.

## Daten und Bildquellen

Die Adresssuche übermittelt Straße und Hausnummer an die AWB Köln. Der Kalenderabruf verwendet Straßencode und Hausnummer. Die Integration benötigt eine Internetverbindung. Keine Verbindung zu einem Konto erforderlich.

AWB-Symbol von [AWB Köln](https://www.awbkoeln.de/favicon-32x32.png). Die farblich angepassten Material Design Icons stammen von Pictogrammers, siehe [Lizenz](custom_components/awb_koeln/MDI-Lizenz.txt).
