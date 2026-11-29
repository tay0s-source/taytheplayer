import data from '../data/stages.json';
import type { StageData } from '../data/types';

export const stages = data as StageData[];
export const roomStages = stages.filter((stage) => !stage.reach);
export const stageIds = roomStages.map((stage) => stage.id);
export const finalOrder = stages.length;
