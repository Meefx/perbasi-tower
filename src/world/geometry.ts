import * as THREE from 'three';

export function makeBox(
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeCylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  position: [number, number, number],
  material: THREE.Material,
  segments = 40
) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeTextSprite(
  text: string,
  options: {
    width?: number;
    height?: number;
    fontSize?: number;
    color?: string;
    background?: string;
    border?: string;
    align?: CanvasTextAlign;
  } = {}
) {
  const width = options.width ?? 640;
  const height = options.height ?? 220;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas 2D context is not available.');
  }

  context.fillStyle = options.background ?? 'rgba(12, 18, 28, 0.86)';
  roundRect(context, 0, 0, width, height, 30);
  context.fill();

  if (options.border) {
    context.strokeStyle = options.border;
    context.lineWidth = 8;
    roundRect(context, 8, 8, width - 16, height - 16, 24);
    context.stroke();
  }

  context.fillStyle = options.color ?? '#ffffff';
  context.textAlign = options.align ?? 'center';
  context.textBaseline = 'middle';
  context.font = `700 ${options.fontSize ?? 48}px Inter, Arial, sans-serif`;

  const lines = wrapText(context, text, width - 80);
  const lineHeight = (options.fontSize ?? 48) * 1.18;
  const totalHeight = (lines.length - 1) * lineHeight;

  lines.forEach((line, index) => {
    context.fillText(line, width / 2, height / 2 - totalHeight / 2 + index * lineHeight);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  panel.scale.set(width / 110, height / 110, 1);
  return panel;
}

export function makeBillboardTextSprite(
  text: string,
  options: {
    width?: number;
    height?: number;
    fontSize?: number;
    color?: string;
    background?: string;
    border?: string;
    align?: CanvasTextAlign;
  } = {}
) {
  const width = options.width ?? 640;
  const height = options.height ?? 220;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas 2D context is not available.');
  }

  context.fillStyle = options.background ?? 'rgba(12, 18, 28, 0.86)';
  roundRect(context, 0, 0, width, height, 30);
  context.fill();

  if (options.border) {
    context.strokeStyle = options.border;
    context.lineWidth = 8;
    roundRect(context, 8, 8, width - 16, height - 16, 24);
    context.stroke();
  }

  context.fillStyle = options.color ?? '#ffffff';
  context.textAlign = options.align ?? 'center';
  context.textBaseline = 'middle';
  context.font = `700 ${options.fontSize ?? 48}px Inter, Arial, sans-serif`;

  const lines = wrapText(context, text, width - 80);
  const lineHeight = (options.fontSize ?? 48) * 1.18;
  const totalHeight = (lines.length - 1) * lineHeight;

  lines.forEach((line, index) => {
    context.fillText(line, width / 2, height / 2 - totalHeight / 2 + index * lineHeight);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(width / 110, height / 110, 1);
  return sprite;
}

export function makeRingLine(radius: number, color: string) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2);
  const points = curve.getPoints(96).map((point) => new THREE.Vector3(point.x, 0.018, point.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.72 });
  return new THREE.LineLoop(geometry, material);
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });

  if (current) {
    lines.push(current);
  }

  return lines.slice(0, 3);
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}
