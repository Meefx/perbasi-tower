import type * as THREE from 'three';
import type { RoomModule } from '../data/floors';

export type HotspotAction = {
  kind: 'floor' | 'pdf' | 'info';
  floorId?: string;
  asset?: string;
  module?: RoomModule;
};

export type Hotspot = {
  id: string;
  title: string;
  position: THREE.Vector3;
  radius: number;
  action: HotspotAction;
};
