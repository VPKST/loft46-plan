import type { StudioCamera } from './cameraLink';

export type Kind = 'table' | 'chair' | 'armchair' | 'sofa' | 'sideboard' | 'desk' | 'lamp' | 'floorlamp' | 'cushion' | 'skirt' | 'panel' | 'hooks' | 'shoerack' | 'mat' | 'mirror' | 'cabinet' | 'screen' | 'shelf' | 'side' | 'plant' | 'blind' | 'kettle' | 'microwave' | 'setting' | 'tray' | 'stool' | 'wardrobe' | 'mug' | 'bowl' | 'walllamp' | 'toekick' | 'fixture' | 'glass' | 'pitcher' | 'napkins';
export interface Piece {
  id: string; name: string; kind: Kind; width: number; depth: number; height: number;
  tone: string; frame?: string; form?: string; lengthOpen?: number; seatHeight?: number;
  note?: string; lumens?: number; kelvin?: number; watts?: number; available?: number;
}
export interface TableSpot {
  x: number; y: number; angle: 0 | 90; model: string;
  // Counts on local –depth and +depth edges, then a chair at –width and +width.
  sides: [number, number]; ends: [boolean, boolean]; bench?: 'minus' | 'plus';
  openSides?: [number, number]; openEnds?: [boolean, boolean];
}
export type Niche = 'lounge' | 'buffet' | 'portrait' | 'work';
export interface Layout {
  id: string; name: string; use: string; text: string; tables: TableSpot[];
  niche: Niche; entry: 'vertical' | 'horizontal' | 'niche'; hallLamp?: string; chair?: string;
}
export type TreePaint = 'full' | 'crowns' | 'plain';
export interface Config {
  layout: string; angle: string; mode: 'photo' | '3d' | 'plan'; evening: boolean;
  trees?:TreePaint; heatGuards?:boolean; nicheGrille?:boolean;
  extended: boolean; shaded?: boolean; entryGuests?: boolean; niche?: Niche; camera?:StudioCamera; changes: Record<string, string>;
}
export interface Placement { hidden?: boolean; key: string; name: string; piece: Piece; x: number; y: number; angle: number; elevation: number; role: string; table?: number; choiceKey?: string; options?: string[]; pullX?: number; pullY?: number }
export interface Rect { x: number; y: number; w: number; h: number; id?: string }
export interface Seating { x: number; y: number; table: number; bench: boolean }
export interface Shot { id: string; name: string; source: string; position: [number,number,number]; target: [number,number,number]; fov: number; roll?: number; aspect?: number; shift?: [number,number] }
