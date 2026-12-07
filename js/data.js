export const GLAZING_CONFIGS = {
  1: {
    panes: 1,
    ug: 5.8,
    spacerLabel: "Keine Isolierkammer (Einzelscheibe 4 mm)",
    pros: [
      "Sehr geringes Flügelgewicht – minimale Belastung der Beschläge",
      "Hohe Lichttransmission und schmale historische Ansichtsbreiten",
      "Geringste Materialkosten (nur für unbeheizte Räume sinnvoll)"
    ],
    cons: [
      "Extremer Wärmeverlust (Uw bis ~5,0 W/m²K) – sehr hohe Heizkosten",
      "Kalte Innenscheibe (~5 °C im Winter) erzeugt Zugluft & Kältestrahlung",
      "Starkes Kondenswasser- und Schimmelrisiko am Fensterfalz",
      "Kaum Schallschutz gegenüber Straßenlärm (~28 dB)"
    ]
  },
  2: {
    panes: 2,
    ug: 1.1,
    spacerLabel: "1 × 16 mm Argon-Gasfüllung + Low-E Beschichtung",
    pros: [
      "Guter Wärmeschutz (Ug ~1,1 W/m²K) – spart bis zu 70 % Wärmeverlust ggü. 1-fach",
      "Moderates Gewicht – ideal für Bestandsgebäude und Sanierungen",
      "Guter solarer Wärmegewinn durch einfallende Wintersonne",
      "Ausgewogenes Preis-Leistungs-Verhältnis"
    ],
    cons: [
      "Erreicht keine KfW-/Passivhaus-Förderwerte für Neubauten",
      "Bei ungedämmten Altbauwänden in strengen Wintern leichtes Randkondensat möglich",
      "Geringere Schalldämmung als asymmetrisches 3-fach-Glas"
    ]
  },
  3: {
    panes: 3,
    ug: 0.5,
    spacerLabel: "2 × 14 mm Argon-Kammern + 2× Low-E + Warme Kante",
    pros: [
      "Spitzen-Wärmedämmung (Uw bis 0,74 W/m²K) auf Passivhaus-Niveau",
      "Behagliche +19,6 °C Oberflächentemperatur innen – kein Kaltluftabfall",
      "Minimalstes Kondensatrisiko dank thermisch getrennter »Warmer Kante«",
      "Hervorragender Schallschutz (bis ~44 dB) für ruhige Wohnräume"
    ],
    cons: [
      "Höheres Glasgewicht (~30–35 kg/m²) erfordert stabile Profile & Stahlarmierung",
      "Größere Bautiefe (ab 82–86 mm) nötig",
      "Bei ungedämmter Altbaufassade muss ein Lüftungskonzept beachtet werden"
    ]
  }
};

export const MATERIAL_CONFIGS = {
  wood_natural: {
    name: "Massivholz Natur",
    isWood: true,
    outerColor: 0xc89358,
    cutColor: 0xdcb07a,
    cavityColor: 0xb07d45,
    roughness: 0.62,
    ufBase: 1.55
  },
  wood_glazed: {
    name: "Holz Nussbaum Lasiert",
    isWood: true,
    outerColor: 0x6a3d22,
    cutColor: 0xc29360,
    cavityColor: 0x512d18,
    roughness: 0.46,
    ufBase: 1.45
  },
  pvc_white: {
    name: "Mehrkammer-Kunststoff Weiß",
    isWood: false,
    outerColor: 0xf1f5f9,
    cutColor: 0xffffff,
    cavityColor: 0xcbd5e1,
    roughness: 0.28,
    ufBase: 0.98
  },
  pvc_anthracite: {
    name: "Mehrkammer-PVC Anthrazit",
    isWood: false,
    outerColor: 0x333b45,
    cutColor: 0xf8fafc,
    cavityColor: 0x94a3b8,
    roughness: 0.34,
    ufBase: 1.0
  }
};

export const HOTSPOTS = [
  {
    id: "glazing",
    number: "1",
    label: "Verglasungspaket",
    tag: "Wärmeschutz & Komfort",
    title: "Abgestuftes Isolierglas & Low-E Beschichtung",
    position: [0.04, 0.72, 0.52],
    camPos: [1.95, 0.95, 2.05],
    camTarget: [0.04, 0.62, 0.35],
    xrayOnZoom: false,
    getText: (state) => {
      if (state.glazing === 1) {
        return "Einzelne 4 mm Floatglasscheibe ohne Dämmkammer. Innenwärme entweicht nahezu ungehindert nach außen; im Winter kühlt die Innenseite stark ab und bildet Tauwasser.";
      }
      if (state.glazing === 2) {
        return "Zwei Floatglasscheiben umschließen einen 16 mm Scheibenzwischenraum mit edlem Argon-Gas. Eine hauchdünne Metalloxid-Schicht (Low-E) reflektiert Heizwärme zurück in den Raum.";
      }
      return "Drei diagonal abgestufte Scheiben mit zwei Argon-gefüllten Dämmkammern und doppelter Low-E-Wärmeschutzbeschichtung. Reduziert Wärmeverluste auf ein Minimum (Ug = 0,5 W/m²K) und hält die Innenscheibe fast auf Raumtemperatur.";
    }
  },
  {
    id: "spacer",
    number: "2",
    label: "Abstandhalter & Glasfalz",
    tag: "Thermische Trennung",
    title: "Warme Kante, Trockenmittel & Verglasungsklötze",
    position: [0.04, -0.06, 0.98],
    camPos: [1.35, 0.22, 2.05],
    camTarget: [0.04, -0.08, 0.72],
    xrayOnZoom: true,
    getText: (state) => {
      if (state.glazing === 1) {
        return "Die Einzelscheibe sitzt direkt mit Dichtprofil im schmalen Holzfalz. Mangels thermischer Trennung bildet dieser Randbereich die kälteste Wärmebrücke.";
      }
      return "Im Randverbund sitzt der Abstandhalter (»Warme Kante«) gefüllt mit feuchtigkeitsbindendem Molekularsieb-Granulat, damit der Scheibenzwischenraum nie beschlägt. Darunter tragen blaue und orange Verglasungsklötze die Glaslast sicher in den Flügel ab.";
    }
  },
  {
    id: "chambers",
    number: "3",
    label: "Mehrkammer-Querschnitt",
    tag: "Rahmenkonstruktion",
    title: "Hohlkammer-Stege & Bautiefe",
    position: [-0.30, -0.78, 0.98],
    camPos: [1.15, -0.45, 2.15],
    camTarget: [-0.12, -0.68, 0.78],
    xrayOnZoom: false,
    getText: (state) => {
      if (state.isWood) {
        return `Massives Schichtholzprofil (${state.depthMm} mm Bautiefe) mit präzisem 45°-Gehrungsschnitt. Holz dämmt von Natur aus solide, benötigt außen jedoch regelmäßige Pflegeintervalle.`;
      }
      return `Echter ${state.chambers}-Kammer-Hohlprofilschnitt mit ${state.depthMm} mm Bautiefe und feinen PVC-Innenstegen. Stehende Luftpolster in den getrennten Kammern unterbinden Konvektion und Wärmebrücken.`;
    }
  },
  {
    id: "steel",
    number: "4",
    label: "Stahlarmierung (Kern)",
    tag: "Statik & Einbruchschutz",
    title: "Blau passivierter Stahlkern in Blendrahmen & Flügel",
    position: [0.02, -0.52, 0.65],
    camPos: [1.45, -0.28, 1.95],
    camTarget: [0.02, -0.55, 0.55],
    xrayOnZoom: true,
    getText: (state) => {
      if (state.isWood) {
        return "Bei Vollholzrahmen übernimmt das verleimte Massivholz selbst die komplette Statik – eine zusätzliche Stahlarmierung im Inneren ist nicht notwendig.";
      }
      return "Im Zentrum der Hauptkammern sitzen ein geschlossenes Vierkant-Stahlrohr (Blendrahmen unten) sowie ein konturiertes U-Stahlprofil (Flügel oben) für höchste Verwindungssteifigkeit bei schweren 3-fach-Gläsern.";
    }
  },
  {
    id: "seals",
    number: "5",
    label: "EPDM-Dichtungsebenen",
    tag: "Schlagregen & Schallschutz",
    title: "Umlaufende Anschlag- & Mitteldichtungen",
    position: [-0.39, -0.48, 0.98],
    camPos: [-1.35, -0.15, 2.05],
    camTarget: [-0.22, -0.45, 0.72],
    xrayOnZoom: false,
    getText: (state) => {
      if (state.seals === 1) {
        return "Einfache Anschlagdichtung: Schützt nur begrenzt vor Zugluft und Schlagregen – ein klassischer Schwachpunkt ungedämmter Bestandsfenster.";
      }
      if (state.seals === 2) {
        return "Zwei umlaufende EPDM-Dichtungsebenen (außen und innen) sowie Glasfalzdichtungen trennen Nass- und Trockenzone zuverlässig.";
      }
      return "Drei Dichtungsebenen inklusive zentralem Mitteldichtungs-Steg (MD): Schafft eine trockene Beschlagskammer, maximiert den Schallschutz und hält starkem Schlagregen stand.";
    }
  }
];
