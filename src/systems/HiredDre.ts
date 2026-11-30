import type { Dre } from '../entities/Dre';
import type { Husband } from '../entities/Husband';
import type { NightRoom } from './NightRoom';
import type { NavGrid } from './pathfinding';
import { dist, type Vec } from './detection';
import { normalize } from './movement';
import { wingmanDecision, wingmanTargets, type DreCommand, type DreUpgrade } from './wingmanAI';

export class HiredDre {
  readonly report;
  command?: DreCommand;
  private readyAt = 0;
  private nextPlan = 0;
  private tidyPhase?: number;
  private tidied = 0;
  private stepAt = 0;
  private path: Vec[] = [];

  constructor(fee: number, readonly upgrades: readonly DreUpgrade[]) { this.report = { fee, assists: 0, saves: 0 }; }

  update(now: number, dre: Dre, husband: Husband, tay: Vec, night: NightRoom, nav: NavGrid, atDate: boolean,
    ring: Vec, followDoor: (destination: Vec) => void, assisted: (line: string) => void) {
    if (this.command === 'home') { dre.bail(); return; }
    if (now >= this.nextPlan) {
      this.nextPlan = now + 375;
      if (night.currentPhaseIndex !== this.tidyPhase) {
        this.tidyPhase = night.currentPhaseIndex;
        this.tidied = 0;
      }
      const action = wingmanDecision({
        command: this.command, ready: now >= this.readyAt, home: !husband.offMap,
        danger: dist(tay, husband) < 325 && husband.meter >= 19, searching: husband.searchingSpot,
        bedroom: night.currentPhase?.kind === 'check', date: atDate, safe: true,
        canTidy: this.tidied < (this.upgrades.includes('tidy') ? 2 : 1) && night.mapEvidence.some((clue) => dist(dre, clue) < 85),
      });
      if (action === 'tidy' && night.tidyForDre(dre)) {
        this.tidied++;
        this.report.assists++;
        assisted('Dre tidied a clue.');
      }
      if (action === 'knock' || action === 'sneeze' || action === 'stall') {
        const succeeded = action === 'stall' ? husband.smallTalk(dre, this.upgrades.includes('talk') ? 4900 : 3000) : husband.wingmanDistract(action === 'knock' ? ring : dre);
        if (succeeded) {
          this.readyAt = now + 12_000;
          this.report.assists++;
          this.report.saves++;
          this.command = undefined;
          assisted(action === 'knock' ? 'Dre rang the doorbell.' : action === 'sneeze' ? 'Dre faked a sneeze.' : 'Dre started some small talk.');
        }
      }
      if (action === 'wait') this.path = [];
      else {
        const target = wingmanTargets(tay).filter((point) => nav.isFree(...nav.cellOf(point)) && !husband.canSee(point))
          .sort((a, b) => dist(a, dre) - dist(b, dre))[0];
        this.path = target && dist(target, dre) > 28 ? nav.findPath(dre, target) ?? [] : [];
      }
    }
    while (this.path.length && dist(dre, this.path[0]) < 15) this.path.shift();
    const next = this.path[0];
    if (next && !husband.canSee(next)) {
      followDoor(next);
      const [dx, dy] = normalize(next.x - dre.x, next.y - dre.y);
      dre.move(dx, dy);
      if (!this.upgrades.includes('feet') && now >= this.stepAt) {
        this.stepAt = now + 900;
        husband.hearNoise(dre, 24);
      }
    } else dre.move(0, 0);
  }
}
