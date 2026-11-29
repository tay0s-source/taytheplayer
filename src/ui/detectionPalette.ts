import type { Level } from '../systems/detection';
import { settings } from '../systems/settings';

const accessible: Record<Level, number> = { calm: 0x66b9ff, suspicious: 0xffa04d, alert: 0xd5a2ff };
export const detectionColor = (level: Level, standard: number) => settings.colorblind ? accessible[level] : standard;
