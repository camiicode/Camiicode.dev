import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { animationAudit } from '../lib/animationAudit';
import { getHeroScroll } from '../lib/heroScroll';
import { getTheme, THEME_EVENT, type Theme, type ThemeChangeDetail } from '../lib/theme';
import { createStarGeometry, type StarGeometryQuality } from './starShape';

export interface HeroSceneOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
}

interface Palette {
  base: number;
  mid: number;
  accent: number;
  key: number;
  rim: number;
  ambient: number;
  emissive: number;
  emissiveIntensity: number;
  environmentIntensity: number;
  ambientIntensity: number;
  keyIntensity: number;
  rimIntensity: number;
  envMapIntensity: number;
}

const PALETTES: Record<Theme, Palette> = {
  dark: {
    base: 0x191028,
    mid: 0x997dac,
    accent: 0x7bbfb5,
    key: 0xf4eeff,
    rim: 0x7bbfb5,
    ambient: 0x2a3f52,
    emissive: 0x2a3f52,
    emissiveIntensity: 0.55,
    environmentIntensity: 0.5,
    ambientIntensity: 0.85,
    keyIntensity: 2.6,
    rimIntensity: 2.5,
    envMapIntensity: 1.1,
  },
  light: {
    base: 0x191028,
    mid: 0x997dac,
    accent: 0x7bbfb5,
    key: 0xffffff,
    rim: 0x2a3f52,
    ambient: 0xece5f0,
    emissive: 0x191028,
    emissiveIntensity: 0.04,
    environmentIntensity: 1.1,
    ambientIntensity: 1.35,
    keyIntensity: 2.1,
    rimIntensity: 1.4,
    envMapIntensity: 1.4,
  },
};

/** Diamond-shaped lattice of stars, row by row (centre column is 0). */
const LATTICE_ROWS: ReadonlyArray<ReadonlyArray<number>> = [
  [0],
  [-1, 0, 1],
  [-2, -1, 0, 1, 2],
  [-1, 0, 1],
  [0],
];

const STAR_RADIUS = 0.86;
const STAR_DEPTH = 0.22;
const LATTICE_SPACING = 1.58;
const CAMERA_FOV = 40;

interface StarPiece {
  mesh: Mesh;
  base: Vector3;
  outward: Vector2;
  depthBias: number;
  spin: Vector2;
  spinZ: number;
  baseScale: number;
  phase: number;
}

/**
 * Scroll-driven hero scene: a rhombus built from four-pointed stars that
 * separates and rotates as the hero leaves the viewport.
 */
export class HeroStarScene {
  private readonly container: HTMLElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly camera: PerspectiveCamera;
  private readonly group = new Group();

  private lastFrameTime = 0;
  private elapsed = 0;

  private readonly materials: Record<'base' | 'mid' | 'accent', MeshPhysicalMaterial>;
  private readonly keyLight: DirectionalLight;
  private readonly rimLight: DirectionalLight;
  private readonly ambient: AmbientLight;

  private readonly pmrem: PMREMGenerator;
  private readonly environmentTarget: ReturnType<PMREMGenerator['fromScene']>;
  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver;
  private readonly pieces: StarPiece[] = [];

  private readonly reducedMotion: boolean;
  private readonly baseYaw = 0.18;
  private readonly lateralShift: number;

  private pointer = new Vector2();
  private pointerTarget = new Vector2();
  private progress = 0;
  private frame = 0;
  private running = false;
  private disposed = false;

  constructor({ canvas, container }: HeroSceneOptions) {
    this.container = container;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lateralShift = container.clientWidth >= 768 ? 0.9 : 0;

    const theme = getTheme();
    const palette = PALETTES[theme];

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setClearAlpha(0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    animationAudit.threeCreated += 1;

    this.pmrem = new PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environmentTarget = this.pmrem.fromScene(room, 0.04);
    room.dispose();

    this.scene = new Scene();
    this.scene.environment = this.environmentTarget.texture;
    this.scene.environmentIntensity = palette.environmentIntensity;

    this.camera = new PerspectiveCamera(CAMERA_FOV, 1, 0.1, 120);
    this.camera.position.set(0, 0, 13);

    this.ambient = new AmbientLight(palette.ambient, palette.ambientIntensity);
    this.keyLight = new DirectionalLight(palette.key, palette.keyIntensity);
    this.keyLight.position.set(5, 7, 9);
    this.rimLight = new DirectionalLight(palette.rim, palette.rimIntensity);
    this.rimLight.position.set(-6, -3.5, 4.5);
    this.scene.add(this.ambient, this.keyLight, this.rimLight);

    this.materials = {
      base: this.createMaterial(palette, palette.base),
      mid: this.createMaterial(palette, palette.mid),
      accent: this.createMaterial(palette, palette.accent),
    };

    this.scene.add(this.group);
    this.buildStars();
    this.applyTheme(theme);
    this.resize();

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) this.start();
        else this.stop();
      },
      { rootMargin: '150px' },
    );
    this.intersectionObserver.observe(container);

    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener(THEME_EVENT, this.handleThemeChange);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.start();
  }

  /** Release every GPU resource and listener; safe to call more than once. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();

    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener(THEME_EVENT, this.handleThemeChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();

    for (const piece of this.pieces) {
      piece.mesh.geometry.dispose();
    }
    this.pieces.length = 0;

    for (const material of Object.values(this.materials)) {
      material.dispose();
    }

    this.environmentTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    // `dispose()` frees Three.js resources but keeps the WebGL context alive;
    // losing it explicitly is what keeps a navigation from exhausting contexts.
    this.renderer.forceContextLoss();

    animationAudit.threeDisposed += 1;
  }

  private createMaterial(palette: Palette, color: number): MeshPhysicalMaterial {
    return new MeshPhysicalMaterial({
      color,
      roughness: 0.26,
      metalness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
      emissive: palette.emissive,
      emissiveIntensity: palette.emissiveIntensity,
      envMapIntensity: palette.envMapIntensity,
    });
  }

  private buildStars(): void {
    const compact = this.container.clientWidth < 768;
    const quality: StarGeometryQuality = {
      curveSegments: compact ? 14 : 30,
      bevelSegments: compact ? 2 : 4,
    };

    LATTICE_ROWS.forEach((row, rowIndex) => {
      row.forEach((column) => {
        const x = column * LATTICE_SPACING;
        const y = (2 - rowIndex) * LATTICE_SPACING;
        const distance = Math.hypot(x, y);
        const isTip = Math.abs(x) > LATTICE_SPACING * 1.5 || Math.abs(y) > LATTICE_SPACING * 1.5;
        const checker = (column + (2 - rowIndex)) % 2 === 0;

        const geometry = createStarGeometry(STAR_RADIUS, STAR_DEPTH, quality);
        const material = isTip
          ? this.materials.accent
          : checker
            ? this.materials.mid
            : this.materials.base;

        const mesh = new Mesh(geometry, material);
        const z = isTip ? -0.4 : checker ? 0.14 : -0.08;
        mesh.position.set(x, y, z);

        const baseScale = 1.02 - 0.14 * Math.min(1, distance / (2.4 * LATTICE_SPACING));
        const seed = rowIndex * 7 + column * 3;
        mesh.scale.setScalar(baseScale);

        this.group.add(mesh);
        this.pieces.push({
          mesh,
          base: mesh.position.clone(),
          outward: distance > 0.001 ? new Vector2(x / distance, y / distance) : new Vector2(0, 0),
          depthBias: Math.sin(seed * 1.7),
          spin: new Vector2(Math.cos(seed) * 0.55, Math.sin(seed * 0.8) * 0.55),
          spinZ: Math.sin(seed * 2.3) * 0.7,
          baseScale,
          phase: seed * 0.9,
        });
      });
    });
  }

  private applyTheme(theme: Theme): void {
    const palette = PALETTES[theme];

    this.materials.base.color.setHex(palette.base);
    this.materials.mid.color.setHex(palette.mid);
    this.materials.accent.color.setHex(palette.accent);

    for (const material of Object.values(this.materials)) {
      material.emissive.setHex(palette.emissive);
      material.emissiveIntensity = palette.emissiveIntensity;
      material.envMapIntensity = palette.envMapIntensity;
    }

    this.ambient.color.setHex(palette.ambient);
    this.ambient.intensity = palette.ambientIntensity;
    this.keyLight.color.setHex(palette.key);
    this.keyLight.intensity = palette.keyIntensity;
    this.rimLight.color.setHex(palette.rim);
    this.rimLight.intensity = palette.rimIntensity;
    this.scene.environmentIntensity = palette.environmentIntensity;
  }

  private resize(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    const aspect = width / height;
    this.camera.aspect = aspect;

    // Fit the full diamond at every aspect ratio.
    const halfHeight = Math.max(4.9, 4.45 / aspect);
    this.camera.position.z = halfHeight / Math.tan((CAMERA_FOV * Math.PI) / 360);
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
  }

  private start(): void {
    if (this.running || this.disposed) return;
    this.running = true;
    this.lastFrameTime = performance.now();
    this.frame = requestAnimationFrame(this.render);
  }

  private stop(): void {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private readonly render = (): void => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.render);

    const now = performance.now();
    const delta = Math.min((now - this.lastFrameTime) / 1000, 1 / 30);
    this.lastFrameTime = now;
    this.elapsed += delta;
    const elapsed = this.elapsed;

    const target = getHeroScroll().progress;
    const smoothing = this.reducedMotion ? 1 : Math.min(1, delta * 6);
    this.progress += (target - this.progress) * smoothing;

    this.pointer.lerp(this.pointerTarget, Math.min(1, delta * 3));

    this.pose(elapsed);
    this.renderer.render(this.scene, this.camera);
  };

  private pose(elapsed: number): void {
    const eased = this.progress * this.progress * (3 - 2 * this.progress);
    const pointerX = this.reducedMotion ? 0 : this.pointer.x;
    const pointerY = this.reducedMotion ? 0 : this.pointer.y;
    const idle = this.reducedMotion ? 0 : Math.sin(elapsed * 0.4) * 0.06;
    const idleSpin = this.reducedMotion ? 0 : elapsed * 0.055;

    this.group.rotation.set(
      -0.16 + eased * 0.42 - pointerY * 0.2,
      this.baseYaw + idleSpin + eased * 1.3 + pointerX * 0.32,
      eased * -0.14,
    );

    this.group.position.set(
      eased * this.lateralShift,
      idle - eased * 0.9,
      -eased * 3.4,
    );

    this.camera.position.x = pointerX * 0.55;
    this.camera.position.y = pointerY * -0.36;
    this.camera.lookAt(0, 0, 0);

    for (const piece of this.pieces) {
      piece.mesh.position.set(
        piece.base.x + piece.outward.x * eased * 1.35,
        piece.base.y + piece.outward.y * eased * 1.35,
        piece.base.z + eased * (1.4 + piece.depthBias * 2.1),
      );

      piece.mesh.rotation.set(
        piece.spin.x * eased,
        piece.spin.y * eased,
        piece.spinZ * eased,
      );

      const breathe = this.reducedMotion ? 0 : Math.sin(elapsed * 0.9 + piece.phase) * 0.02;
      piece.mesh.scale.setScalar(piece.baseScale * (1 + breathe));
    }
  }

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (this.reducedMotion || event.pointerType === 'touch') return;

    this.pointerTarget.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  };

  private readonly handleThemeChange = (event: Event): void => {
    const detail = (event as CustomEvent<ThemeChangeDetail>).detail;
    if (!detail?.theme) return;
    this.applyTheme(detail.theme);
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) this.stop();
    else this.start();
  };
}
