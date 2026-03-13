import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// ─── Types ────────────────────────────────────────────────────────────────────
interface RoomConfig {
  wallColor: string;
  floorColor: string;
  accentColor: string;
}

const PRESETS: Record<string, RoomConfig> = {
  Nordic: {
    wallColor: "#f0ece4",
    floorColor: "#c8a87a",
    accentColor: "#4a7c8e",
  },
  Moody: {
    wallColor: "#2b2d42",
    floorColor: "#5c3d2e",
    accentColor: "#ef8c4b",
  },
  "Sage Loft": {
    wallColor: "#d4ddd1",
    floorColor: "#8b6f5e",
    accentColor: "#e8c99a",
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function hex(h: string) {
  return new THREE.Color(h);
}

function buildRoom(scene: THREE.Scene, cfg: RoomConfig) {
  // Remove all existing meshes
  scene.children.filter((c) => c.userData.room).forEach((c) => scene.remove(c));

  const add = (mesh: THREE.Mesh) => {
    mesh.userData.room = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  const mat = (color: string, rough = 0.85, metal = 0) =>
    new THREE.MeshStandardMaterial({
      color: hex(color),
      roughness: rough,
      metalness: metal,
    });

  // ── Floor ──
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    mat(cfg.floorColor, 0.9),
  );
  floor.rotation.x = -Math.PI / 2;
  add(floor);

  // Floor planks (lines)
  for (let i = -6; i <= 6; i += 0.9) {
    const plank = new THREE.Mesh(
      new THREE.PlaneGeometry(0.02, 12),
      new THREE.MeshStandardMaterial({
        color: hex(cfg.floorColor).multiplyScalar(0.85),
      }),
    );
    plank.rotation.x = -Math.PI / 2;
    plank.position.set(i, 0.001, 0);
    plank.userData.room = true;
    scene.add(plank);
  }

  // ── Walls ──
  const wallMat = mat(cfg.wallColor, 1);
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), wallMat);
  backWall.position.set(0, 4, -6);
  add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-7, 4, 0);
  add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(7, 4, 0);
  add(rightWall);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 12),
    mat(cfg.wallColor, 1),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 8, 0);
  add(ceiling);

  // ── Skirting boards ──
  const skirt = mat(cfg.wallColor, 1);
  [
    { w: 14, rot: 0, px: 0, pz: -6 },
    { w: 12, rot: Math.PI / 2, px: -7, pz: 0 },
    { w: 12, rot: -Math.PI / 2, px: 7, pz: 0 },
  ].forEach(({ w, rot, px, pz }) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, 0.08), skirt);
    s.rotation.y = rot;
    s.position.set(px, 0.1, pz + (rot === 0 ? 0.04 : 0));
    s.userData.room = true;
    scene.add(s);
  });

  // ── Window on back wall ──
  const winFrame = mat("#d8cfc3", 0.7);
  const frameGeom = new THREE.BoxGeometry(3.4, 2.6, 0.12);
  const wf = new THREE.Mesh(frameGeom, winFrame);
  wf.position.set(0, 4.5, -5.94);
  add(wf);

  const glassMat = new THREE.MeshStandardMaterial({
    color: hex(cfg.accentColor).multiplyScalar(0.4),
    transparent: true,
    opacity: 0.35,
    roughness: 0,
    metalness: 0.1,
  });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.2), glassMat);
  glass.position.set(0, 4.5, -5.87);
  glass.userData.room = true;
  scene.add(glass);

  // Window cross bars
  [0].forEach(() => {
    const hbar = new THREE.Mesh(new THREE.BoxGeometry(3, 0.06, 0.06), winFrame);
    hbar.position.set(0, 4.5, -5.87);
    hbar.userData.room = true;
    scene.add(hbar);
    const vbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 2.2, 0.06),
      winFrame,
    );
    vbar.position.set(0, 4.5, -5.87);
    vbar.userData.room = true;
    scene.add(vbar);
  });

  // ── Large Sofa ──
  const sofaMat = mat(cfg.accentColor, 0.95);
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(5, 0.5, 2), sofaMat);
  sofaBase.position.set(-0.5, 0.25, 1.5);
  add(sofaBase);

  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(5, 1.0, 0.5), sofaMat);
  sofaBack.position.set(-0.5, 1.0, 2.45);
  add(sofaBack);

  const sofaArmL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 2), sofaMat);
  sofaArmL.position.set(-3.0, 0.7, 1.5);
  add(sofaArmL);

  const sofaArmR = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 2), sofaMat);
  sofaArmR.position.set(2.0, 0.7, 1.5);
  add(sofaArmR);

  // Cushions
  const cushMat = mat(cfg.wallColor, 0.9);
  [-1.5, 0, 1.5].forEach((x) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.9), cushMat);
    c.position.set(x - 0.5, 0.65, 1.6);
    add(c);
  });

  // Sofa legs
  mat("#3a2e28", 0.6);
  [
    [-2.8, -0.35, 0.65],
    [-2.8, -0.35, 2.35],
    [1.8, -0.35, 0.65],
    [1.8, -0.35, 2.35],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.25),
      mat("#3a2e28", 0.6),
    );
    leg.position.set(x, 0.125, z);
    add(leg);
  });

  // ── Coffee Table ──
  const tableMat = mat("#6b4c36", 0.5, 0.05);
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.08, 1.2),
    tableMat,
  );
  tableTop.position.set(-0.5, 0.72, 0.2);
  add(tableTop);

  [
    [-1.1, 0, -0.4],
    [0.1, 0, -0.4],
    [-1.1, 0, 0.8],
    [0.1, 0, 0.8],
  ].forEach(([x, , z]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.7),
      mat("#4a3323", 0.5),
    );
    leg.position.set(x, 0.35, z);
    add(leg);
  });

  // Tray on table
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.04, 0.55),
    mat("#d4b896", 0.7),
  );
  tray.position.set(-0.5, 0.78, 0.2);
  add(tray);

  // Book on table
  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.05, 0.25),
    mat("#8b3a3a", 0.8),
  );
  book.position.set(-0.2, 0.815, 0.2);
  book.rotation.y = 0.3;
  add(book);

  // ── TV Console ──
  const consoleMat = mat("#2a2a2a", 0.3, 0.2);
  const console_ = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.45, 0.6),
    consoleMat,
  );
  console_.position.set(0, 0.225, -5.3);
  add(console_);

  // TV Screen
  const tvFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.5, 2.8, 0.08),
    mat("#1a1a1a", 0.2, 0.8),
  );
  tvFrame.position.set(0, 1.95, -5.6);
  add(tvFrame);

  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.5),
    new THREE.MeshStandardMaterial({
      color: hex("#0a1628"),
      roughness: 0,
      metalness: 0.5,
      emissive: hex("#0a1628"),
      emissiveIntensity: 0.3,
    }),
  );
  tvScreen.position.set(0, 1.95, -5.55);
  tvScreen.userData.room = true;
  scene.add(tvScreen);

  // Console doors
  [-1.8, 0, 1.8].forEach((x) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.38, 0.04),
      mat("#333333", 0.3, 0.3),
    );
    door.position.set(x, 0.225, -5.02);
    add(door);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8),
      mat("#888", 0.2, 0.8),
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.set(x, 0.225, -5.0);
    add(handle);
  });

  // ── Side Tables ──
  const sideTableMat = mat("#7a5c48", 0.6);
  [-3.4, 1.8].forEach((x) => {
    const st = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16),
      sideTableMat,
    );
    st.position.set(x, 0.78, 2.0);
    add(st);
    const stLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 0.72, 8),
      sideTableMat,
    );
    stLeg.position.set(x, 0.38, 2.0);
    add(stLeg);

    // Lamp on side table
    const lampBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.12, 12),
      mat("#c8b99a", 0.7),
    );
    lampBase.position.set(x, 0.87, 2.0);
    add(lampBase);

    const lampPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8),
      mat("#b8a888", 0.5),
    );
    lampPole.position.set(x, 1.38, 2.0);
    add(lampPole);

    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.5, 16, 1, true),
      mat(cfg.wallColor, 0.95),
    );
    lampShade.position.set(x, 1.9, 2.0);
    add(lampShade);
  });

  // ── Bookshelf (left wall) ──
  const shelfMat = mat("#5c3d2e", 0.7);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 2.5), shelfMat);
  shelf.position.set(-6.8, 2.25, -3);
  add(shelf);

  // Shelves
  [0.8, 1.8, 2.8, 3.8].forEach((y) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 2.4), shelfMat);
    s.position.set(-6.8, y, -3);
    add(s);

    // Books
    const colors = ["#8b3a3a", "#3a5f8b", "#4a8b3a", "#8b6b3a", "#6b3a8b"];
    let bx = -6.65;
    colors.forEach((c, i) => {
      const bw = 0.1 + Math.random() * 0.08;
      const bh = 0.35 + Math.random() * 0.2;
      const book2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, bh, bw + 0.15),
        mat(c, 0.8),
      );
      book2.position.set(bx, y + bh / 2 + 0.03, -3 + i * 0.3 - 0.4);
      add(book2);
    });
  });

  // ── Armchair (right side) ──
  const chairMat = mat(cfg.wallColor, 0.9);
  const chairBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.45, 1.5),
    chairMat,
  );
  chairBase.position.set(4.5, 0.225, 0.5);
  add(chairBase);

  const chairBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.9, 0.4),
    chairMat,
  );
  chairBack.position.set(4.5, 0.85, 1.15);
  add(chairBack);

  const chairArmL = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.65, 1.5),
    chairMat,
  );
  chairArmL.position.set(3.8, 0.6, 0.5);
  add(chairArmL);

  const chairArmR = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.65, 1.5),
    chairMat,
  );
  chairArmR.position.set(5.2, 0.6, 0.5);
  add(chairArmR);

  // ── Rug ──
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 4),
    mat(cfg.accentColor, 1),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-0.5, 0.005, 0.5);
  add(rug);

  // Rug border
  const rugBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 4.5),
    mat(cfg.wallColor, 1),
  );
  rugBorder.rotation.x = -Math.PI / 2;
  rugBorder.position.set(-0.5, 0.004, 0.5);
  add(rugBorder);

  // ── Floor Lamp (right corner) ──
  const flpBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.25, 0.08, 12),
    mat("#2a2a2a", 0.3, 0.5),
  );
  flpBase.position.set(5.5, 0.04, -4);
  add(flpBase);

  const flpPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 5, 8),
    mat("#888", 0.3, 0.7),
  );
  flpPole.position.set(5.5, 2.54, -4);
  add(flpPole);

  const flpShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 0.7, 16, 1, true),
    mat(cfg.wallColor, 0.9),
  );
  flpShade.position.set(5.5, 5.3, -4);
  add(flpShade);

  // ── Decorative Plant ──
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.15, 0.4, 12),
    mat("#c4a882", 0.8),
  );
  pot.position.set(-5.5, 0.2, -4.5);
  add(pot);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.7, 8),
    mat("#4a5e2a", 0.9),
  );
  stem.position.set(-5.5, 0.75, -4.5);
  add(stem);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 + Math.random() * 0.1, 8, 6),
      mat("#5a7a2e", 0.9),
    );
    leaf.scale.set(1, 0.5, 0.6);
    leaf.position.set(
      -5.5 + Math.cos(angle) * 0.3,
      1.1 + Math.random() * 0.4,
      -4.5 + Math.sin(angle) * 0.3,
    );
    add(leaf);
  }

  // ── Wall Art ──
  const artFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.8, 0.06),
    mat("#3a2e28", 0.6),
  );
  artFrame.position.set(-3.5, 5, -5.95);
  add(artFrame);

  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.5),
    new THREE.MeshStandardMaterial({
      color: hex(cfg.accentColor).multiplyScalar(0.6),
      roughness: 0.95,
    }),
  );
  artCanvas.position.set(-3.5, 5, -5.88);
  artCanvas.userData.room = true;
  scene.add(artCanvas);

  // ── Ceiling Light ──
  const clBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 0.08, 24),
    mat("#f0ece4", 0.9),
  );
  clBase.position.set(0, 7.96, 0);
  add(clBase);

  const pendant = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 12),
    mat(cfg.accentColor, 0.3, 0.4),
  );
  pendant.position.set(0, 7.2, 0);
  add(pendant);

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.8, 8),
    mat("#2a2a2a", 0.5),
  );
  cord.position.set(0, 7.6, 0);
  add(cord);
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function LivingRoom3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const frameRef = useRef<number>(0);
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const cameraAngle = useRef({ theta: 0.4, phi: 0.35, radius: 14 });

  const [preset, setPreset] = useState<keyof typeof PRESETS>("Nordic");

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    el.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#1a1a2e");
    scene.fog = new THREE.Fog("#1a1a2e", 25, 45);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(
      55,
      el.clientWidth / el.clientHeight,
      0.1,
      100,
    );
    const { theta, phi, radius } = cameraAngle.current;
    camera.position.set(
      radius * Math.sin(theta) * Math.cos(phi),
      radius * Math.sin(phi),
      radius * Math.cos(theta) * Math.cos(phi),
    );
    camera.lookAt(0, 2, 0);
    cameraRef.current = camera;

    // Lights
    const ambient = new THREE.AmbientLight(0xfff5e6, 0.6);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xfff0cc, 1.4);
    sun.position.set(3, 9, -3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 0.1;
    sun.shadow.camera.far = 30;
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    scene.add(sun);

    const fill = new THREE.PointLight(0xffe8cc, 1.2, 18);
    fill.position.set(-3, 5, 2);
    fill.castShadow = true;
    scene.add(fill);

    const accent = new THREE.PointLight(0xffe0a0, 0.8, 10);
    accent.position.set(5.5, 5, -4);
    scene.add(accent);

    // Build room
    buildRoom(scene, PRESETS[preset]);

    // Animate
    const animate = () => {
      frameRef.current = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Resize
    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-build room when preset changes
  useEffect(() => {
    if (!sceneRef.current) return;
    buildRoom(sceneRef.current, PRESETS[preset]);
  }, [preset]);

  // Mouse orbit
  const onMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !cameraRef.current) return;
    const dx = e.clientX - lastMouse.current.x;
    const dy = e.clientY - lastMouse.current.y;
    lastMouse.current = { x: e.clientX, y: e.clientY };

    cameraAngle.current.theta -= dx * 0.005;
    cameraAngle.current.phi = Math.max(
      0.05,
      Math.min(0.65, cameraAngle.current.phi + dy * 0.004),
    );

    const { theta, phi, radius } = cameraAngle.current;
    cameraRef.current.position.set(
      radius * Math.sin(theta) * Math.cos(phi),
      radius * Math.sin(phi),
      radius * Math.cos(theta) * Math.cos(phi),
    );
    cameraRef.current.lookAt(0, 2, 0);
  };

  const onMouseUp = () => {
    isDragging.current = false;
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!cameraRef.current) return;
    cameraAngle.current.radius = Math.max(
      6,
      Math.min(22, cameraAngle.current.radius + e.deltaY * 0.02),
    );
    const { theta, phi, radius } = cameraAngle.current;
    cameraRef.current.position.set(
      radius * Math.sin(theta) * Math.cos(phi),
      radius * Math.sin(phi),
      radius * Math.cos(theta) * Math.cos(phi),
    );
    cameraRef.current.lookAt(0, 2, 0);
  };

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        background: "#0d0d1a",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Cormorant Garamond', 'Georgia', serif",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 10,
          padding: "18px 28px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background:
            "linear-gradient(to bottom, rgba(13,13,26,0.9) 0%, transparent 100%)",
        }}
      >
        <div>
          <div
            style={{
              color: "#e8dcc8",
              fontSize: "22px",
              letterSpacing: "0.12em",
              fontWeight: 400,
            }}
          >
            LIVING ROOM
          </div>
          <div
            style={{
              color: "#8a7a6a",
              fontSize: "11px",
              letterSpacing: "0.25em",
              marginTop: "2px",
            }}
          >
            INTERIOR VISUALIZER · THREE.JS
          </div>
        </div>

        {/* Preset selector */}
        <div style={{ display: "flex", gap: "8px" }}>
          {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
            <button
              key={key}
              onClick={() => setPreset(key)}
              style={{
                padding: "7px 16px",
                background:
                  preset === key ? "#e8dcc8" : "rgba(255,255,255,0.06)",
                color: preset === key ? "#0d0d1a" : "#e8dcc8",
                border: `1px solid ${preset === key ? "#e8dcc8" : "rgba(232,220,200,0.25)"}`,
                borderRadius: "2px",
                cursor: "pointer",
                fontSize: "11px",
                letterSpacing: "0.15em",
                fontFamily: "'Cormorant Garamond', serif",
                transition: "all 0.2s ease",
              }}
            >
              {key.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={mountRef}
        style={{ flex: 1, cursor: isDragging.current ? "grabbing" : "grab" }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
      />

      {/* Footer hint */}
      <div
        style={{
          position: "absolute",
          bottom: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          color: "rgba(232,220,200,0.4)",
          fontSize: "11px",
          letterSpacing: "0.2em",
          pointerEvents: "none",
        }}
      >
        DRAG TO ORBIT · SCROLL TO ZOOM
      </div>
    </div>
  );
}
