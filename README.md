# 3D Fensterprofil & Verglasungs-Explorer

Interaktive webbasierte **Three.js 3D-Visualisierung** eines L-förmigen Fensterprofil-Querschnitts auf 45°-Gehrung (1-fach, 2-fach und 3-fach Verglasung) inklusive Modernisierungs-Regler, Bauphysik-Simulationen (Wärmestrom, Kondensat, Thermografie, Schallschutz) und 2-Klick-Röntgen-Hotspots.

> **Produktionsbereit für GitHub Pages:** Komplett ohne GLB-/Datei-Upload und ohne Build-Tooling (kein `npm build` erforderlich).

---

## Projektstruktur

```text
.
├── index.html          # Startseite der eigenständigen 3D-Webanwendung
├── favicon.svg         # Browser-Tab-Icon
├── .nojekyll           # Schnelles statisches Hosting auf GitHub Pages
├── README.md           # Dokumentation & Hosting-Anleitung
├── css/
│   └── styles.css      # Responsives UI-Design
└── js/
    ├── app.js          # Three.js 3D-Engine, 45°-Gehrungs-Mehrkammerprofil & Simulationen
    └── data.js         # Bauphysik-Kennwerte (Uw, dB, Oberflächentemp.), Vor-/Nachteile & Hotspots
```

---

## Auf GitHub Pages live schalten

1. Neues **Public Repository** auf GitHub erstellen (z. B. `fensterprofil-3d-explorer`).
2. Alle Dateien aus diesem Paket (`index.html`, `favicon.svg`, `.nojekyll`, `README.md` sowie die Ordner `css/` und `js/`) in das Hauptverzeichnis (`main`-Branch) hochladen.
3. Im Repository auf **Settings** → **Pages** klicken.
4. Unter **Build and deployment** → **Source**: `Deploy from a branch` wählen.
5. Branch **`main`** und Ordner **`/ (root)`** auswählen und mit **Save** bestätigen.
6. Nach ca. 30–60 Sekunden ist die Anwendung live unter:
   `https://<dein-github-nutzername>.github.io/<repository-name>/`

---

## Optional: Per iFrame in eine bestehende Website einbetten

```html
<iframe
  src="https://<dein-github-nutzername>.github.io/<repository-name>/"
  width="100%"
  height="760"
  style="border: 0; border-radius: 14px;"
  loading="lazy"
  title="3D Fensterprofil & Verglasungs-Explorer">
</iframe>
```
