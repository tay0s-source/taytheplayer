import type { StageData, Convo } from './types';
import type { DateData } from './dates';
import { stages } from '../systems/campaign';

const source = stages[0];
const replies = [
  { text: 'I’m here to listen.', charm: 8 },
  { text: 'Let me tell you about my socks instead.', charm: -3 },
];
export const practiceConvos: Convo[] = [
  { id: 'practice-line', start: 'a', nodes: {
    a: { text: 'Okay, pretend I’m on the date. Do you have my attention?', choices: replies.map((choice) => ({ ...choice, next: 'b' })) },
    b: { text: 'I once walked into a glass door twice in one day.', choices: [
      { text: 'Now that’s what I call transparency.', charm: 10, tone: 'funny', next: 'c' },
      { text: 'Sounds like a you problem.', charm: -3, next: 'c' },
    ] },
    c: { text: 'Want to know how I got out of it?', choices: replies.map((choice) => ({ ...choice, next: null })) },
  } },
];

export const practiceDate: DateData = {
  title: 'Practice a date activity', mode: 'sequence', beats: ['Cream', 'Sugar'], pattern: [0, 1, 0], goal: 3,
  instructions: 'Match the ingredient Dre calls for.',
};

export function practiceStage(lesson: number): StageData {
  const kevin = lesson === 9 ? 'Kevin' : 'Cardboard Kevin';
  const starts = [
    { x: 133, y: 436 }, { x: 178, y: 388 }, { x: 154, y: 363 }, { x: 154, y: 411 }, { x: 183, y: 374 },
    { x: 262, y: 140 }, { x: 404, y: 417 }, { x: 456, y: 395 }, { x: 515, y: 392 }, { x: 686, y: 354 },
  ];
  return {
    id: 'stage0', order: 0, name: 'Practice Night', theme: 'apartment', weather: 'clear', time: 'night',
    story: 'Dre lends Tay the keys to his practice apartment.',
    parTime: 60, distractions: 3, datePhase: lesson === 4 ? 1 : lesson === 9 ? 12 : 3600,
    arrivalCues: lesson === 4 ? [{ before: 28, kind: 'text', text: 'Practice warning · Kevin’s heading home.' }] : [],
    husband: { ...source.husband, name: kevin, personality: 'Practice partner. Patient about deliveries.',
      spawn: { x: 727, y: 338 }, patrol: [{ x: 686, y: 332 }, { x: 612, y: 333 }, { x: 676, y: 344 }],
      routines: [], speed: lesson === 8 ? 43 : lesson === 9 ? 56 : 32, coneRange: 208, checkEvery: 75,
      sightFactor: lesson === 9 ? 0.53 : lesson >= 7 ? 0.7 : 0,
    },
    woman: { ...source.woman, name: 'Dre', personality: 'Coach, mug owner and very patient friend.', x: 179, y: 322 },
    room: {
      width: 800, height: 522, wall: 28, floor: source.room.floor, spawn: starts[lesson] ?? starts[0],
      furniture: [
        { type: 'couch', x: 364, y: 242, w: 116, h: 52 }, { type: 'lamp', x: 388, y: 447, w: 24, h: 26 },
        { type: 'bed', x: 182, y: 49, w: 110, h: 71 }, { type: 'wall', x: 527, y: 27, w: 26, h: 268 },
        { type: 'wall', x: 527, y: 413, w: 26, h: 82 },
      ],
      creaky: [{ x: 287, y: 366, w: 74, h: 93 }],
      hidingSpots: [{ id: 'blanket', type: 'bed', label: 'Practice nook', x: 257, y: 144, security: 4, enterMs: 370, exitMs: 310, maxUses: 3 }],
      doors: [{ id: 'practice', x: 540, y: 354, width: 118, orientation: 'vertical', startOpen: true, creaky: false }],
      exits: [{ id: 'front', label: 'Front Door', type: 'door', x: 748, y: 365 }, { id: 'back', label: 'Back Window', type: 'window', x: 46, y: 418 }],
    },
    tasks: [{ id: 'mug', label: 'mug', icon: '☕', x: 340, y: 433, charm: 12 }],
    ally: source.ally && { ...source.ally, patience: 78, distract: { x: 283, y: 391 }, doorway: { x: 540, y: 354 } },
    evidence: lesson === 4 ? [{ kind: 'glass', trigger: 'start', x: 315, y: 399 }] : [],
    props: lesson === 4 || lesson === 7 ? [{ kind: 'pizza', x: lesson === 4 ? 422 : 463, y: 404 }] : [],
    timeline: [{ kind: 'arrival', seconds: 4, point: { x: 650, y: 353 } }, { kind: 'patrol', seconds: 24 }],
  };
}
