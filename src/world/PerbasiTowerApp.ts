import * as THREE from 'three';
import { floorDefinitions, sharedAssets, type FloorDefinition, type RoomModule } from '../data/floors';
import { makeBillboardTextSprite, makeBox, makeCylinder, makeRingLine, makeTextSprite } from './geometry';
import type { Hotspot, HotspotAction } from './types';

const WORLD_LIMIT_X = 18;
const WORLD_LIMIT_Z = 12;
const PLAYER_HEIGHT = 1.72;

type ModulePlacement = {
  position: [number, number, number];
  rotationY?: number;
};

export class PerbasiTowerApp {
  private readonly root: HTMLDivElement;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(68, 1, 0.1, 120);
  private readonly renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  private readonly clock = new THREE.Clock();
  private readonly floorGroup = new THREE.Group();
  private readonly keys = new Set<string>();
  private readonly hotspots: Hotspot[] = [];
  private readonly mediaElements: HTMLVideoElement[] = [];
  private readonly joystickVector = new THREE.Vector2();
  private viewport!: HTMLDivElement;
  private floorPanel!: HTMLElement;
  private detailPanel!: HTMLElement;
  private floorList!: HTMLDivElement;
  private floorTitle!: HTMLHeadingElement;
  private floorMeta!: HTMLParagraphElement;
  private floorDescription!: HTMLParagraphElement;
  private moduleList!: HTMLDivElement;
  private prompt!: HTMLDivElement;
  private modal!: HTMLDivElement;
  private lockButton!: HTMLButtonElement;
  private joystick!: HTMLDivElement;
  private joystickThumb!: HTMLDivElement;
  private interactButton!: HTMLButtonElement;
  private currentFloor: FloorDefinition = floorDefinitions[0]!;
  private nearestHotspot?: Hotspot;
  private joystickPointerId?: number;
  private lookPointerId?: number;
  private lastLookX = 0;
  private lastLookY = 0;
  private yaw = 0;
  private pitch = 0;
  private animationFrame = 0;

  constructor(root: HTMLDivElement) {
    this.root = root;
  }

  start() {
    this.mountUi();
    this.configureRenderer();
    this.configureScene();
    this.bindEvents();
    this.loadFloor(this.currentFloor.id);
    this.resize();
    this.animate();
  }

  private mountUi() {
    this.root.innerHTML = `
      <main class="tower-shell">
        <section class="tower-viewport" aria-label="PERBASI Tower 3D viewport"></section>
        <header class="topbar">
          <div>
            <p class="eyebrow">POC Web Metaverse</p>
            <h1>PERBASI Tower</h1>
          </div>
          <div class="topbar-status">
            <span>WASD</span>
            <span>Mouse</span>
            <span>E Interact</span>
          </div>
        </header>
        <aside class="floor-panel" aria-label="Floor selector">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Elevator</p>
              <h2>Quick Access</h2>
            </div>
            <button class="panel-toggle" type="button" data-panel-toggle="floor" aria-label="Minimize elevator panel">‹</button>
          </div>
          <div class="floor-list"></div>
        </aside>
        <aside class="detail-panel" aria-live="polite">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Current Floor</p>
              <h2 class="floor-title"></h2>
            </div>
            <button class="panel-toggle" type="button" data-panel-toggle="detail" aria-label="Minimize current floor panel">›</button>
          </div>
          <div class="detail-panel-body">
            <p class="floor-meta"></p>
            <p class="floor-description"></p>
            <div class="module-list"></div>
          </div>
        </aside>
        <div class="interaction-prompt">Click Explore, then move with WASD.</div>
        <button class="lock-button" type="button">Explore 3D</button>
        <div class="mobile-controls" aria-label="Mobile movement controls">
          <div class="joystick" aria-hidden="true">
            <div class="joystick-thumb"></div>
          </div>
          <button class="mobile-interact" type="button">Interact</button>
        </div>
        <div class="modal" hidden></div>
      </main>
    `;

    this.viewport = this.root.querySelector<HTMLDivElement>('.tower-viewport')!;
    this.floorPanel = this.root.querySelector<HTMLElement>('.floor-panel')!;
    this.detailPanel = this.root.querySelector<HTMLElement>('.detail-panel')!;
    this.floorList = this.root.querySelector<HTMLDivElement>('.floor-list')!;
    this.floorTitle = this.root.querySelector<HTMLHeadingElement>('.floor-title')!;
    this.floorMeta = this.root.querySelector<HTMLParagraphElement>('.floor-meta')!;
    this.floorDescription = this.root.querySelector<HTMLParagraphElement>('.floor-description')!;
    this.moduleList = this.root.querySelector<HTMLDivElement>('.module-list')!;
    this.prompt = this.root.querySelector<HTMLDivElement>('.interaction-prompt')!;
    this.modal = this.root.querySelector<HTMLDivElement>('.modal')!;
    this.lockButton = this.root.querySelector<HTMLButtonElement>('.lock-button')!;
    this.joystick = this.root.querySelector<HTMLDivElement>('.joystick')!;
    this.joystickThumb = this.root.querySelector<HTMLDivElement>('.joystick-thumb')!;
    this.interactButton = this.root.querySelector<HTMLButtonElement>('.mobile-interact')!;
    this.prompt.textContent = this.getDefaultPrompt();

    if (window.innerWidth <= 680 || window.matchMedia('(max-width: 680px)').matches) {
      this.detailPanel.classList.add('is-collapsed');
      const detailToggle = this.detailPanel.querySelector<HTMLButtonElement>('[data-panel-toggle="detail"]');
      if (detailToggle) {
        detailToggle.textContent = '∨';
        detailToggle.setAttribute('aria-label', 'Expand panel');
      }
    }

    this.floorList.innerHTML = floorDefinitions
      .map(
        (floor) => `
          <button class="floor-button" type="button" data-floor-id="${floor.id}">
            <span>${floor.number === 0 ? 'L' : floor.number}</span>
            <strong>${floor.shortLabel}</strong>
          </button>
        `
      )
      .join('');
  }

  private configureRenderer() {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.setSize(this.viewport.clientWidth, this.viewport.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'tower-canvas';
    this.viewport.appendChild(this.renderer.domElement);
  }

  private configureScene() {
    this.scene.background = new THREE.Color('#07111e');
    this.scene.fog = new THREE.Fog('#07111e', 34, 68);
    this.camera.position.set(0, PLAYER_HEIGHT, 11.4);
    this.camera.rotation.order = 'YXZ';

    const ambient = new THREE.HemisphereLight('#f4f7ff', '#1b2430', 1.45);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.3);
    keyLight.position.set(-6, 14, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    this.scene.add(keyLight);

    this.scene.add(this.floorGroup);
  }

  private bindEvents() {
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (event) => {
      this.keys.add(event.code);
      if (event.code === 'KeyE') {
        this.activateHotspot(this.nearestHotspot);
      }
      if (event.code === 'Escape') {
        this.closeModal();
      }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    window.addEventListener('mousemove', (event) => this.handleMouseMove(event));

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      this.lockButton.classList.toggle('is-hidden', locked);
      this.prompt.textContent = locked ? this.getWalkingPrompt() : this.getDefaultPrompt();
    });

    this.lockButton.addEventListener('click', () => this.renderer.domElement.requestPointerLock());
    this.renderer.domElement.addEventListener('click', () => {
      if (window.matchMedia('(pointer: fine)').matches) {
        this.renderer.domElement.requestPointerLock();
      }
    });

    this.joystick.addEventListener('pointerdown', (event) => this.startJoystick(event));
    this.interactButton.addEventListener('click', () => this.activateHotspot(this.nearestHotspot));
    this.renderer.domElement.addEventListener('pointerdown', (event) => this.startTouchLook(event));
    window.addEventListener('pointermove', (event) => {
      this.updateJoystick(event);
      this.updateTouchLook(event);
    });
    window.addEventListener('pointerup', (event) => {
      this.endJoystick(event);
      this.endTouchLook(event);
    });
    window.addEventListener('pointercancel', (event) => {
      this.endJoystick(event);
      this.endTouchLook(event);
    });

    this.floorList.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-floor-id]');
      if (!button) {
        return;
      }
      this.loadFloor(button.dataset.floorId!);
    });

    this.moduleList.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-module-id]');
      if (!button) {
        return;
      }
      const module = this.currentFloor.modules.find((item) => item.id === button.dataset.moduleId);
      if (!module) {
        return;
      }
      this.activateModule(module);
    });

    this.modal.addEventListener('click', (event) => {
      if ((event.target as HTMLElement).matches('.modal, .modal-close')) {
        this.closeModal();
      }
    });

    this.root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-panel-toggle]');
      if (!button) {
        return;
      }

      const targetPanel = button.dataset.panelToggle === 'floor' ? this.floorPanel : this.detailPanel;
      const collapsed = targetPanel.classList.toggle('is-collapsed');
      button.setAttribute('aria-label', collapsed ? 'Expand panel' : 'Minimize panel');
      if (window.matchMedia('(max-width: 680px)').matches && button.dataset.panelToggle === 'detail') {
        button.textContent = collapsed ? '∨' : '∧';
      } else {
        button.textContent = button.dataset.panelToggle === 'floor'
          ? collapsed ? '›' : '‹'
          : collapsed ? '‹' : '›';
      }
    });
  }

  private resize() {
    const width = this.viewport.clientWidth;
    const height = this.viewport.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private loadFloor(floorId: string) {
    const floor = floorDefinitions.find((item) => item.id === floorId);
    if (!floor) {
      return;
    }

    this.currentFloor = floor;
    this.hotspots.length = 0;
    this.mediaElements.forEach((video) => video.pause());
    this.mediaElements.length = 0;
    this.floorGroup.clear();
    this.camera.position.set(0, PLAYER_HEIGHT, 11.4);
    this.yaw = 0;
    this.pitch = 0;
    this.applyCameraRotation();

    this.buildCommonShell(floor);
    this.buildTemplate(floor);
    this.addElevatorPads(floor);
    this.updateUi(floor);
  }

  private updateUi(floor: FloorDefinition) {
    this.floorTitle.textContent = floor.label;
    this.floorMeta.textContent = `${floor.number === 0 ? 'Main Lobby' : `Lantai ${floor.number}`} · ${floor.template}`;
    this.floorDescription.textContent = floor.description;
    this.moduleList.innerHTML = floor.modules
      .map(
        (module) => `
          <button class="module-button" type="button" data-module-id="${module.id}">
            <span class="module-dot" style="--dot:${module.accent ?? floor.theme.glow}"></span>
            <strong>${module.title}</strong>
            <small>${module.subtitle}</small>
          </button>
        `
      )
      .join('');

    this.floorList.querySelectorAll<HTMLButtonElement>('.floor-button').forEach((button) => {
      button.classList.toggle('is-active', button.dataset.floorId === floor.id);
    });
  }

  private buildCommonShell(floor: FloorDefinition) {
    const isLobby = floor.template === 'lobby';
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: isLobby ? '#d8dde3' : floor.theme.floor,
      roughness: isLobby ? 0.36 : 0.62,
      metalness: isLobby ? 0.08 : 0.16
    });
    const accentMaterial = new THREE.MeshStandardMaterial({
      color: floor.theme.primary,
      roughness: 0.48,
      metalness: 0.24
    });
    const wallMaterial = new THREE.MeshStandardMaterial({
      color: '#111a26',
      roughness: 0.78,
      metalness: 0.1
    });
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: floor.theme.secondary,
      transparent: true,
      opacity: 0.12,
      roughness: 0.12,
      metalness: 0.05,
      transmission: 0.24
    });

    this.floorGroup.add(makeBox([40, 0.24, 28], [0, -0.14, 0], floorMaterial));
    this.floorGroup.add(makeBox([34, 0.04, 0.12], [0, 0.02, 0], accentMaterial));
    this.floorGroup.add(makeBox([isLobby ? 2.2 : 0.12, 0.045, 22], [0, 0.04, 0], accentMaterial));

    const centerRing = makeRingLine(3.6, floor.theme.glow);
    this.floorGroup.add(centerRing);

    this.floorGroup.add(makeBox([40, 6, 0.42], [0, 2.85, -14], wallMaterial));
    this.floorGroup.add(makeBox([40, 2.2, 0.35], [0, 1.05, 14], glassMaterial));
    this.floorGroup.add(makeBox([0.42, 6, 28], [-20, 2.85, 0], wallMaterial));
    this.floorGroup.add(makeBox([0.42, 6, 28], [20, 2.85, 0], wallMaterial));

    for (let x = -15; x <= 15; x += 10) {
      const light = makeCylinder(0.16, 0.16, 0.08, [x, 5.8, -7], new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: floor.theme.glow, emissiveIntensity: 2.5 }), 24);
      this.floorGroup.add(light);
      const pointLight = new THREE.PointLight(floor.theme.glow, 2.8, 14);
      pointLight.position.set(x, 5.4, -7);
      this.floorGroup.add(pointLight);
    }

    const title = makeTextSprite(floor.headline, {
      width: 920,
      height: 180,
      fontSize: 46,
      background: 'rgba(7, 12, 20, 0.72)',
      border: floor.theme.glow
    });
    title.position.set(0, 4.35, -13.62);
    title.scale.set(8.9, 1.75, 1);
    this.floorGroup.add(title);

    if (isLobby) {
      this.addLobbyArchitecture(floor);
    } else {
      this.addBasketballDetails(floor);
    }
  }

  private addLobbyArchitecture(floor: FloorDefinition) {
    const stone = new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 0.42, metalness: 0.04 });
    const darkStone = new THREE.MeshStandardMaterial({ color: '#262d36', roughness: 0.48, metalness: 0.12 });
    const metal = new THREE.MeshStandardMaterial({ color: '#a7adb7', roughness: 0.28, metalness: 0.62 });
    const wood = new THREE.MeshStandardMaterial({ color: '#55302a', roughness: 0.5, metalness: 0.08 });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#e8f4ff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.04, transmission: 0.32 });
    const plant = new THREE.MeshStandardMaterial({ color: '#1d7a64', roughness: 0.72, metalness: 0.02 });
    const planter = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5, metalness: 0.22 });

    for (let x = -18; x <= 18; x += 4) {
      this.floorGroup.add(makeBox([0.026, 0.026, 28], [x, 0.025, 0], darkStone));
    }

    for (let z = -12; z <= 12; z += 4) {
      this.floorGroup.add(makeBox([40, 0.026, 0.026], [0, 0.028, z], darkStone));
    }

    this.floorGroup.add(makeBox([16, 0.07, 4.1], [0, 0.075, -9.35], new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28, metalness: 0.08 })));
    this.floorGroup.add(makeBox([15.4, 0.09, 0.12], [0, 0.11, -11.34], new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.38, metalness: 0.22 })));
    this.floorGroup.add(makeBox([15.4, 0.09, 0.12], [0, 0.11, -7.36], new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.38, metalness: 0.22 })));

    [-14.2, 14.2].forEach((x) => {
      [-8.5, 3.8].forEach((z) => {
        this.floorGroup.add(makeCylinder(0.55, 0.62, 5.6, [x, 2.78, z], stone, 42));
        this.floorGroup.add(makeCylinder(0.82, 0.82, 0.24, [x, 0.18, z], darkStone, 42));
        this.floorGroup.add(makeCylinder(0.74, 0.74, 0.28, [x, 5.56, z], darkStone, 42));
        const uplight = new THREE.PointLight(floor.theme.glow, 1.2, 6);
        uplight.position.set(x, 1.05, z);
        this.floorGroup.add(uplight);
      });
    });

    this.floorGroup.add(makeBox([14.2, 5.4, 0.36], [0, 2.75, -13.72], darkStone));
    this.floorGroup.add(makeBox([10.5, 2.9, 0.12], [0, 2.78, -13.48], glass));
    this.floorGroup.add(makeBox([12.2, 0.12, 0.5], [0, 4.5, -13.3], new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.28 })));

    const brand = makeTextSprite('PERBASI\nTOWER', {
      width: 560,
      height: 260,
      fontSize: 54,
      background: 'rgba(5, 9, 15, 0.62)',
      border: floor.theme.primary
    });
    brand.position.set(0, 2.95, -13.22);
    brand.scale.set(4.65, 2.16, 1);
    this.floorGroup.add(brand);

    this.addElevatorBank(floor, [-16.3, 0, -11.2], 0);
    this.addElevatorBank(floor, [16.3, 0, -11.2], 0);

    this.addLobbyLounge([-9.5, 0, 7.2], wood, darkStone);
    this.addLobbyLounge([9.5, 0, 7.2], wood, darkStone);

    [-17.2, 17.2].forEach((x) => {
      [8.9, -2.2].forEach((z) => {
        this.floorGroup.add(makeCylinder(0.72, 0.62, 0.72, [x, 0.36, z], planter, 28));
        this.floorGroup.add(makeCylinder(0.12, 0.16, 1.05, [x, 1.08, z], plant, 12));
        for (let i = 0; i < 6; i += 1) {
          const leaf = makeBox([0.16, 0.05, 0.8], [x + Math.cos(i) * 0.32, 1.54 + (i % 2) * 0.08, z + Math.sin(i) * 0.32], plant);
          leaf.rotation.y = (Math.PI * 2 * i) / 6;
          leaf.rotation.z = 0.28;
          this.floorGroup.add(leaf);
        }
      });
    });

    for (let x = -12; x <= 12; x += 6) {
      this.floorGroup.add(makeBox([3.8, 0.08, 1.1], [x, 5.86, 1], metal));
      const light = new THREE.RectAreaLight('#ffffff', 1.8, 3.5, 1);
      light.position.set(x, 5.7, 1);
      light.rotation.x = -Math.PI / 2;
      this.floorGroup.add(light);
    }
  }

  private addElevatorBank(floor: FloorDefinition, position: [number, number, number], rotationY: number) {
    const group = new THREE.Group();
    group.position.set(...position);
    group.rotation.y = rotationY;

    const wall = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.18 });
    const metal = new THREE.MeshStandardMaterial({ color: '#b8bec8', roughness: 0.22, metalness: 0.7 });
    const accent = new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.22 });

    group.add(makeBox([5.8, 4.4, 0.38], [0, 2.2, 0], wall));
    [-1.45, 1.45].forEach((x) => {
      group.add(makeBox([1.72, 3.25, 0.12], [x, 1.88, 0.24], metal));
      group.add(makeBox([0.055, 3, 0.14], [x, 1.88, 0.33], wall));
      group.add(makeBox([1.9, 0.1, 0.18], [x, 3.58, 0.34], accent));
    });

    const label = makeTextSprite('LIFT\nACCESS', {
      width: 360,
      height: 170,
      fontSize: 38,
      background: 'rgba(7, 12, 20, 0.84)',
      border: floor.theme.primary
    });
    label.position.set(0, 4.0, 0.34);
    label.scale.set(2.5, 1.18, 1);
    group.add(label);
    this.floorGroup.add(group);
  }

  private addLobbyLounge(position: [number, number, number], seatMaterial: THREE.Material, tableMaterial: THREE.Material) {
    const group = new THREE.Group();
    group.position.set(...position);
    group.add(makeBox([3.6, 0.62, 1.05], [0, 0.45, 0], seatMaterial));
    group.add(makeBox([3.6, 1.15, 0.28], [0, 1.0, -0.54], seatMaterial));
    group.add(makeBox([1.35, 0.36, 1.35], [0, 0.32, 2.0], tableMaterial));
    group.add(makeBox([1.1, 0.05, 1.1], [0, 0.55, 2.0], new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.22, metalness: 0.08 })));
    this.floorGroup.add(group);
  }

  private addBasketballDetails(floor: FloorDefinition) {
    const orange = new THREE.MeshStandardMaterial({ color: '#d86b1f', roughness: 0.62, metalness: 0.08 });
    const white = new THREE.MeshStandardMaterial({ color: '#f8f6f0', roughness: 0.52 });
    const rim = new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.25 });

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 16), orange);
    ball.position.set(-16.4, 0.55, 10.2);
    ball.castShadow = true;
    this.floorGroup.add(ball);

    const backboard = makeBox([1.8, 1.15, 0.08], [16.3, 2.7, 10.7], white);
    this.floorGroup.add(backboard);
    const hoop = makeRingLine(0.36, floor.theme.primary);
    hoop.position.set(16.3, 2.36, 10.08);
    hoop.rotation.x = Math.PI / 2;
    this.floorGroup.add(hoop);
    this.floorGroup.add(makeBox([0.1, 0.72, 0.1], [16.3, 1.6, 10.72], rim));
  }

  private buildTemplate(floor: FloorDefinition) {
    const placements = this.getPlacements(floor);

    floor.modules.forEach((module, index) => {
      const placement = placements[index % placements.length];
      const group = this.createModule(module, floor, placement);
      this.floorGroup.add(group);
    });

    if (floor.template === 'theater') {
      this.addTheaterSeats(floor);
    }

    if (floor.template === 'command' || floor.template === 'department') {
      this.addDataConsoles(floor);
    }
  }

  private getPlacements(floor: FloorDefinition): ModulePlacement[] {
    if (floor.template === 'lobby') {
      return [
        { position: [-10.5, 0, -6.7], rotationY: Math.PI / 5 },
        { position: [-8.6, 0, 2.2], rotationY: Math.PI / 8 },
        { position: [0, 0, -2.4] },
        { position: [10.5, 0, -6.7], rotationY: -Math.PI / 5 },
        { position: [8.8, 0, 3.2], rotationY: -Math.PI / 8 }
      ];
    }

    if (floor.template === 'sponsor') {
      return [
        { position: [-10, 0, -6.5], rotationY: Math.PI / 8 },
        { position: [0, 0, -8.2] },
        { position: [10, 0, -6.5], rotationY: -Math.PI / 8 }
      ];
    }

    if (floor.template === 'theater') {
      return [
        { position: [0, 0, -10.5] },
        { position: [9.5, 0, -2.4], rotationY: -Math.PI / 4 }
      ];
    }

    return [
      { position: [-8.5, 0, -6.8], rotationY: Math.PI / 8 },
      { position: [8.5, 0, -6.8], rotationY: -Math.PI / 8 },
      { position: [0, 0, 1.2] }
    ];
  }

  private createModule(module: RoomModule, floor: FloorDefinition, placement: ModulePlacement) {
    const group = new THREE.Group();
    group.position.set(...placement.position);
    group.rotation.y = placement.rotationY ?? 0;

    switch (module.type) {
      case 'video-wall':
        this.buildVideoWall(group, module, floor);
        break;
      case 'pdf-kiosk':
        this.buildPdfKiosk(group, module, floor);
        break;
      case 'sponsor-booth':
        this.buildSponsorBooth(group, module, floor);
        break;
      case 'dashboard':
        this.buildDashboard(group, module, floor);
        break;
      case 'learning-pod':
        this.buildLearningPod(group, module, floor);
        break;
      case 'office-suite':
        this.buildOfficeSuite(group, module, floor);
        break;
      case 'gallery':
      case 'press-kit':
        this.buildGallery(group, module, floor);
        break;
      case 'marketplace':
        this.buildMarketplace(group, module, floor);
        break;
      case 'reception':
      default:
        this.buildReception(group, module, floor);
        break;
    }

    const hotspotPosition = new THREE.Vector3(placement.position[0], 0.2, placement.position[2] + 1.8);
    this.registerHotspot(module.id, module.title, hotspotPosition, 2.7, this.actionFromModule(module));
    return group;
  }

  private buildVideoWall(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const frame = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.34, metalness: 0.45 });
    const accent = new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.18, roughness: 0.38, metalness: 0.36 });
    group.add(makeBox([7.7, 4.45, 0.38], [0, 2.35, -0.06], frame));
    group.add(makeBox([8.05, 0.16, 0.45], [0, 4.66, 0.08], accent));
    group.add(makeBox([8.05, 0.16, 0.45], [0, 0.04, 0.08], accent));
    group.add(makeBox([0.16, 4.55, 0.45], [-4.05, 2.35, 0.08], accent));
    group.add(makeBox([0.16, 4.55, 0.45], [4.05, 2.35, 0.08], accent));
    group.add(makeBox([0.18, 2.2, 0.18], [-3.4, 0.95, -0.32], frame));
    group.add(makeBox([0.18, 2.2, 0.18], [3.4, 0.95, -0.32], frame));
    const videoMaterial = this.createVideoMaterial(module.asset ?? sharedAssets.videoPlaceholder);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 3.58), videoMaterial);
    screen.position.set(0, 2.38, 0.22);
    group.add(screen);
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 4.78, 0.22]);
    group.add(makeBox([7.8, 0.22, 1.2], [0, 0.55, 0.26], new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.5, metalness: 0.25 })));
  }

  private buildPdfKiosk(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const baseMaterial = new THREE.MeshStandardMaterial({ color: '#161f2c', roughness: 0.55, metalness: 0.2 });
    const glowMaterial = new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.45 });
    group.add(makeBox([1.9, 0.82, 1.45], [0, 0.42, 0], baseMaterial));
    group.add(makeBox([2.8, 0.18, 1.95], [0, 0.92, 0], glowMaterial));
    group.add(makeBox([0.18, 1.35, 0.18], [-0.86, 1.55, -0.16], baseMaterial));
    group.add(makeBox([0.18, 1.35, 0.18], [0.86, 1.55, -0.16], baseMaterial));
    this.addFramedTextPanel(group, 'PDF\nProposal', [0, 2.35, 0.05], [2.25, 1.85], floor.theme.primary);
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 3.9, 0.08]);
  }

  private buildSponsorBooth(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const accent = module.accent ?? floor.theme.primary;
    const panelMaterial = new THREE.MeshStandardMaterial({ color: '#0d1420', roughness: 0.46, metalness: 0.24 });
    const accentMaterial = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.25 });
    group.add(makeBox([5.8, 3.2, 0.32], [0, 2.05, 0], panelMaterial));
    group.add(makeBox([6.25, 0.24, 0.4], [0, 3.8, 0.06], accentMaterial));
    group.add(makeBox([4.2, 1, 1.35], [0, 0.55, 1.15], panelMaterial));
    group.add(makeBox([1.05, 0.75, 0.95], [-1.35, 1.15, 1.15], accentMaterial));
    group.add(makeBox([1.05, 0.75, 0.95], [1.35, 1.15, 1.15], accentMaterial));
    this.addFramedImagePanel(group, module.asset ?? sharedAssets.imagePlaceholder, [0, 2.13, 0.22], [4.8, 2.4], accent);
    this.addModuleLabel(group, module.title, accent, [0, 4.55, 0.15]);
  }

  private buildDashboard(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const dark = new THREE.MeshStandardMaterial({ color: '#07111d', roughness: 0.4, metalness: 0.32 });
    group.add(makeBox([7, 3.8, 0.35], [0, 2.3, 0], dark));
    for (let index = 0; index < 6; index += 1) {
      const x = -2.35 + (index % 3) * 2.35;
      const y = 1.75 + Math.floor(index / 3) * 1.08;
      const metric = makeTextSprite(index % 2 === 0 ? 'DATA\nLIVE' : 'VERIFY\nQUEUE', {
        width: 300,
        height: 180,
        fontSize: 34,
        background: 'rgba(18, 36, 58, 0.9)',
        border: floor.theme.glow
      });
      metric.position.set(x, y, 0.23);
      metric.scale.set(1.55, 0.92, 1);
      group.add(metric);
    }
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 4.65, 0.18]);
  }

  private buildLearningPod(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const accent = new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.42, metalness: 0.25 });
    const desk = new THREE.MeshStandardMaterial({ color: '#111927', roughness: 0.6, metalness: 0.1 });
    group.add(makeCylinder(2.1, 2.1, 0.42, [0, 0.42, 0], desk));
    group.add(makeCylinder(0.42, 0.42, 1.5, [0, 1.25, 0], accent));
    this.addFramedImagePanel(group, module.asset ?? sharedAssets.imagePlaceholder, [0, 2.25, 0.2], [3.4, 2.15], floor.theme.primary);
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 3.82, 0.2]);
    for (let index = 0; index < 5; index += 1) {
      const angle = (Math.PI * 2 * index) / 5;
      group.add(makeBox([0.78, 0.08, 0.48], [Math.cos(angle) * 2.8, 0.86, Math.sin(angle) * 2.8], accent));
    }
  }

  private buildOfficeSuite(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const wood = new THREE.MeshStandardMaterial({ color: '#2b3442', roughness: 0.58, metalness: 0.12 });
    const accent = new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.45, metalness: 0.22 });
    group.add(makeBox([6.2, 2.7, 0.32], [0, 2.1, 0], wood));
    group.add(makeBox([5.2, 0.85, 1.35], [0, 0.75, 1.1], wood));
    group.add(makeBox([0.18, 2.25, 0.14], [-2.45, 2.18, 0.2], accent));
    group.add(makeBox([0.18, 2.25, 0.14], [2.45, 2.18, 0.2], accent));
    const label = makeTextSprite('Program\nAgenda\nReport', {
      width: 420,
      height: 300,
      fontSize: 42,
      background: 'rgba(246, 248, 252, 0.92)',
      color: '#101827',
      border: floor.theme.primary
    });
    label.position.set(0, 2.35, 0.22);
    group.add(label);
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 4.35, 0.2]);
  }

  private buildGallery(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const rail = new THREE.MeshStandardMaterial({ color: '#101724', roughness: 0.5, metalness: 0.25 });
    group.add(makeBox([6.5, 3.2, 0.28], [0, 2.1, 0], rail));
    [-2.1, 0, 2.1].forEach((x) => {
      this.addFramedImagePanel(group, module.asset ?? sharedAssets.imagePlaceholder, [x, 2.12, 0.2], [1.72, 2.1], floor.theme.primary);
    });
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 4.15, 0.18]);
  }

  private buildMarketplace(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const accent = new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.28 });
    const counter = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.52, metalness: 0.18 });
    group.add(makeBox([7, 0.9, 1.6], [0, 0.55, 0], counter));
    [-2.2, 0, 2.2].forEach((x) => {
      group.add(makeBox([1, 0.8, 1], [x, 1.42, 0], accent));
    });
    const sign = makeTextSprite('MERCH\nTICKETS\nVOUCHERS', {
      width: 520,
      height: 320,
      fontSize: 46,
      background: 'rgba(8, 13, 21, 0.9)',
      border: floor.theme.glow
    });
    sign.position.set(0, 2.8, 0.05);
    sign.scale.set(3.55, 2.2, 1);
    group.add(sign);
    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 4.45, 0.1]);
  }

  private buildReception(group: THREE.Group, module: RoomModule, floor: FloorDefinition) {
    const accent = new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.35, metalness: 0.28 });
    const stone = new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 0.38, metalness: 0.06 });
    const dark = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45, metalness: 0.18 });
    const wood = new THREE.MeshStandardMaterial({ color: '#5a302c', roughness: 0.5, metalness: 0.08 });
    const glow = new THREE.MeshStandardMaterial({ color: floor.theme.primary, emissive: floor.theme.primary, emissiveIntensity: 0.24 });

    group.add(makeBox([7.2, 0.9, 1.35], [0, 0.62, 0.65], wood));
    group.add(makeBox([7.6, 0.18, 1.6], [0, 1.12, 0.62], stone));
    group.add(makeBox([6.6, 0.12, 0.2], [0, 1.24, -0.18], glow));
    group.add(makeBox([2.2, 0.72, 0.18], [-2.3, 1.52, 0.02], dark));
    group.add(makeBox([2.2, 0.72, 0.18], [2.3, 1.52, 0.02], dark));
    group.add(makeBox([0.72, 0.48, 0.12], [-2.3, 1.52, 0.15], accent));
    group.add(makeBox([0.72, 0.48, 0.12], [2.3, 1.52, 0.15], accent));

    const backPanel = makeTextSprite('AI CONCIERGE\nINFORMATION DESK', {
      width: 640,
      height: 180,
      fontSize: 42,
      background: 'rgba(7, 12, 20, 0.88)',
      border: floor.theme.primary
    });
    backPanel.position.set(0, 2.85, -0.18);
    backPanel.scale.set(5.2, 1.45, 1);
    group.add(backPanel);

    this.addModuleLabel(group, module.title, floor.theme.glow, [0, 4.05, 0.1]);
  }

  private addTheaterSeats(floor: FloorDefinition) {
    const seat = new THREE.MeshStandardMaterial({ color: '#7d1827', roughness: 0.68 });
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const x = -7.7 + col * 2.2;
        const z = -0.3 + row * 1.75;
        this.floorGroup.add(makeBox([1.35, 0.42, 0.96], [x, 0.42, z], seat));
        this.floorGroup.add(makeBox([1.35, 1.05, 0.18], [x, 0.98, z + 0.46], seat));
      }
    }
    const stage = makeBox([12.5, 0.55, 3], [0, 0.27, -9.2], new THREE.MeshStandardMaterial({ color: floor.theme.primary, roughness: 0.5, metalness: 0.22 }));
    this.floorGroup.add(stage);
  }

  private addDataConsoles(floor: FloorDefinition) {
    const mat = new THREE.MeshStandardMaterial({ color: '#101827', roughness: 0.48, metalness: 0.28 });
    const glow = new THREE.MeshStandardMaterial({ color: floor.theme.glow, emissive: floor.theme.glow, emissiveIntensity: 0.6 });
    [-6, -2, 2, 6].forEach((x) => {
      this.floorGroup.add(makeBox([2.1, 0.75, 1.1], [x, 0.45, 5.4], mat));
      this.floorGroup.add(makeBox([1.8, 0.08, 0.72], [x, 0.88, 5.0], glow));
    });
  }

  private addElevatorPads(current: FloorDefinition) {
    const targetIds = ['main-lobby', 'theater', 'corporate-university', 'media-center', 'sponsor-floor-4', 'command-center', 'executive-office', 'presidential-floor'];
    const targets = targetIds
      .map((id) => floorDefinitions.find((floor) => floor.id === id))
      .filter((floor): floor is FloorDefinition => floor !== undefined && floor.id !== current.id)
      .slice(0, 6);

    const padMaterial = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.24,
      roughness: 0.2,
      metalness: 0.1
    });
    const glowMaterial = new THREE.MeshStandardMaterial({
      color: current.theme.glow,
      emissive: current.theme.glow,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });

    targets.forEach((target, index) => {
      const lobbyMode = current.template === 'lobby';
      const lobbyPositions: Array<[number, number]> = [
        [-17.0, -8.45],
        [-15.45, -8.45],
        [-13.9, -8.45],
        [13.9, -8.45],
        [15.45, -8.45],
        [17.0, -8.45]
      ];
      const [x, z] = lobbyMode ? lobbyPositions[index]! : [-13.5 + index * 5.4, 11.1];
      this.floorGroup.add(makeCylinder(1.15, 1.15, 0.08, [x, 0.05, z], padMaterial));
      this.floorGroup.add(makeCylinder(0.62, 0.62, 0.12, [x, 0.13, z], glowMaterial, 32));
      const label = makeBillboardTextSprite(target.shortLabel, {
        width: 360,
        height: 150,
        fontSize: 42,
        background: 'rgba(8, 13, 21, 0.82)',
        border: current.theme.glow
      });
      label.position.set(x, lobbyMode ? 1.25 : 1.45, z);
      label.scale.set(2.25, 0.95, 1);
      this.floorGroup.add(label);
      this.registerHotspot(`teleport-${target.id}`, `Teleport ke ${target.label}`, new THREE.Vector3(x, 0.2, z), 2.0, {
        kind: 'floor',
        floorId: target.id
      });
    });
  }

  private addFramedImagePanel(group: THREE.Group, asset: string, position: [number, number, number], size: [number, number], accent: string) {
    this.addMediaFrame(group, position, size, accent);
    const texture = new THREE.TextureLoader().load(asset);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), material);
    panel.position.set(...position);
    group.add(panel);
  }

  private addFramedTextPanel(group: THREE.Group, text: string, position: [number, number, number], size: [number, number], accent: string) {
    this.addMediaFrame(group, position, size, accent);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 420;
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Canvas 2D context is not available.');
    }

    context.fillStyle = '#f8fafc';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#c91f37';
    context.fillRect(0, 0, canvas.width, 72);
    context.fillStyle = '#111827';
    context.font = '800 64px Inter, Arial, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    const lines = text.split('\n');
    lines.forEach((line, index) => {
      context.fillText(line, canvas.width / 2, 190 + index * 76);
    });

    context.fillStyle = '#4b5563';
    context.font = '700 26px Inter, Arial, sans-serif';
    context.fillText('Tap / Press E to open', canvas.width / 2, 342);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map: texture });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), material);
    panel.position.set(...position);
    group.add(panel);
  }

  private addMediaFrame(group: THREE.Group, position: [number, number, number], size: [number, number], accent: string) {
    const [x, y, z] = position;
    const [width, height] = size;
    const backMaterial = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.45, metalness: 0.32 });
    const frameMaterial = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.18, roughness: 0.36, metalness: 0.35 });
    const innerShadow = new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.72, metalness: 0.16 });

    group.add(makeBox([width + 0.52, height + 0.52, 0.18], [x, y, z - 0.12], backMaterial));
    group.add(makeBox([width + 0.22, height + 0.22, 0.08], [x, y, z - 0.025], innerShadow));
    group.add(makeBox([width + 0.68, 0.16, 0.28], [x, y + height / 2 + 0.22, z], frameMaterial));
    group.add(makeBox([width + 0.68, 0.16, 0.28], [x, y - height / 2 - 0.22, z], frameMaterial));
    group.add(makeBox([0.16, height + 0.68, 0.28], [x - width / 2 - 0.22, y, z], frameMaterial));
    group.add(makeBox([0.16, height + 0.68, 0.28], [x + width / 2 + 0.22, y, z], frameMaterial));
  }

  private addModuleLabel(group: THREE.Group, text: string, accent: string, position: [number, number, number]) {
    const label = makeTextSprite(text, {
      width: 560,
      height: 150,
      fontSize: 38,
      background: 'rgba(7, 12, 20, 0.86)',
      border: accent
    });
    label.position.set(...position);
    label.scale.set(4.15, 1.15, 1);
    group.add(label);
  }

  private createVideoMaterial(asset: string) {
    const video = document.createElement('video');
    video.src = asset;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    this.mediaElements.push(video);
    void video.play().catch(() => undefined);
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  }

  private registerHotspot(id: string, title: string, position: THREE.Vector3, radius: number, action: HotspotAction) {
    this.hotspots.push({ id, title, position, radius, action });
  }

  private actionFromModule(module: RoomModule): HotspotAction {
    if (module.action === 'open-pdf') {
      return {
        kind: 'pdf',
        asset: module.asset ?? sharedAssets.proposalPdf,
        module
      };
    }

    return {
      kind: 'info',
      module
    };
  }

  private activateModule(module: RoomModule) {
    this.activateHotspot({
      id: module.id,
      title: module.title,
      position: new THREE.Vector3(),
      radius: 0,
      action: this.actionFromModule(module)
    });
  }

  private activateHotspot(hotspot?: Hotspot) {
    if (!hotspot) {
      return;
    }

    if (hotspot.action.kind === 'floor' && hotspot.action.floorId) {
      this.loadFloor(hotspot.action.floorId);
      return;
    }

    if (hotspot.action.kind === 'pdf') {
      this.showPdf(hotspot.action.asset ?? sharedAssets.proposalPdf, hotspot.action.module?.title ?? 'Proposal PDF');
      return;
    }

    if (hotspot.action.module) {
      this.showInfo(hotspot.action.module);
    }
  }

  private showInfo(module: RoomModule) {
    this.modal.hidden = false;
    this.modal.innerHTML = `
      <article class="modal-card">
        <button class="modal-close" type="button" aria-label="Close">×</button>
        <p class="eyebrow">POC Placeholder</p>
        <h2>${module.title}</h2>
        <p>${module.subtitle}</p>
        <div class="modal-placeholder">
          <strong>Future content slot</strong>
          <span>Area ini bisa diisi video, form lead, katalog produk, press kit, dashboard, chatbot, atau integrasi CMS.</span>
        </div>
      </article>
    `;
  }

  private showPdf(asset: string, title: string) {
    this.modal.hidden = false;
    this.modal.innerHTML = `
      <article class="modal-card modal-card--wide">
        <button class="modal-close" type="button" aria-label="Close">×</button>
        <p class="eyebrow">Document Kiosk</p>
        <h2>${title}</h2>
        <iframe class="pdf-frame" src="${asset}" title="${title}"></iframe>
      </article>
    `;
  }

  private closeModal() {
    this.modal.hidden = true;
    this.modal.innerHTML = '';
  }

  private isTouchInput() {
    return window.matchMedia('(pointer: coarse)').matches;
  }

  private getDefaultPrompt() {
    return this.isTouchInput()
      ? 'Drag joystick to walk. Swipe the scene to look around.'
      : 'Click Explore, then move with WASD.';
  }

  private getWalkingPrompt() {
    return this.isTouchInput()
      ? 'Drag joystick to walk. Tap Interact near glowing pads or kiosks.'
      : 'WASD to walk. Press E near glowing pads or kiosks.';
  }

  private handleMouseMove(event: MouseEvent) {
    if (document.pointerLockElement !== this.renderer.domElement) {
      return;
    }

    this.yaw -= event.movementX * 0.0022;
    this.pitch -= event.movementY * 0.0018;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.9, 0.78);
    this.applyCameraRotation();
  }

  private startJoystick(event: PointerEvent) {
    event.preventDefault();
    this.joystickPointerId = event.pointerId;
    this.joystick.setPointerCapture(event.pointerId);
    this.updateJoystick(event);
  }

  private updateJoystick(event: PointerEvent) {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }

    const rect = this.joystick.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxDistance = rect.width * 0.34;
    const rawX = event.clientX - centerX;
    const rawY = event.clientY - centerY;
    const distance = Math.min(Math.hypot(rawX, rawY), maxDistance);
    const angle = Math.atan2(rawY, rawX);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;

    this.joystickVector.set(x / maxDistance, y / maxDistance);
    this.joystickThumb.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  }

  private endJoystick(event: PointerEvent) {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }

    this.joystickPointerId = undefined;
    this.joystickVector.set(0, 0);
    this.joystickThumb.style.transform = 'translate(-50%, -50%)';
  }

  private startTouchLook(event: PointerEvent) {
    if (event.pointerType === 'mouse' || this.modal.hidden === false || event.target !== this.renderer.domElement) {
      return;
    }

    this.lookPointerId = event.pointerId;
    this.lastLookX = event.clientX;
    this.lastLookY = event.clientY;
    this.renderer.domElement.setPointerCapture(event.pointerId);
  }

  private updateTouchLook(event: PointerEvent) {
    if (event.pointerId !== this.lookPointerId) {
      return;
    }

    const deltaX = event.clientX - this.lastLookX;
    const deltaY = event.clientY - this.lastLookY;
    this.lastLookX = event.clientX;
    this.lastLookY = event.clientY;
    this.yaw -= deltaX * 0.004;
    this.pitch -= deltaY * 0.0032;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.9, 0.78);
    this.applyCameraRotation();
  }

  private endTouchLook(event: PointerEvent) {
    if (event.pointerId === this.lookPointerId) {
      this.lookPointerId = undefined;
    }
  }

  private applyCameraRotation() {
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private updatePlayer(delta: number) {
    const direction = new THREE.Vector3();
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    if (this.keys.has('KeyW')) direction.add(forward);
    if (this.keys.has('KeyS')) direction.sub(forward);
    if (this.keys.has('KeyD')) direction.add(right);
    if (this.keys.has('KeyA')) direction.sub(right);
    if (Math.abs(this.joystickVector.y) > 0.08) direction.addScaledVector(forward, -this.joystickVector.y);
    if (Math.abs(this.joystickVector.x) > 0.08) direction.addScaledVector(right, this.joystickVector.x);

    if (direction.lengthSq() > 0) {
      direction.normalize();
      const analogSpeed = this.joystickVector.length() > 0.08 ? THREE.MathUtils.clamp(this.joystickVector.length(), 0.35, 1) : 1;
      const speed = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 7.2 : 4.2) * analogSpeed;
      this.camera.position.addScaledVector(direction, speed * delta);
      this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -WORLD_LIMIT_X, WORLD_LIMIT_X);
      this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -WORLD_LIMIT_Z, WORLD_LIMIT_Z);
      this.camera.position.y = PLAYER_HEIGHT;
    }
  }

  private updateHotspotPrompt() {
    let nearest: Hotspot | undefined;
    let nearestDistance = Number.POSITIVE_INFINITY;
    const player = this.camera.position;

    this.hotspots.forEach((hotspot) => {
      const distance = player.distanceTo(hotspot.position);
      if (distance < hotspot.radius && distance < nearestDistance) {
        nearest = hotspot;
        nearestDistance = distance;
      }
    });

    this.nearestHotspot = nearest;
    if (nearest) {
      this.prompt.textContent = `Press E: ${nearest.title}`;
    } else if (document.pointerLockElement === this.renderer.domElement || this.isTouchInput()) {
      this.prompt.textContent = this.getWalkingPrompt();
    }
  }

  private animate = () => {
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.updatePlayer(delta);
    this.updateHotspotPrompt();
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = window.requestAnimationFrame(this.animate);
  };

  destroy() {
    window.cancelAnimationFrame(this.animationFrame);
    this.mediaElements.forEach((video) => video.pause());
    this.renderer.dispose();
  }
}
