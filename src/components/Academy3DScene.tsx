import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface Academy3DSceneProps {
  darkMode: boolean;
  className?: string;
}

function createKeycapTexture(label: string, accent: string, bg: string, textColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 216, 216);

    ctx.fillStyle = textColor;
    ctx.font = '700 120px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0e3654';
    ctx.fillRect(0, 0, 512, 512);

    const grad = ctx.createRadialGradient(256, 240, 20, 256, 256, 260);
    grad.addColorStop(0, '#1e5e8c');
    grad.addColorStop(1, '#081d2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.lineWidth = 2;
    for (let x = 32; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 32; y < 512; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 44px "Outfit", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PISHIN', 256, 446);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

export function Academy3DScene({ darkMode, className = '' }: Academy3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const darkRef = useRef(darkMode);
  const sceneBgRef = useRef<{ scene: THREE.Scene; fog: THREE.FogExp2; gridMat: THREE.LineBasicMaterial } | null>(null);

  useEffect(() => {
    darkRef.current = darkMode;
    if (sceneBgRef.current) {
      const bgHex = darkMode ? 0x0b1220 : 0xf1f5f9;
      sceneBgRef.current.scene.background = new THREE.Color(bgHex);
      sceneBgRef.current.fog.color.setHex(bgHex);
      sceneBgRef.current.gridMat.color.setHex(darkMode ? 0x1e3a5f : 0xcbd5e1);
    }
  }, [darkMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    const initialBg = darkRef.current ? 0x0b1220 : 0xf1f5f9;
    scene.background = new THREE.Color(initialBg);
    const fog = new THREE.FogExp2(initialBg, 0.048);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.9, 8.8);
    camera.lookAt(0, 0.1, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Lighting rig (warm key + cool fill + rim)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.3);
    keyLight.position.set(5, 7, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-6, 3, -5);
    scene.add(rimLight);

    // Materials
    const navyMetal = new THREE.MeshStandardMaterial({
      color: 0x0e3654,
      metalness: 0.72,
      roughness: 0.24,
    });
    const darkSlate = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.35,
      roughness: 0.55,
    });
    const skyAccent = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.22,
    });
    const goldAccent = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      emissive: 0xb45309,
      emissiveIntensity: 0.22,
      metalness: 0.92,
      roughness: 0.18,
    });
    const screenTex = createBadgeTexture();
    screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      roughness: 0.3,
      metalness: 0.15,
    });

    // Disposables registry
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [navyMetal, darkSlate, skyAccent, goldAccent, screenMat];
    const textures: THREE.Texture[] = [screenTex];

    // Hero composite sculpture group (Monitor + Circuit Tree + Orbiting Rings + Pedestal)
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // Outer beveled monitor bezel
    const outerShape = makeRoundedRectShape(3.55, 2.38, 0.28);
    const hole = new THREE.Path();
    const hw = 1.56;
    const hh = 0.98;
    hole.moveTo(-hw, -hh);
    hole.lineTo(hw, -hh);
    hole.lineTo(hw, hh);
    hole.lineTo(-hw, hh);
    hole.lineTo(-hw, -hh);
    outerShape.holes.push(hole);
    const bezelGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    bezelGeo.center();
    geometries.push(bezelGeo);
    const bezelMesh = new THREE.Mesh(bezelGeo, navyMetal);
    bezelMesh.position.y = 0.45;
    bezelMesh.castShadow = true;
    bezelMesh.receiveShadow = true;
    heroGroup.add(bezelMesh);

    // Screen backplate
    const screenGeo = new THREE.BoxGeometry(3.16, 1.98, 0.12);
    geometries.push(screenGeo);
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 0.45, -0.04);
    heroGroup.add(screenMesh);

    // 3-node circuit tree emblem extruded in front of screen (matching Burhan Pishin logo)
    const treeGroup = new THREE.Group();
    treeGroup.position.set(0, 0.42, 0.14);
    heroGroup.add(treeGroup);

    const stemCenterGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.95, 16);
    geometries.push(stemCenterGeo);
    const stemCenter = new THREE.Mesh(stemCenterGeo, goldAccent);
    stemCenter.position.set(0, -0.02, 0);
    treeGroup.add(stemCenter);

    const leftBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, -0.42, 0),
      new THREE.Vector3(-0.18, -0.1, 0),
      new THREE.Vector3(-0.56, 0.18, 0),
      new THREE.Vector3(-0.56, 0.34, 0),
    ]);
    const leftBranchGeo = new THREE.TubeGeometry(leftBranchCurve, 20, 0.048, 12, false);
    geometries.push(leftBranchGeo);
    treeGroup.add(new THREE.Mesh(leftBranchGeo, skyAccent));

    const rightBranchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, -0.42, 0),
      new THREE.Vector3(0.18, -0.1, 0),
      new THREE.Vector3(0.56, 0.18, 0),
      new THREE.Vector3(0.56, 0.34, 0),
    ]);
    const rightBranchGeo = new THREE.TubeGeometry(rightBranchCurve, 20, 0.048, 12, false);
    geometries.push(rightBranchGeo);
    treeGroup.add(new THREE.Mesh(rightBranchGeo, skyAccent));

    const nodeGeo = new THREE.TorusGeometry(0.135, 0.042, 16, 32);
    const nodeCoreGeo = new THREE.SphereGeometry(0.065, 16, 16);
    geometries.push(nodeGeo, nodeCoreGeo);
    const nodePositions: [number, number, number][] = [
      [0, 0.56, 0.02],
      [-0.56, 0.43, 0.02],
      [0.56, 0.43, 0.02],
    ];
    nodePositions.forEach(([nx, ny, nz], idx) => {
      const ring = new THREE.Mesh(nodeGeo, idx === 0 ? goldAccent : skyAccent);
      ring.position.set(nx, ny, nz);
      const core = new THREE.Mesh(nodeCoreGeo, idx === 0 ? skyAccent : goldAccent);
      core.position.set(nx, ny, nz);
      treeGroup.add(ring, core);
    });

    // Monitor stand neck + pedestal base
    const neckGeo = new THREE.BoxGeometry(0.48, 0.65, 0.24);
    geometries.push(neckGeo);
    const neck = new THREE.Mesh(neckGeo, darkSlate);
    neck.position.set(0, -1.04, -0.04);
    heroGroup.add(neck);

    const baseShape = makeRoundedRectShape(2.15, 0.72, 0.22);
    const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    baseGeo.rotateX(Math.PI / 2);
    baseGeo.center();
    geometries.push(baseGeo);
    const base = new THREE.Mesh(baseGeo, navyMetal);
    base.position.set(0, -1.42, 0);
    base.castShadow = true;
    heroGroup.add(base);

    // Dual orbiting academic rings
    const ring1Geo = new THREE.TorusGeometry(2.75, 0.032, 16, 96);
    const ring2Geo = new THREE.TorusGeometry(3.25, 0.022, 14, 96);
    geometries.push(ring1Geo, ring2Geo);

    const ring1 = new THREE.Mesh(ring1Geo, skyAccent);
    ring1.rotation.set(Math.PI / 2.3, 0.28, 0);
    ring1.position.y = 0.2;
    heroGroup.add(ring1);

    const ring2 = new THREE.Mesh(ring2Geo, goldAccent);
    ring2.rotation.set(Math.PI / 2.8, -0.45, 0.2);
    ring2.position.y = 0.1;
    heroGroup.add(ring2);

    // Floating 3D mechanical keycaps ("B", "C", "A", "</>")
    const keycaps: THREE.Mesh[] = [];
    const capGeo = new THREE.BoxGeometry(0.68, 0.68, 0.26);
    geometries.push(capGeo);
    const capConfigs = [
      { label: 'B', pos: [-2.75, 1.35, 0.6] as [number, number, number], accent: '#38bdf8' },
      { label: 'C', pos: [2.75, 1.15, 0.55] as [number, number, number], accent: '#eab308' },
      { label: 'A', pos: [2.45, -0.85, 0.85] as [number, number, number], accent: '#38bdf8' },
      { label: '⌘', pos: [-2.5, -0.75, 0.75] as [number, number, number], accent: '#eab308' },
    ];
    capConfigs.forEach((cfg) => {
      const tex = createKeycapTexture(cfg.label, cfg.accent, '#0f2338', '#f8fafc');
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      textures.push(tex);
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.2 });
      materials.push(faceMat);
      const mesh = new THREE.Mesh(capGeo, [navyMetal, navyMetal, navyMetal, navyMetal, faceMat, navyMetal]);
      mesh.position.set(...cfg.pos);
      mesh.castShadow = true;
      heroGroup.add(mesh);
      keycaps.push(mesh);
    });

    // Instanced floating geometric data particles
    const count = 42;
    const dotGeo = new THREE.OctahedronGeometry(0.065, 0);
    const dotMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.7 });
    geometries.push(dotGeo);
    materials.push(dotMat);
    const instancedDots = new THREE.InstancedMesh(dotGeo, dotMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 3.2 + (i % 4) * 0.48;
      dummy.position.set(
        Math.cos(angle) * radius,
        Math.sin(i * 1.7) * 1.9,
        Math.sin(angle) * radius * 0.65 - 0.8
      );
      const s = 0.7 + ((i * 13) % 10) * 0.08;
      dummy.scale.set(s, s, s);
      dummy.rotation.set(i * 0.5, i * 0.8, 0);
      dummy.updateMatrix();
      instancedDots.setMatrixAt(i, dummy.matrix);
    }
    instancedDots.computeBoundingSphere();
    heroGroup.add(instancedDots);

    // Subtle floor grid helper
    const grid = new THREE.GridHelper(16, 16, 0x0284c7, darkRef.current ? 0x1e3a5f : 0xcbd5e1);
    grid.position.y = -2.15;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    const gridMat = gridMats[0] as THREE.LineBasicMaterial;
    gridMat.transparent = true;
    gridMat.opacity = 0.35;
    scene.add(grid);

    sceneBgRef.current = { scene, fog, gridMat };

    // Contact shadow circle directly under pedestal
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const g = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
      g.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    textures.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(5.2, 2.2);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 });
    geometries.push(shadowGeo);
    materials.push(shadowMat);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.12;
    scene.add(shadowPlane);

    // Interaction state (pointer drag rotate + smooth damping)
    let targetRotY = -0.18;
    let targetRotX = 0.06;
    let currentRotY = -0.18;
    let currentRotX = 0.06;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.008;
      targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.006, -0.45, 0.45);
    };
    const onPointerUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop with software-WebGL frame pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (!dragging) {
        targetRotY += dt * 0.24;
      }
      currentRotY = THREE.MathUtils.damp(currentRotY, targetRotY, 4.5, dt);
      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 4.5, dt);

      heroGroup.rotation.y = currentRotY;
      heroGroup.rotation.x = currentRotX;
      heroGroup.position.y = Math.sin(elapsed * 1.15) * 0.14;

      ring1.rotation.z = elapsed * 0.28;
      ring2.rotation.z = -elapsed * 0.2;
      instancedDots.rotation.y = -elapsed * 0.09;

      keycaps.forEach((cap, idx) => {
        cap.position.y = capConfigs[idx].pos[1] + Math.sin(elapsed * 1.5 + idx * 1.4) * 0.16;
        cap.rotation.y = Math.sin(elapsed * 0.8 + idx) * 0.35;
        cap.rotation.x = Math.cos(elapsed * 0.6 + idx) * 0.2;
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      sceneBgRef.current = null;
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`w-full h-full cursor-grab active:cursor-grabbing select-none ${className}`}
      aria-label="Interactive 3D emblem of Burhan Computer Academy Pishin"
    />
  );
}
