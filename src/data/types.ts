import type { HusbandLook, WomanLook } from '../ui/characterArt';
import type { RoomTheme } from '../ui/roomArt';
import type { Rect, Vec } from '../systems/detection';
import type { Challenge } from '../systems/challenges';
import type { RoomEvent } from '../systems/events';
import type { Weather, TimeOfDay } from '../systems/weather';
import type { Voice } from '../systems/audio';
import type { AllyData } from '../systems/ally';
import type { EvidenceData } from '../systems/evidence';
import type { PropData } from '../systems/socialStealth';
import type { Opportunity, Phase } from '../systems/timeline';
import type { ArrivalData } from '../systems/arrival';
import type { DoorData } from '../systems/doors';
import type { NightVariant, Tone } from '../systems/campaignExtras';

export interface Furniture extends Rect { type: string }

export interface SpotData {
  id: string;
  type: string;
  label: string;
  /** Where Tay stands to use it. */
  x: number; y: number;
  security: number; // 1-5
  enterMs: number;
  exitMs: number;
  /** Uses before the husband gets wise to it. */
  maxUses: number;
}

export type RoutineData = { ms: number } & (
  | { kind: 'couch'; point: Vec; facing: Vec }
  | { kind: 'dinner'; point: Vec; facing: Vec }
  | { kind: 'pushups'; point: Vec }
  | { kind: 'phone'; point: Vec; lines: string[] }
  | { kind: 'bathroom'; point: Vec }
  | { kind: 'flashlight' }
);

export interface HusbandData {
  voice?: Voice;
  look?: HusbandLook;
  name: string;
  personality: string;
  speed: number;
  coneRange: number;
  coneAngle: number; // degrees, full width
  hearing: number;
  paranoia: number; // 0..1
  checkEvery: number; // seconds between random spot checks
  searchMs: number;
  escortOf?: string;
  reportsTo?: string;
  sightFactor?: number;
  spawn: Vec;
  patrol: Vec[];
  routines?: RoutineData[];
}

export interface ExitData { id: string; type: string; label: string; x: number; y: number }

export interface RoomData {
  width: number; height: number; wall: number; floor: string;
  spawn: Vec;
  furniture: Furniture[];
  hidingSpots: SpotData[];
  creaky: Rect[];
  exits: ExitData[];
  doors: DoorData[];
}

export interface WomanData { voice?: Voice; look?: WomanLook; name: string; personality: string; x: number; y: number; color: string }
export interface TaskData { id: string; label: string; icon?: string; x: number; y: number; charm: number }

export interface StageData extends ArrivalData {
  weather?: Weather;
  time?: TimeOfDay;
  theme?: RoomTheme;
  id: string;
  name: string;
  order: number;
  parTime: number;
  distractions: number;
  story: string;
  storyPanels?: string[];
  events?: RoomEvent[];
  challenges?: Challenge[];
  ally?: AllyData;
  evidence?: EvidenceData[];
  props?: PropData[];
  timeline?: Phase[];
  opportunities?: Opportunity[];
  /** Final-stage stealth: no charm, just reach the woman / an exit. */
  reach?: boolean;
  room: RoomData;
  husband: HusbandData;
  husbands?: HusbandData[];
  twist?: 'salsa' | 'kitchen' | 'drill' | 'stream' | 'detail';
  rival?: boolean;
  night2?: NightVariant;
  woman: WomanData;
  tasks: TaskData[];
}

export interface Choice { text: string; charm: number; next: string | null; noise?: number; minigame?: 'dance'; tone?: Tone; pose?: 'spoon' | 'face'; lightsOut?: boolean }
export interface DialogueNode { text: string; choices: Choice[]; task?: string }
export interface Convo { id: string; start: string; nodes: Record<string, DialogueNode> }

export interface PillowTalk {
  turns: { prompt: string; replies: string[] }[];
  cutaway: string;
}
