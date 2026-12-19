import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createArchitecture, type ArchitectureRig } from "./architecture";
import { createAtmosphere, TIME_PALETTES, type AtmosphereRig } from "./atmosphere";
import { SkyAudio } from "./audio";
import { createFlora, type FloraRig } from "./flora";
import { DEFAULT_CAMERA, LANDMARKS, type LandmarkDef } from "./landmarks";
import { lerp } from "./math";
import { createTerrain, type TerrainRig } from "./terrain";
import { createProceduralTextures, type ProceduralTextures } from "./textures";
import { createWater, type WaterRig } from "./water";

export type TimeOfDay = "dawn" | "noon" | "golden" | "night";

export interface SceneCallbacks {
  onInteract: () => void;
  onSelectLandmark: (landmark: LandmarkDef, newlyDiscovered: boolean, totalDiscovered: number) => void;
  onHoverLandmark: (landmark: LandmarkDef | null) => void;
}

export class AnimariaScene {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextures;
  private terrain: TerrainRig;
  private flora: FloraRig;
  private architecture: ArchitectureRig;
  private water: WaterRig;
  private atmosphere: AtmosphereRig;
  private audio = new SkyAudio();

  private islandPivot = new THREE.Group();
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  // Discovery beacons & interactive hit-targets
  private beacons: {
    def: LandmarkDef;
    group: THREE.Group;
    diamond: THREE.Mesh;
    ring: THREE.Mesh;
    halo: THREE.Sprite;
  }[] = [];
  private hitMeshes: THREE.Object3D[] = [];
  private discovered = new Set<string>();

  // State
  private timeMode: TimeOfDay = "golden";
  private autoRotate = false;
  private showBeacons = true;
  private pulseBoost = 0;
  private nightFactorCurrent = TIME_PALETTES.golden.nightFactor;
  private starOpacityCurrent = TIME_PALETTES.golden.starOpacity;

  // Camera glide tweening
  private glideActive = false;
  private glideTargetPos = new THREE.Vector3();
  private glideTargetLook = new THREE.Vector3();

  // Pointer tracking for click vs drag
  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();
  private pointerNdc = new THREE.Vector2();
  private isHoveredId: string | null = null;

  // Animation loop
  private rafId = 0;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private isDisposed = false;
  private callbacks: SceneCallbacks;
  private disposables: { dispose: () => void }[] = [];

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || width < 768;

    // 1. Renderer — crisp, tone-mapped, 60fps mobile-aware pixel ratio
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = TIME_PALETTES.golden.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Atmospheric Fog
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(TIME_PALETTES.golden.fog.getHex(), 0.0085);
    this.scene.fog = this.fog;

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.4, 340);
    this.camera.position.set(...DEFAULT_CAMERA.pos);

    // 4. OrbitControls (smooth damping, pinch zoom, free 360° under-island orbit!)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...DEFAULT_CAMERA.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 68;
    // Allow full vertical rotation underneath the island so explorers can visit the cavern!
    this.controls.minPolarAngle = 0.08;
    this.controls.maxPolarAngle = Math.PI - 0.12;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.rotateSpeed = isMobile ? 0.72 : 0.85;
    this.controls.zoomSpeed = isMobile ? 0.85 : 0.95;
    this.controls.update();

    this.controls.addEventListener("start", this.handleControlStart);

    // 5. Soft Dynamic Multi-Point Lighting with crisp-soft shadows
    const p = TIME_PALETTES.golden;
    this.hemiLight = new THREE.HemisphereLight(p.hemiSky, p.hemiGround, p.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(p.sunColor, p.sunIntensity);
    this.sunLight.position.copy(p.sunDir).multiplyScalar(36);
    this.sunLight.castShadow = true;
    const shadowSize = isMobile ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 104;
    const d = 27;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.035;
    this.sunLight.shadow.radius = 2.6;
    this.scene.add(this.sunLight);

    // Cool sky rim fill from opposite-below so rock strata underneath sculpt cleanly
    this.rimLight = new THREE.DirectionalLight(p.rimColor, p.rimIntensity);
    this.rimLight.position.set(-22, -12, -18);
    this.scene.add(this.rimLight);

    // 6. Build Procedural Textures & Modular Scene Components
    this.textures = createProceduralTextures();
    this.atmosphere = createAtmosphere(this.textures);
    this.terrain = createTerrain(this.textures);
    this.flora = createFlora(this.textures);
    this.architecture = createArchitecture(this.textures);
    this.water = createWater(this.textures);

    // Assemble world hierarchy
    this.scene.add(this.atmosphere.skyMesh);
    this.scene.add(this.atmosphere.stars);
    this.scene.add(this.atmosphere.cloudsGroup);

    this.scene.add(this.islandPivot);
    this.islandPivot.add(this.terrain.mainGroup);
    this.islandPivot.add(this.flora.mainFlora);
    this.islandPivot.add(this.architecture.group);
    this.islandPivot.add(this.water.group);
    this.islandPivot.add(this.atmosphere.petals);
    this.islandPivot.add(this.atmosphere.underSpores);

    this.atmosphere.wisps.forEach((w) => this.islandPivot.add(w.sprite));
    this.atmosphere.birds.forEach((b) => this.scene.add(b.root));

    // Attach watchstone flora directly onto drifting watchstone islet
    this.terrain.watchstoneGroup.add(this.flora.watchstoneFlora);
    this.scene.add(this.terrain.watchstoneGroup);
    this.scene.add(this.terrain.crystalIsletGroup);
    this.terrain.floatingRocks.forEach((fr) => this.scene.add(fr.mesh));

    // 7. Create delicate pulsing discovery beacons + register raycast hit targets
    this.buildDiscoveryBeacons();
    this.islandPivot.traverse((obj) => {
      if (obj.userData && obj.userData.landmarkId) {
        this.hitMeshes.push(obj);
      }
    });

    // 8. Event Listeners
    window.addEventListener("resize", this.handleResize);
    window.addEventListener("keydown", this.handleKeyDown);
    document.addEventListener("visibilitychange", this.handleVisibility);

    const dom = this.renderer.domElement;
    dom.addEventListener("pointerdown", this.handlePointerDown);
    dom.addEventListener("pointerup", this.handlePointerUp);
    dom.addEventListener("pointermove", this.handlePointerMove);

    // Gentle opening drift into hero view from slightly further back
    this.camera.position.set(25.5, 13.8, 35.8);
    this.glideTo(DEFAULT_CAMERA.pos, DEFAULT_CAMERA.target);

    // Start 60fps loop
    this.animate();
  }

  private buildDiscoveryBeacons(): void {
    const diamondGeo = new THREE.OctahedronGeometry(0.24, 0);
    diamondGeo.scale(0.85, 1.35, 0.85);
    const ringGeo = new THREE.RingGeometry(0.32, 0.41, 24);
    ringGeo.rotateX(-Math.PI * 0.5);
    this.disposables.push(diamondGeo, ringGeo);

    LANDMARKS.forEach((def, idx) => {
      const group = new THREE.Group();
      group.position.set(...def.anchor);
      group.userData = { phase: idx * 0.95 };

      const color = new THREE.Color(def.accentHex);
      const dMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.4,
        roughness: 0.2,
        transparent: true,
        opacity: 0.92,
      });
      const diamond = new THREE.Mesh(diamondGeo, dMat);
      diamond.userData = { landmarkId: def.id, isBeacon: true };
      group.add(diamond);

      const rMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.position.y = -0.25;
      ring.userData = { landmarkId: def.id, isBeacon: true };
      group.add(ring);

      const hMat = new THREE.SpriteMaterial({
        map: this.textures.glowSprite,
        color,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(hMat);
      halo.scale.set(1.45, 1.45, 1);
      group.add(halo);

      // Larger invisible hit sphere so mobile taps feel effortless!
      const hitGeo = new THREE.SphereGeometry(0.95, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitSphere = new THREE.Mesh(hitGeo, hitMat);
      hitSphere.userData = { landmarkId: def.id, isBeacon: true };
      group.add(hitSphere);

      this.islandPivot.add(group);
      this.beacons.push({ def, group, diamond, ring, halo });
      this.hitMeshes.push(diamond, ring, hitSphere);
      this.disposables.push(dMat, rMat, hMat, hitGeo, hitMat);
    });
  }

  private handleControlStart = (): void => {
    this.glideActive = false;
    this.callbacks.onInteract();
  };

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "r" || e.key === "R") {
      this.resetCamera();
    } else if (e.key === " ") {
      e.preventDefault();
      this.setAutoRotate(!this.autoRotate);
    }
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      cancelAnimationFrame(this.rafId);
    } else if (!this.isDisposed) {
      this.clock.getDelta();
      this.animate();
    }
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickLandmark(): LandmarkDef | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData?.landmarkId as string | undefined;
      if (id) {
        return LANDMARKS.find((l) => l.id === id) || null;
      }
    }
    return null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === "touch") return;
    this.updatePointerNdc(e);
    const found = this.pickLandmark();
    const id = found?.id ?? null;
    if (id !== this.isHoveredId) {
      this.isHoveredId = id;
      this.renderer.domElement.style.cursor = found ? "pointer" : "grab";
      this.callbacks.onHoverLandmark(found);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 7) return; // Was an orbit drag, not a tap/click

    this.updatePointerNdc(e);
    const found = this.pickLandmark();
    if (found) {
      this.callbacks.onInteract();
      this.visitLandmark(found.id);
    }
  };

  public visitLandmark(id: string): void {
    const def = LANDMARKS.find((l) => l.id === id);
    if (!def) return;

    const isNew = !this.discovered.has(id);
    this.discovered.add(id);

    // Subtle joyous audio chime & sparkle burst at the landmark!
    this.pulseBoost = 1.0;
    const burstWorld = new THREE.Vector3(...def.anchor);
    burstWorld.y += this.islandPivot.position.y;
    this.atmosphere.triggerBurst(burstWorld, def.accentHex);

    if (this.discovered.size === LANDMARKS.length && isNew) {
      this.audio.playDiscoveryChord();
    } else {
      const idx = LANDMARKS.findIndex((l) => l.id === id);
      this.audio.playChime(idx + 2, 0.16);
    }

    // Offset camera slightly by current island float height
    const floatY = this.islandPivot.position.y;
    this.glideTo(
      [def.cameraPos[0], def.cameraPos[1] + floatY, def.cameraPos[2]],
      [def.cameraTarget[0], def.cameraTarget[1] + floatY, def.cameraTarget[2]]
    );

    this.callbacks.onSelectLandmark(def, isNew, this.discovered.size);
  }

  public glideTo(pos: [number, number, number], target: [number, number, number]): void {
    this.glideTargetPos.set(...pos);
    this.glideTargetLook.set(...target);
    this.glideActive = true;
  }

  public resetCamera(): void {
    this.glideTo(DEFAULT_CAMERA.pos, DEFAULT_CAMERA.target);
  }

  public setTimeOfDay(mode: TimeOfDay): void {
    this.timeMode = mode;
    this.audio.playChime(mode === "night" ? 0 : mode === "dawn" ? 4 : mode === "golden" ? 5 : 7, 0.11);
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotate = enabled;
    this.controls.autoRotate = enabled;
  }

  public setShowBeacons(show: boolean): void {
    this.showBeacons = show;
  }

  public toggleAudio(): boolean {
    return this.audio.toggle();
  }

  private animate = (): void => {
    if (this.isDisposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    const t = this.elapsed;

    // Decay interactive sparkle energy boost
    this.pulseBoost = Math.max(0, this.pulseBoost - dt * 1.1);

    // 1. Smoothly lerp active Time-of-Day lighting, sky gradient, clouds, fog & exposure
    const targetPal = TIME_PALETTES[this.timeMode];
    const blend = 1 - Math.exp(-dt * 2.1);

    this.atmosphere.skyUniforms.uZenith.value.lerp(targetPal.zenith, blend);
    this.atmosphere.skyUniforms.uHorizon.value.lerp(targetPal.horizon, blend);
    this.atmosphere.skyUniforms.uNadir.value.lerp(targetPal.nadir, blend);
    this.atmosphere.skyUniforms.uSunDir.value.lerp(targetPal.sunDir, blend).normalize();
    this.atmosphere.skyUniforms.uSunColor.value.lerp(targetPal.sunColor, blend);

    this.nightFactorCurrent = lerp(this.nightFactorCurrent, targetPal.nightFactor, blend);
    this.starOpacityCurrent = lerp(this.starOpacityCurrent, targetPal.starOpacity, blend);
    this.atmosphere.skyUniforms.uNightFactor.value = this.nightFactorCurrent;

    this.fog.color.lerp(targetPal.fog, blend);
    this.sunLight.color.lerp(targetPal.sunColor, blend);
    this.sunLight.intensity = lerp(this.sunLight.intensity, targetPal.sunIntensity, blend);
    this.sunLight.position.lerp(targetPal.sunDir.clone().multiplyScalar(36), blend);

    this.hemiLight.color.lerp(targetPal.hemiSky, blend);
    this.hemiLight.groundColor.lerp(targetPal.hemiGround, blend);
    this.hemiLight.intensity = lerp(this.hemiLight.intensity, targetPal.hemiIntensity, blend);

    this.rimLight.color.lerp(targetPal.rimColor, blend);
    this.rimLight.intensity = lerp(this.rimLight.intensity, targetPal.rimIntensity, blend);

    this.atmosphere.cloudMat.color.lerp(targetPal.cloudTint, blend);
    this.renderer.toneMappingExposure = lerp(this.renderer.toneMappingExposure, targetPal.exposure, blend);

    // 2. Gentle living levitation breathing of the main island (plus subtle micro tilt)
    this.islandPivot.position.y = Math.sin(t * 0.62) * 0.32 + Math.cos(t * 0.28) * 0.08;
    this.islandPivot.rotation.z = Math.sin(t * 0.36) * 0.012;
    this.islandPivot.rotation.x = Math.cos(t * 0.29) * 0.009;

    // 3. Animate modular subsystems
    this.terrain.update(t, dt, this.nightFactorCurrent, this.pulseBoost);
    this.flora.update(t, this.nightFactorCurrent, this.pulseBoost);
    this.architecture.update(t, dt, this.nightFactorCurrent, this.pulseBoost);
    this.water.update(t, this.nightFactorCurrent);
    this.atmosphere.update(t, dt, this.nightFactorCurrent, this.starOpacityCurrent);

    // 4. Animate Discovery Beacons
    this.beacons.forEach((b) => {
      const isFound = this.discovered.has(b.def.id);
      const isHover = this.isHoveredId === b.def.id;
      const ph = b.group.userData.phase as number;

      b.group.visible = this.showBeacons || isHover;
      b.diamond.rotation.y = t * 1.4 + ph;
      b.diamond.position.y = Math.sin(t * 2.4 + ph) * 0.16;

      const ringPulse = 0.85 + ((t * 0.65 + ph * 0.2) % 1) * 0.85;
      b.ring.scale.setScalar(ringPulse);
      (b.ring.material as THREE.MeshBasicMaterial).opacity =
        (isFound ? 0.16 : 0.45) * (1 - ((t * 0.65 + ph * 0.2) % 1));

      const scaleTarget = isHover ? 1.45 : isFound ? 0.68 : 1.0;
      b.diamond.scale.lerp(new THREE.Vector3(scaleTarget, scaleTarget, scaleTarget), dt * 6);
      (b.diamond.material as THREE.MeshStandardMaterial).emissiveIntensity = isHover
        ? 2.6
        : isFound
        ? 0.55
        : 1.35 + Math.sin(t * 3 + ph) * 0.3;
      (b.halo.material as THREE.SpriteMaterial).opacity = isHover ? 0.88 : isFound ? 0.18 : 0.42;
    });

    // 5. Smooth Camera Glide Tween (yields immediately when user touches controls)
    if (this.glideActive) {
      const glideAlpha = 1 - Math.exp(-dt * 4.2);
      this.camera.position.lerp(this.glideTargetPos, glideAlpha);
      this.controls.target.lerp(this.glideTargetLook, glideAlpha);
      if (
        this.camera.position.distanceTo(this.glideTargetPos) < 0.06 &&
        this.controls.target.distanceTo(this.glideTargetLook) < 0.05
      ) {
        this.glideActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.rafId);

    window.removeEventListener("resize", this.handleResize);
    window.removeEventListener("keydown", this.handleKeyDown);
    document.removeEventListener("visibilitychange", this.handleVisibility);

    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.handlePointerDown);
    dom.removeEventListener("pointerup", this.handlePointerUp);
    dom.removeEventListener("pointermove", this.handlePointerMove);

    this.controls.removeEventListener("start", this.handleControlStart);
    this.controls.dispose();

    this.terrain.dispose();
    this.flora.dispose();
    this.architecture.dispose();
    this.water.dispose();
    this.atmosphere.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.disposables.forEach((d) => d.dispose());

    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
