import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLAZING_CONFIGS, MATERIAL_CONFIGS, HOTSPOTS } from "./data.js";

// --- Application State ---
const state = {
  modernization: 100, // 0..100
  glazing: 3,         // 1 | 2 | 3
  material: "pvc_white",
  simMode: "standard", // standard | thermal_flow | thermography | acoustic
  xray: false,
  showHotspots: true,
  selectedHotspot: null,
  depthMm: 86,
  chambers: 7,
  seals: 3,
  isWood: false
};

// Geometric Constants for the L-shaped 45°-mitered Corner Cutaway
const Y0 = -1.05;       // Bottom outer edge of Blendrahmen
const Z0 = -0.82;       // Back outer edge of vertical frame leg
const Z_FRONT = 0.98;   // Front open cross-section cut plane (+Z)
const Y_TOP = 1.62;     // Top horizontal cut plane of vertical leg (+Y)

// --- DOM Elements ---
const canvas = document.getElementById("threeCanvas");
const hotspotLayer = document.getElementById("hotspotLayer");
const modernSlider = document.getElementById("modernSlider");
const modPercentEl = document.getElementById("modPercent");

// --- Three.js Scene Setup ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, Math.max(window.innerHeight - 62, 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeef2f6);

// Camera positioned front-right (+X, +Y, +Z) matching reference studio angle:
// Front cross-section cut plane on the lower-left, 45° mitered L-frame rising on the back-right
const camera = new THREE.PerspectiveCamera(35, window.innerWidth / Math.max(window.innerHeight - 62, 1), 0.1, 100);
const DEFAULT_CAM_POS = new THREE.Vector3(2.45, 0.72, 3.15);
const DEFAULT_TARGET = new THREE.Vector3(0.02, 0.18, 0.06);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 1.25;
controls.maxDistance = 8.5;
controls.maxPolarAngle = Math.PI * 0.56;
controls.target.copy(DEFAULT_TARGET);

let camAnim = null;
function animateCameraTo(posArr, targetArr) {
  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...posArr),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...targetArr),
    t: 0
  };
}

// Studio Three-Point Lighting
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
keyLight.position.set(3.8, 6.2, 5.2);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 18;
const d = 3.2;
keyLight.shadow.camera.left = -d;
keyLight.shadow.camera.right = d;
keyLight.shadow.camera.top = d;
keyLight.shadow.camera.bottom = -d;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

const frontFill = new THREE.DirectionalLight(0xf8fafc, 0.75);
frontFill.position.set(-3.2, 2.2, 4.5);
scene.add(frontFill);

const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
rimLight.position.set(-3.5, 3.5, -3.5);
scene.add(rimLight);

// Studio Shadow Floor & Turntable Pedestal
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.ShadowMaterial({ opacity: 0.14 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = Y0 - 0.005;
floor.receiveShadow = true;
scene.add(floor);

const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(2.35, 2.5, 0.04, 64),
  new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.86, metalness: 0.04 })
);
pedestal.position.y = Y0 - 0.026;
pedestal.receiveShadow = true;
scene.add(pedestal);

// --- Procedural Studio Textures ---
function createWoodTexture(baseHex, streakHex) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = streakHex;
  for (let i = 0; i < 75; i++) {
    ctx.globalAlpha = 0.08 + Math.random() * 0.14;
    ctx.lineWidth = 1 + Math.random() * 2.8;
    ctx.beginPath();
    const y = Math.random() * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 14, 170, y + (Math.random() - 0.5) * 14, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 1.6);
  return tex;
}

function createGranuleTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c5ad82";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 460; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const r = 1.4 + Math.random() * 2.3;
    ctx.fillStyle = Math.random() > 0.45 ? "#efe2c6" : "#876f47";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

function createCondensationTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 256, 0, 30);
  grad.addColorStop(0, "rgba(210, 236, 255, 0.86)");
  grad.addColorStop(0.55, "rgba(210, 236, 255, 0.34)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i++) {
    const x = Math.random() * 256;
    const y = 85 + Math.random() * 171;
    const r = 1 + Math.random() * 3.1;
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return new THREE.CanvasTexture(c);
}

function createThermoTexture(glazing) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  // Outside (-X = left = -5°C blue) -> Inside (+X = right = +21°C red)
  grad.addColorStop(0.0, "#1d4ed8");
  grad.addColorStop(0.28, "#06b6d4");
  if (glazing === 1) {
    grad.addColorStop(0.65, "#22c55e");
    grad.addColorStop(1.0, "#eab308");
  } else if (glazing === 2) {
    grad.addColorStop(0.55, "#22c55e");
    grad.addColorStop(0.82, "#f97316");
    grad.addColorStop(1.0, "#ef4444");
  } else {
    grad.addColorStop(0.45, "#22c55e");
    grad.addColorStop(0.70, "#f97316");
    grad.addColorStop(1.0, "#dc2626");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

const woodNatTex = createWoodTexture("#cfa065", "#93622f");
const woodGlzTex = createWoodTexture("#6e4023", "#3d200e");
const granuleTex = createGranuleTexture();
const condensationTex = createCondensationTexture();

const modelRoot = new THREE.Group();
scene.add(modelRoot);

const simGroup = new THREE.Group();
scene.add(simGroup);

// --- Helper: Build THREE.Shape from 2D polygon + holes ---
function makeShape(outerPts, holePtsList = []) {
  const shape = new THREE.Shape();
  outerPts.forEach(([x, u], idx) => {
    if (idx === 0) shape.moveTo(x, u);
    else shape.lineTo(x, u);
  });
  shape.closePath();

  holePtsList.forEach((hPts) => {
    const hole = new THREE.Path();
    hPts.forEach(([x, u], idx) => {
      if (idx === 0) hole.moveTo(x, u);
      else hole.lineTo(x, u);
    });
    hole.closePath();
    shape.holes.push(hole);
  });
  return shape;
}

// Apply Planar Thermography UVs based on X coordinate (-0.5 .. +0.5 -> 0 .. 1)
function applyThermoUVs(geo) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!uv) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const uNorm = Math.max(0, Math.min(1, (x + 0.48) / 0.96));
    uv.setXY(i, uNorm, 0.5);
  }
  uv.needsUpdate = true;
}

/**
 * Extrudes any 2D profile cross-section (x, u) along an exact 45°-mitered L-Corner:
 * - Horizontal bottom leg runs from the 45° miter plane (Z = Z0 + u) forward to Z = zEnd
 * - Vertical back leg runs from the exact same 45° miter plane (Y = Y0 + u) upward to Y = yEnd
 * Both legs meet vertex-for-vertex on the plane (Y - Y0) = (Z - Z0) with positive Jacobian determinant.
 */
// Separate ExtrudeGeometry side faces into Exterior Skin (mat 1) vs Shadowed Hollow Chamber Tunnels (mat 2)
function assignChamberMaterialGroups(geo, shape) {
  if (!shape.holes || shape.holes.length === 0 || geo.groups.length < 2) return;
  const outerPts = shape.getPoints();
  const nOuter =
    outerPts.length > 1 &&
    Math.hypot(outerPts[0].x - outerPts[outerPts.length - 1].x, outerPts[0].y - outerPts[outerPts.length - 1].y) < 1e-6
      ? outerPts.length - 1
      : outerPts.length;

  const sideGroup = geo.groups[1];
  const outerVertCount = nOuter * 6;
  if (outerVertCount > 0 && outerVertCount < sideGroup.count) {
    const capGroup = geo.groups[0];
    geo.clearGroups();
    geo.addGroup(capGroup.start, capGroup.count, 0); // 0: Crisp front cross-section cut face
    geo.addGroup(sideGroup.start, outerVertCount, 1); // 1: Exterior visible frame skin
    geo.addGroup(sideGroup.start + outerVertCount, sideGroup.count - outerVertCount, 2); // 2: Hollow chamber interiors
  }
}

function addMiteredLProfile(group, shape, materials, options = {}) {
  const zEnd = options.zFront ?? Z_FRONT;
  const yEnd = options.yTop ?? Y_TOP;
  const addEdges = options.edges ?? false;
  const edgeOpacity = options.edgeOpacity ?? 0.16;
  const isThermo = options.isThermo ?? false;

  // 1. Horizontal Leg (bottom sill running toward +Z front cut face)
  const hGeo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, steps: 1 });
  if (Array.isArray(materials) && materials.length === 3) {
    assignChamberMaterialGroups(hGeo, shape);
  }
  const hPos = hGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const u = hPos.getY(i);
    const t = hPos.getZ(i); // 0 = miter joint, 1 = front cut face
    const zMiter = Z0 + u;
    hPos.setXYZ(i, vx, Y0 + u, (1 - t) * zMiter + t * zEnd);
  }
  hGeo.computeVertexNormals();
  if (isThermo) applyThermoUVs(hGeo);

  const hMesh = new THREE.Mesh(hGeo, materials);
  hMesh.castShadow = true;
  hMesh.receiveShadow = true;
  group.add(hMesh);

  // 2. Vertical Leg (back-right jamb rising toward +Y top cut face)
  const vGeo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, steps: 1 });
  if (Array.isArray(materials) && materials.length === 3) {
    assignChamberMaterialGroups(vGeo, shape);
  }
  const vPos = vGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i);
    const u = vPos.getY(i);
    const t = vPos.getZ(i); // 0 = top cut face, 1 = 45° miter joint (preserves +det winding!)
    const yMiter = Y0 + u;
    vPos.setXYZ(i, vx, (1 - t) * yEnd + t * yMiter, Z0 + u);
  }
  vGeo.computeVertexNormals();
  if (isThermo) applyThermoUVs(vGeo);

  const vMesh = new THREE.Mesh(vGeo, materials);
  vMesh.castShadow = true;
  vMesh.receiveShadow = true;
  group.add(vMesh);

  // Crisp subtle technical crease lines (highlights the 45° miter & chamber ribs)
  if (addEdges) {
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: edgeOpacity
    });
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(hGeo, 28), lineMat));
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(vGeo, 28), lineMat));
  }
}

// --- Generate 2D CAD Cross-Section Contours & Hollow Chambers ---
function getProfileCrossSections(depthScale, chambers, paneCount, isWood) {
  const paneT = 0.042;
  const gap = paneCount === 3 ? 0.125 : paneCount === 2 ? 0.160 : 0.0;
  const glassW = paneCount * paneT + Math.max(0, paneCount - 1) * gap;
  const gx0 = 0.04 - glassW * 0.5; // Outer glass face (-X side)
  const gx1 = 0.04 + glassW * 0.5; // Inner glass face (+X side)

  const s = depthScale;
  const xOutFrame = -0.47 * s;
  const xInFrame = 0.38 * s;
  const w = 0.026; // PVC rib thickness

  // 1. Blendrahmen (Fixed Outer Frame)
  const blendOuter = isWood
    ? [
        [xOutFrame, 0.00],
        [xInFrame, 0.00],
        [xInFrame, 0.39],
        [-0.08 * s, 0.39],
        [-0.08 * s, 0.48],
        [-0.37 * s, 0.45],
        [-0.38 * s, 0.56],
        [xOutFrame, 0.53]
      ]
    : [
        [xOutFrame, 0.04],
        [xOutFrame + 0.045, 0.04],
        [xOutFrame + 0.045, 0.00],
        [xOutFrame + 0.095, 0.00],
        [xOutFrame + 0.095, 0.04],
        [xInFrame - 0.095, 0.04],
        [xInFrame - 0.095, 0.00],
        [xInFrame - 0.045, 0.00],
        [xInFrame - 0.045, 0.04],
        [xInFrame, 0.04],
        [xInFrame, 0.39],
        [-0.08 * s, 0.39],
        [-0.08 * s, 0.47],
        [-0.14 * s, 0.47],
        [-0.14 * s, 0.55],
        [-0.185 * s, 0.55],
        [-0.185 * s, 0.45],
        [-0.37 * s, 0.44],
        [-0.38 * s, 0.56],
        [xOutFrame, 0.54]
      ];

  const blendHoles = [];
  if (!isWood) {
    const stX0 = -0.13 * s;
    const stX1 = 0.13 * s;
    blendHoles.push([
      [stX0, 0.07],
      [stX1, 0.07],
      [stX1, 0.36],
      [stX0, 0.36]
    ]);

    const ox0 = xOutFrame + w;
    const ox1 = stX0 - w;
    if (chambers >= 7) {
      const omid = (ox0 + ox1) * 0.5;
      blendHoles.push([[ox0, 0.07], [omid - w * 0.5, 0.07], [omid - w * 0.5, 0.24], [ox0, 0.24]]);
      blendHoles.push([[omid + w * 0.5, 0.07], [ox1, 0.07], [ox1, 0.24], [omid + w * 0.5, 0.24]]);
      blendHoles.push([[ox0, 0.27], [omid - w * 0.5, 0.27], [omid - w * 0.5, 0.405], [ox0, 0.405]]);
      blendHoles.push([[omid + w * 0.5, 0.27], [ox1, 0.27], [ox1, 0.41], [omid + w * 0.5, 0.41]]);
    } else {
      blendHoles.push([[ox0, 0.07], [ox1, 0.07], [ox1, 0.24], [ox0, 0.24]]);
      blendHoles.push([[ox0, 0.27], [ox1, 0.27], [ox1, 0.405], [ox0, 0.405]]);
    }

    const ix0 = stX1 + w;
    const ix1 = xInFrame - w;
    if (chambers >= 7) {
      const imid = (ix0 + ix1) * 0.5;
      blendHoles.push([[ix0, 0.07], [imid - w * 0.5, 0.07], [imid - w * 0.5, 0.36], [ix0, 0.36]]);
      blendHoles.push([[imid + w * 0.5, 0.07], [ix1, 0.07], [ix1, 0.205], [imid + w * 0.5, 0.205]]);
      blendHoles.push([[imid + w * 0.5, 0.235], [ix1, 0.235], [ix1, 0.36], [imid + w * 0.5, 0.36]]);
    } else {
      blendHoles.push([[ix0, 0.07], [ix1, 0.07], [ix1, 0.36], [ix0, 0.36]]);
    }
  }

  // 2. Flügelrahmen (Stepped Sash Frame)
  const xOuterLipIn = Math.min(gx0 - 0.02, -0.18 * s);
  const xOutSash = Math.min(-0.36 * s, xOuterLipIn - 0.095);
  const xInnerBeadStart = Math.max(gx1 + 0.02, 0.20 * s);
  const xInSash = Math.max(0.44 * s, xInnerBeadStart + 0.13);

  const sashOuter = [
    [xOutSash, 0.58],
    [-0.21 * s, 0.58],
    [-0.21 * s, 0.50],
    [-0.06 * s, 0.50],
    [-0.06 * s, 0.425],
    [xInSash - 0.065, 0.425],
    [xInSash - 0.065, 0.365],
    [xInSash, 0.365],
    [xInSash, 0.85],
    [xInnerBeadStart, 0.85],
    [xOuterLipIn, 0.85],
    [xOuterLipIn, 1.09],
    [xOuterLipIn - 0.045, 1.09],
    [xOutSash, 1.05]
  ];

  const sashHoles = [];
  if (!isWood) {
    const ssX0 = -0.03 * s;
    const ssX1 = 0.21 * s;
    sashHoles.push([[ssX0, 0.46], [ssX1, 0.46], [ssX1, 0.815], [ssX0, 0.815]]);

    const soX0 = xOutSash + w;
    const soBodyX1 = ssX0 - w;
    if (soBodyX1 - soX0 > 0.045) {
      if (chambers >= 7 && soBodyX1 - soX0 > 0.13) {
        const smid = (soX0 + soBodyX1) * 0.5;
        sashHoles.push([[soX0, 0.615], [smid - w * 0.5, 0.615], [smid - w * 0.5, 0.815], [soX0, 0.815]]);
        sashHoles.push([[smid + w * 0.5, 0.615], [soBodyX1, 0.615], [soBodyX1, 0.815], [smid + w * 0.5, 0.815]]);
      } else {
        sashHoles.push([[soX0, 0.615], [soBodyX1, 0.615], [soBodyX1, 0.815], [soX0, 0.815]]);
      }
    }

    const lipX1 = xOuterLipIn - w;
    if (lipX1 - soX0 > 0.03) {
      sashHoles.push([[soX0, 0.845], [lipX1, 0.845], [lipX1, 1.045], [soX0, 1.02]]);
    }

    const siX0 = ssX1 + w;
    const siX1 = xInSash - w;
    if (siX1 - siX0 > 0.04) {
      if (chambers >= 7) {
        sashHoles.push([[siX0, 0.46], [siX1, 0.46], [siX1, 0.62], [siX0, 0.62]]);
        sashHoles.push([[siX0, 0.65], [siX1, 0.65], [siX1, 0.815], [siX0, 0.815]]);
      } else {
        sashHoles.push([[siX0, 0.46], [siX1, 0.46], [siX1, 0.815], [siX0, 0.815]]);
      }
    }
  }

  // 3. Glasleiste (Clip-on Inner Glazing Bead)
  const beadX0 = xInnerBeadStart;
  const beadX1 = xInSash;
  const beadOuter = [
    [beadX0, 0.858],
    [beadX1, 0.858],
    [beadX1, 1.05],
    [beadX0 + 0.035, 1.09],
    [beadX0, 1.09]
  ];
  const beadHoles = [];
  if (!isWood && beadX1 - beadX0 > 0.08) {
    beadHoles.push([[beadX0 + w, 0.888], [beadX1 - w, 0.888], [beadX1 - w, 1.03], [beadX0 + w, 1.05]]);
  }

  return {
    paneT,
    gap,
    gx0,
    gx1,
    xOutFrame,
    xInFrame,
    xOutSash,
    xInSash,
    xOuterLipIn,
    xInnerBeadStart,
    blendShape: makeShape(blendOuter, blendHoles),
    sashShape: makeShape(sashOuter, sashHoles),
    beadShape: makeShape(beadOuter, beadHoles)
  };
}

// --- Rebuild Complete 3D Window Profile Cutaway ---
function rebuildModel() {
  while (modelRoot.children.length > 0) {
    modelRoot.remove(modelRoot.children[0]);
  }

  const matCfg = MATERIAL_CONFIGS[state.material];
  const isThermo = state.simMode === "thermography";
  const thermoTex = isThermo ? createThermoTexture(state.glazing) : null;
  const woodTex = state.material === "wood_natural" ? woodNatTex : woodGlzTex;

  const depthScale = matCfg.isWood ? Math.max(0.76, state.depthMm / 82) : state.depthMm / 86;
  const prof = getProfileCrossSections(depthScale, state.chambers, state.glazing, matCfg.isWood);

  // Material [0] = Cross-Section Cut Cap Face, Material [1] = Extruded Outer Skin & Chamber Walls
  const cutFaceMat = new THREE.MeshStandardMaterial({
    color: isThermo ? 0xffffff : matCfg.cutColor,
    map: isThermo ? thermoTex : (matCfg.isWood ? woodNatTex : null),
    roughness: 0.36,
    metalness: 0.02,
    transparent: state.xray,
    opacity: state.xray ? 0.28 : 1.0
  });

  const outerSkinMat = new THREE.MeshStandardMaterial({
    color: isThermo ? 0xffffff : matCfg.outerColor,
    map: isThermo ? thermoTex : (matCfg.isWood ? woodTex : null),
    roughness: matCfg.roughness,
    metalness: 0.04,
    transparent: state.xray,
    opacity: state.xray ? 0.22 : 1.0
  });

  const innerChamberMat = new THREE.MeshStandardMaterial({
    color: isThermo ? 0xffffff : (matCfg.isWood ? matCfg.cavityColor : 0x334155),
    map: isThermo ? thermoTex : null,
    roughness: 0.82,
    metalness: 0.02,
    transparent: state.xray,
    opacity: state.xray ? 0.16 : 1.0
  });

  const frameMats = [cutFaceMat, outerSkinMat, innerChamberMat];
  const profileOpts = {
    edges: !state.xray,
    edgeOpacity: state.material === "pvc_anthracite" ? 0.28 : 0.13,
    isThermo
  };

  // 1. Extrude Mitered L-Corner Frame Parts (Blendrahmen, Flügelrahmen, Glasleiste)
  addMiteredLProfile(modelRoot, prof.blendShape, frameMats, profileOpts);
  addMiteredLProfile(modelRoot, prof.sashShape, frameMats, profileOpts);
  addMiteredLProfile(modelRoot, prof.beadShape, frameMats, profileOpts);

  // Optional Black Co-Extruded Outer Weather Accent Strip on Blendrahmen left edge (matches studio photo)
  const blackAccentMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    transparent: state.xray,
    opacity: state.xray ? 0.25 : 1.0
  });
  const accentStrip = makeShape([
    [prof.xOutFrame - 0.012, 0.04],
    [prof.xOutFrame, 0.04],
    [prof.xOutFrame, 0.535],
    [prof.xOutFrame - 0.012, 0.525]
  ]);
  addMiteredLProfile(modelRoot, accentStrip, blackAccentMat);

  // 2. Hollow Blue Galvanized Steel Reinforcements inside PVC Chambers
  if (!matCfg.isWood) {
    const s = depthScale;
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.26,
      metalness: 0.82
    });

    // Lower Blendrahmen Square Hollow Steel Tube
    const stX0 = -0.118 * s;
    const stX1 = 0.118 * s;
    const tSt = 0.020;
    const blendSteelShape = makeShape(
      [[stX0, 0.082], [stX1, 0.082], [stX1, 0.348], [stX0, 0.348]],
      [[[stX0 + tSt, 0.082 + tSt], [stX1 - tSt, 0.082 + tSt], [stX1 - tSt, 0.348 - tSt], [stX0 + tSt, 0.348 - tSt]]]
    );
    addMiteredLProfile(modelRoot, blendSteelShape, steelMat, {
      zFront: Z_FRONT - 0.003,
      yTop: Y_TOP - 0.003,
      edges: true,
      edgeOpacity: 0.25
    });

    // Upper Flügelrahmen Contoured C/U-Channel Steel Profile (matches blue contoured steel in photo)
    const uX0 = -0.016 * s;
    const uX1 = 0.196 * s;
    const sashSteelOuter = [
      [uX0, 0.475],
      [uX0 + 0.055 * s, 0.475],
      [uX0 + 0.055 * s, 0.495],
      [uX0 + tSt, 0.495],
      [uX0 + tSt, 0.782],
      [uX1 - tSt, 0.782],
      [uX1 - tSt, 0.495],
      [uX1 - 0.055 * s, 0.495],
      [uX1 - 0.055 * s, 0.475],
      [uX1, 0.475],
      [uX1, 0.802],
      [uX0, 0.802]
    ];
    addMiteredLProfile(modelRoot, makeShape(sashSteelOuter), steelMat, {
      zFront: Z_FRONT - 0.003,
      yTop: Y_TOP - 0.003,
      edges: true,
      edgeOpacity: 0.25
    });
  }

  // 3. EPDM Rubber Sealing Gaskets (1, 2, or 3 Sealing Levels + Glazing Gaskets)
  const epdmMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78 });

  // Always present: Outer & Inner Glazing Gaskets pressing against glass panes
  const outerGlassSeal = makeShape([
    [prof.xOuterLipIn, 0.99],
    [prof.gx0, 0.99],
    [prof.gx0, 1.088],
    [prof.xOuterLipIn, 1.095]
  ]);
  const innerGlassSeal = makeShape([
    [prof.gx1, 0.99],
    [prof.xInnerBeadStart, 0.99],
    [prof.xInnerBeadStart, 1.095],
    [prof.gx1, 1.088]
  ]);
  addMiteredLProfile(modelRoot, outerGlassSeal, epdmMat);
  addMiteredLProfile(modelRoot, innerGlassSeal, epdmMat);

  // Level 1: Outer Rebate Seal (Anschlagdichtung außen)
  const seal1 = makeShape([
    [-0.385 * depthScale, 0.545],
    [-0.345 * depthScale, 0.545],
    [-0.345 * depthScale, 0.585],
    [-0.385 * depthScale, 0.585]
  ]);
  addMiteredLProfile(modelRoot, seal1, epdmMat);

  // Level 2: Inner Sash Overlap Seal (Anschlagdichtung innen)
  if (state.seals >= 2) {
    const seal2 = makeShape([
      [prof.xInSash - 0.085, 0.385],
      [prof.xInSash - 0.045, 0.385],
      [prof.xInSash - 0.045, 0.428],
      [prof.xInSash - 0.085, 0.428]
    ]);
    addMiteredLProfile(modelRoot, seal2, epdmMat);
  }

  // Level 3: Center Gasket on Blendrahmen Web (Mitteldichtung MD)
  if (state.seals >= 3 && !matCfg.isWood) {
    const seal3 = makeShape([
      [-0.192 * depthScale, 0.545],
      [-0.135 * depthScale, 0.545],
      [-0.145 * depthScale, 0.598],
      [-0.185 * depthScale, 0.598]
    ]);
    addMiteredLProfile(modelRoot, seal3, epdmMat);
  }

  // 4. Colored Glazing Setting Blocks (Blue Base Pad + Orange Support Block in Glazing Rebate)
  const padX0 = prof.xOuterLipIn + 0.008;
  const padX1 = prof.xInnerBeadStart - 0.008;

  const bluePadMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38 });
  const orangePadMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });

  const bluePadShape = makeShape([
    [padX0, 0.852],
    [padX1, 0.852],
    [padX1, 0.892],
    [padX0, 0.892]
  ]);
  const orangePadShape = makeShape([
    [padX0 + 0.008, 0.892],
    [padX1 - 0.008, 0.892],
    [padX1 - 0.008, 0.935],
    [padX0 + 0.008, 0.935]
  ]);
  addMiteredLProfile(modelRoot, bluePadShape, bluePadMat, { zFront: Z_FRONT - 0.002, yTop: Y_TOP - 0.002 });
  addMiteredLProfile(modelRoot, orangePadShape, orangePadMat, { zFront: Z_FRONT - 0.002, yTop: Y_TOP - 0.002 });

  // 5. Stepped Diagonally Cut Float Glass Panes (1, 2, or 3 Panes) + Warm-Edge Spacers + Desiccant
  const glassFaceMat = new THREE.MeshPhysicalMaterial({
    color: 0xe4f5ef,
    transmission: 0.88,
    transparent: true,
    opacity: 0.96,
    roughness: 0.04,
    ior: 1.52,
    reflectivity: 0.88,
    thickness: 0.10
  });

  const glassEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x1b5e49,
    roughness: 0.14,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92
  });

  const spacerBodyMat = new THREE.MeshStandardMaterial({
    color: 0x262f3d,
    roughness: 0.36,
    metalness: 0.62
  });

  const granuleMat = new THREE.MeshStandardMaterial({
    map: granuleTex,
    roughness: 0.86
  });

  const uGlassBed = 0.936; // Sits directly on top of the orange glazing block!
  const yGlassBottom = Y0 + uGlassBed;
  const zGlassBack = Z0 + uGlassBed;

  for (let p = 0; p < state.glazing; p++) {
    const px = prof.gx0 + prof.paneT * 0.5 + p * (prof.paneT + prof.gap);
    const step = p * 0.075; // Stepped height offset per pane (outer -> middle -> inner)

    // 2D Glass Polygon defined directly in world (Z, Y) coordinates!
    const zFrontPane = Z_FRONT - 0.004;
    const yFrontShoulder = 0.42 + step * 0.65;
    const yBackPeak = Y_TOP + 0.12 + step * 0.55;
    const zTopShoulder = zGlassBack + 0.26 - p * 0.03;

    const glassShapeZY = new THREE.Shape();
    glassShapeZY.moveTo(zGlassBack, yGlassBottom);
    glassShapeZY.lineTo(zFrontPane, yGlassBottom);
    glassShapeZY.lineTo(zFrontPane, yFrontShoulder);
    glassShapeZY.lineTo(zTopShoulder, yBackPeak);
    glassShapeZY.lineTo(zGlassBack, yBackPeak);
    glassShapeZY.closePath();

    const gGeo = new THREE.ExtrudeGeometry(glassShapeZY, {
      depth: prof.paneT,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1
    });

    // Direct positive-determinant coordinate mapping: (vx=Z, vy=Y, vz=depth) -> (X = px + T/2 - vz, Y = vy, Z = vx)
    const gPos = gGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const zCoord = gPos.getX(i);
      const yCoord = gPos.getY(i);
      const dCoord = gPos.getZ(i);
      gPos.setXYZ(i, px + prof.paneT * 0.5 - dCoord, yCoord, zCoord);
    }
    gGeo.computeVertexNormals();

    const paneMesh = new THREE.Mesh(gGeo, [glassFaceMat, glassEdgeMat]);
    paneMesh.castShadow = true;
    modelRoot.add(paneMesh);

    // Warm-Edge Spacer & Desiccant Granules in Chamber between Panes
    if (p < state.glazing - 1) {
      const spX0 = px + prof.paneT * 0.5 + 0.002;
      const spX1 = spX0 + prof.gap - 0.004;

      // Hollow Warm-Edge Spacer Frame (L-mitered in both horizontal & vertical glazing channels!)
      const spWall = 0.014;
      const spacerShape = makeShape(
        [[spX0, 0.938], [spX1, 0.938], [spX1, 1.078], [spX0, 1.078]],
        [[[spX0 + spWall, 0.938 + spWall], [spX1 - spWall, 0.938 + spWall], [spX1 - spWall, 1.078 - spWall], [spX0 + spWall, 1.078 - spWall]]]
      );
      addMiteredLProfile(modelRoot, spacerShape, spacerBodyMat, {
        zFront: Z_FRONT - 0.004,
        yTop: Y_TOP - 0.004
      });

      // Desiccant Molecular-Sieve Granules filling the spacer core
      const granShape = makeShape([
        [spX0 + spWall, 0.938 + spWall],
        [spX1 - spWall, 0.938 + spWall],
        [spX1 - spWall, 1.078 - spWall],
        [spX0 + spWall, 1.078 - spWall]
      ]);
      addMiteredLProfile(modelRoot, granShape, [granuleMat, spacerBodyMat], {
        zFront: Z_FRONT - 0.003,
        yTop: Y_TOP - 0.003
      });
    }

    // Condensation Water Fog on Inner Face (+X) when 1-fach Glazing + Thermal Flow active
    if (p === state.glazing - 1 && state.glazing === 1 && state.simMode === "thermal_flow") {
      const condW = zFrontPane - zGlassBack - 0.04;
      const condGeo = new THREE.PlaneGeometry(condW, 0.85);
      const condMat = new THREE.MeshBasicMaterial({
        map: condensationTex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const condPlane = new THREE.Mesh(condGeo, condMat);
      condPlane.rotation.y = Math.PI / 2;
      condPlane.position.set(px + prof.paneT * 0.55, 0.35, (zFrontPane + zGlassBack) * 0.5);
      modelRoot.add(condPlane);
    }
  }

  rebuildSimulationOverlay();
}

// --- Animated Bauphysik Overlays (Thermal Flow & Sound Waves) ---
let animatedItems = [];

function makeArrowMesh(colorHex, scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.3
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024 * scale, 0.024 * scale, 0.40 * scale, 16), mat);
  shaft.rotation.z = -Math.PI / 2;
  g.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.066 * scale, 0.15 * scale, 16), mat);
  head.rotation.z = -Math.PI / 2;
  head.position.x = 0.25 * scale;
  g.add(head);
  return g;
}

function rebuildSimulationOverlay() {
  while (simGroup.children.length > 0) {
    simGroup.remove(simGroup.children[0]);
  }
  animatedItems = [];

  if (state.simMode === "thermal_flow") {
    const lossScale = state.glazing === 1 ? 1.15 : state.glazing === 2 ? 0.62 : 0.34;
    const reflectScale = state.glazing === 1 ? 0.0 : state.glazing === 2 ? 0.78 : 1.08;

    // Escaping Heat Arrows (Room +X -> Outside -X)
    for (let i = 0; i < 2; i++) {
      const escapeArrow = makeArrowMesh(0xef4444, lossScale);
      escapeArrow.rotation.y = Math.PI; // Points toward -X (Outside)
      escapeArrow.position.set(-0.62, 0.42 + i * 0.38, 0.42);
      simGroup.add(escapeArrow);
      animatedItems.push({ mesh: escapeArrow, type: "escape", baseX: -0.45, phase: i * 1.5 });
    }

    // Reflected Heat Arrows back into Room (+X) thanks to Low-E coating
    if (reflectScale > 0) {
      for (let i = 0; i < 2; i++) {
        const reflArrow = makeArrowMesh(0x16a34a, reflectScale);
        reflArrow.position.set(0.55, 0.40 + i * 0.38, 0.46);
        simGroup.add(reflArrow);
        animatedItems.push({ mesh: reflArrow, type: "reflect", baseX: 0.48, phase: i * 1.4 });
      }
    }
  } else if (state.simMode === "acoustic") {
    const residualFactor = state.glazing === 1 ? 0.78 : state.glazing === 2 ? 0.38 : 0.15;
    for (let i = 0; i < 4; i++) {
      const ringGeo = new THREE.TorusGeometry(0.22 + i * 0.075, 0.015, 12, 36);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.75 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(-0.98 + i * 0.20, 0.62, 0.42);
      simGroup.add(ring);
      animatedItems.push({ mesh: ring, type: "wave_in", index: i });
    }
    for (let i = 0; i < 2; i++) {
      const ringGeo = new THREE.TorusGeometry((0.20 + i * 0.07) * residualFactor + 0.055, 0.013, 12, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color: state.glazing === 3 ? 0x16a34a : 0xf59e0b,
        transparent: true,
        opacity: 0.68
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(0.42 + i * 0.24, 0.62, 0.42);
      simGroup.add(ring);
      animatedItems.push({ mesh: ring, type: "wave_out", index: i });
    }
  }
}

// --- Physics & UI Metrics ---
function calculateMetrics() {
  const gCfg = GLAZING_CONFIGS[state.glazing];
  const mCfg = MATERIAL_CONFIGS[state.material];

  state.isWood = mCfg.isWood;
  if (state.isWood) {
    state.depthMm = state.glazing === 1 ? 56 : state.glazing === 2 ? 68 : 78;
    state.chambers = 1;
    state.seals = state.glazing === 1 ? 1 : 2;
  } else {
    state.depthMm = state.glazing === 3 ? 86 : 70;
    state.chambers = state.glazing === 3 ? 7 : 5;
    state.seals = state.glazing === 3 ? 3 : 2;
  }

  const uf = mCfg.isWood ? mCfg.ufBase - (state.depthMm - 56) * 0.012 : (state.chambers === 7 ? 0.95 : 1.25);
  const psi = state.glazing === 1 ? 0.0 : state.glazing === 2 ? 0.06 : 0.03;
  const uw = +(0.7 * gCfg.ug + 0.3 * uf + psi * 2.4).toFixed(2);

  const deltaT = 26;
  const tSurface = +(21 - 0.13 * gCfg.ug * deltaT * 0.78).toFixed(1);
  const rwDb = state.glazing === 1 ? 28 : state.glazing === 2 ? (state.seals >= 2 ? 36 : 33) : (state.seals === 3 ? 44 : 41);

  return { uw, tSurface, rwDb, gCfg, mCfg };
}

function updateUI() {
  const { uw, tSurface, rwDb, gCfg, mCfg } = calculateMetrics();

  const eraBadge = document.getElementById("eraBadge");
  const profileTitle = document.getElementById("profileTitle");

  if (state.glazing === 1 && state.isWood) {
    eraBadge.textContent = "Altbau-Bestand • ca. 1960–1975";
  } else if (state.glazing === 2 && state.isWood) {
    eraBadge.textContent = "Isolierglas-Generation • ca. 1985–1998";
  } else if (state.glazing === 2 && !state.isWood) {
    eraBadge.textContent = "Wärmeschutz-Standard • ca. 2005–2015";
  } else if (state.glazing === 3 && !state.isWood) {
    eraBadge.textContent = "Passivhaus-Niveau • Heute (GEG / BEG)";
  } else {
    eraBadge.textContent = "Individuelle Konfiguration";
  }

  const profDesc = state.isWood
    ? `${mCfg.name} (${state.depthMm} mm)`
    : `${state.chambers}-Kammer ${mCfg.name} (${state.depthMm} mm)`;
  profileTitle.textContent = `${profDesc} • ${state.glazing}-fach Verglasung`;

  const tierClass = state.glazing === 3 ? "good" : state.glazing === 2 ? "warn" : "bad";
  const kpiUw = document.getElementById("kpiUw");
  kpiUw.textContent = `${uw.toFixed(2).replace(".", ",")} W/(m²K)`;
  kpiUw.className = `kpi-val ${tierClass}`;

  const barUw = document.getElementById("barUw");
  barUw.className = `bar-fill ${tierClass}`;
  barUw.style.width = `${Math.max(12, Math.min(96, (1 - (uw - 0.65) / 4.6) * 100))}%`;

  const kpiTemp = document.getElementById("kpiTemp");
  kpiTemp.textContent = `+${tSurface.toFixed(1).replace(".", ",")} °C`;
  kpiTemp.className = `kpi-val ${tierClass}`;

  const barTemp = document.getElementById("barTemp");
  barTemp.className = `bar-fill ${tierClass}`;
  barTemp.style.width = `${Math.max(14, Math.min(95, ((tSurface - 4) / 17) * 100))}%`;

  const kpiDb = document.getElementById("kpiDb");
  kpiDb.textContent = `${rwDb} dB`;
  kpiDb.className = `kpi-val ${tierClass}`;
  const barDb = document.getElementById("barDb");
  barDb.className = `bar-fill ${tierClass}`;
  barDb.style.width = `${Math.max(20, Math.min(94, ((rwDb - 24) / 23) * 100))}%`;

  document.getElementById("kpiDepth").textContent = state.isWood
    ? `${state.depthMm} mm Vollholz`
    : `${state.depthMm} mm / ${state.chambers} Kammern`;
  document.getElementById("kpiSeal").textContent =
    `${state.seals} Dichtungsebene${state.seals > 1 ? "n" : ""} • ${gCfg.spacerLabel}`;

  document.getElementById("condensationAlert").classList.toggle("hidden", state.glazing !== 1);

  document.getElementById("prosList").innerHTML = gCfg.pros.map((p) => `<li>${p}</li>`).join("");
  document.getElementById("consList").innerHTML = gCfg.cons.map((c) => `<li>${c}</li>`).join("");

  document.querySelectorAll("#glazingSelector .seg-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.glazing) === state.glazing);
  });
  document.querySelectorAll("#materialSelector .mat-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.mat === state.material);
  });
  document.querySelectorAll("#simSelector .sim-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.sim === state.simMode);
  });

  document.getElementById("btnToggleXray").classList.toggle("active", state.xray);
  document.getElementById("btnToggleHotspots").classList.toggle("active", state.showHotspots);

  if (state.selectedHotspot) {
    const hs = HOTSPOTS.find((h) => h.id === state.selectedHotspot);
    if (hs) document.getElementById("hcText").textContent = hs.getText(state);
  }
}

function applyModernizationValue(val) {
  const v = Number(val);
  state.modernization = v;
  modernSlider.value = v;
  modPercentEl.textContent = `${v} %`;

  if (v < 22) {
    state.material = "wood_natural";
    state.glazing = 1;
  } else if (v < 52) {
    state.material = "wood_glazed";
    state.glazing = 2;
  } else if (v < 82) {
    state.material = "pvc_white";
    state.glazing = 2;
  } else {
    state.material = "pvc_white";
    state.glazing = 3;
  }

  document.querySelectorAll(".stop-btn").forEach((btn) => {
    const stop = Number(btn.dataset.stop);
    const isCurrent =
      (stop === 0 && v < 22) ||
      (stop === 35 && v >= 22 && v < 52) ||
      (stop === 68 && v >= 52 && v < 82) ||
      (stop === 100 && v >= 82);
    btn.classList.toggle("active", isCurrent);
  });

  updateUI();
  rebuildModel();
}

function syncSliderFromManualChoice() {
  let approx = 100;
  if (state.glazing === 1) approx = 10;
  else if (state.glazing === 2 && MATERIAL_CONFIGS[state.material].isWood) approx = 38;
  else if (state.glazing === 2) approx = 68;
  else if (state.glazing === 3 && MATERIAL_CONFIGS[state.material].isWood) approx = 85;
  else approx = 100;

  state.modernization = approx;
  modernSlider.value = approx;
  modPercentEl.textContent = `${approx} %`;
  document.querySelectorAll(".stop-btn").forEach((b) => b.classList.remove("active"));
}

// --- 3D Hotspots ---
const hotspotEls = new Map();

function buildHotspotsDOM() {
  hotspotLayer.innerHTML = "";
  HOTSPOTS.forEach((hs) => {
    const btn = document.createElement("button");
    btn.className = "hotspot-pin";
    btn.textContent = hs.number;
    btn.dataset.label = hs.label;
    btn.title = `${hs.label} (1. Klick: Info, 2. Klick: Zoom & Röntgen)`;

    btn.addEventListener("click", () => {
      if (state.selectedHotspot === hs.id) {
        zoomToHotspot(hs);
      } else {
        openHotspotCard(hs);
      }
    });

    hotspotLayer.appendChild(btn);
    hotspotEls.set(hs.id, btn);
  });
}

function openHotspotCard(hs) {
  state.selectedHotspot = hs.id;
  hotspotEls.forEach((el, id) => el.classList.toggle("selected", id === hs.id));

  document.getElementById("hcTag").textContent = hs.tag;
  document.getElementById("hcTitle").textContent = hs.title;
  document.getElementById("hcText").textContent = hs.getText(state);
  document.getElementById("hotspotCard").classList.remove("hidden");
}

function zoomToHotspot(hs) {
  animateCameraTo(hs.camPos, hs.camTarget);
  if (hs.xrayOnZoom && !state.xray) {
    state.xray = true;
    updateUI();
    rebuildModel();
  }
}

function updateHotspotPositions() {
  hotspotLayer.style.display = state.showHotspots ? "block" : "none";
  if (!state.showHotspots) return;

  const rect = canvas.getBoundingClientRect();
  HOTSPOTS.forEach((hs) => {
    const el = hotspotEls.get(hs.id);
    if (!el) return;
    const v = new THREE.Vector3(...hs.position);
    v.project(camera);
    if (v.z > 1) {
      el.style.display = "none";
      return;
    }
    const x = (v.x * 0.5 + 0.5) * rect.width;
    const y = (-v.y * 0.5 + 0.5) * rect.height;
    el.style.display = "grid";
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  });
}

// --- Event Listeners ---
modernSlider.addEventListener("input", (e) => applyModernizationValue(e.target.value));

document.querySelectorAll(".stop-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyModernizationValue(btn.dataset.stop));
});

document.querySelectorAll("#glazingSelector .seg-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.glazing = Number(btn.dataset.glazing);
    syncSliderFromManualChoice();
    updateUI();
    rebuildModel();
  });
});

document.querySelectorAll("#materialSelector .mat-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.material = btn.dataset.mat;
    syncSliderFromManualChoice();
    updateUI();
    rebuildModel();
  });
});

document.querySelectorAll("#simSelector .sim-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.simMode = btn.dataset.sim;
    updateUI();
    rebuildModel();
  });
});

document.getElementById("btnToggleHotspots").addEventListener("click", () => {
  state.showHotspots = !state.showHotspots;
  updateUI();
});

document.getElementById("btnToggleXray").addEventListener("click", () => {
  state.xray = !state.xray;
  updateUI();
  rebuildModel();
});

document.getElementById("btnResetCamera").addEventListener("click", () => {
  state.xray = false;
  state.selectedHotspot = null;
  document.getElementById("hotspotCard").classList.add("hidden");
  hotspotEls.forEach((el) => el.classList.remove("selected"));
  animateCameraTo(DEFAULT_CAM_POS.toArray(), DEFAULT_TARGET.toArray());
  updateUI();
  rebuildModel();
});

document.getElementById("hcClose").addEventListener("click", () => {
  state.selectedHotspot = null;
  document.getElementById("hotspotCard").classList.add("hidden");
  hotspotEls.forEach((el) => el.classList.remove("selected"));
});

document.getElementById("hcZoomBtn").addEventListener("click", () => {
  const hs = HOTSPOTS.find((h) => h.id === state.selectedHotspot);
  if (hs) zoomToHotspot(hs);
});

const matrixModal = document.getElementById("matrixModal");
document.getElementById("btnOpenMatrix").addEventListener("click", () => {
  matrixModal.classList.remove("hidden");
});
document.getElementById("btnCloseMatrix").addEventListener("click", () => {
  matrixModal.classList.add("hidden");
});
matrixModal.addEventListener("click", (e) => {
  if (e.target === matrixModal) matrixModal.classList.add("hidden");
});
document.querySelectorAll("[data-apply-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    applyModernizationValue(btn.dataset.applyPreset);
    matrixModal.classList.add("hidden");
  });
});

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = Math.max(window.innerHeight - 62, 1);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

// --- Render Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.4);
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (camAnim.t >= 1) camAnim = null;
  }

  animatedItems.forEach((item) => {
    if (item.type === "escape") {
      item.mesh.position.x = item.baseX - ((elapsed * 0.45 + item.phase) % 0.60);
    } else if (item.type === "reflect") {
      item.mesh.position.x = item.baseX + Math.sin(elapsed * 3.0 + item.phase) * 0.13;
    } else if (item.type === "wave_in") {
      const s = 1 + Math.sin(elapsed * 4.0 - item.index * 0.8) * 0.12;
      item.mesh.scale.set(s, s, s);
    } else if (item.type === "wave_out") {
      const s = 1 + Math.sin(elapsed * 4.0 - item.index * 0.8) * 0.08;
      item.mesh.scale.set(s, s, s);
    }
  });

  controls.update();
  updateHotspotPositions();
  renderer.render(scene, camera);
}

buildHotspotsDOM();
updateUI();
rebuildModel();
animate();
