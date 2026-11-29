export const skillTree = {
  smooth: { label: 'Smooth', tiers: [
    { name: 'Silver Tongue', cost: 1, detail: '15% more charm from replies and favors' },
    { name: 'Straight Face', cost: 2, detail: 'Bluff odds rise by 12 percentage points' },
    { name: 'Take Two', cost: 3, detail: 'Redo one dialogue choice per stage' },
    { name: 'Sweet Talk', cost: 4, detail: '25% more charm from cuddling' },
  ] },
  shadow: { label: 'Shadow', tiers: [
    { name: 'Deep Breath', cost: 1, detail: '25% more time to react and release' },
    { name: 'Soft Shoes', cost: 2, detail: '25% less footstep and landing noise' },
    { name: 'Slip Away', cost: 3, detail: 'Enter hiding spots 25% faster' },
    { name: 'Spare Shoe', cost: 4, detail: 'Start with one extra distraction' },
  ] },
  escape: { label: 'Escape', tiers: [
    { name: 'Loose Grip', cost: 1, detail: '25% more power per escape press' },
    { name: 'Window Seat', cost: 2, detail: '25% wider dive timing window' },
    { name: 'One More Thing', cost: 3, detail: 'Retry a failed bluff once per stage' },
    { name: 'Quick Reset', cost: 4, detail: 'Recover from escapes 25% faster' },
  ] },
} as const;

export type SkillBranch = keyof typeof skillTree;
export type SkillRanks = Record<SkillBranch, number>;
export const branches = Object.keys(skillTree) as SkillBranch[];
export const defaultRanks = (): SkillRanks => ({ smooth: 0, shadow: 0, escape: 0 });
export const earnedSkillPoints = (lifetimeStyle: number) => Math.floor(Math.max(0, lifetimeStyle) / 150);
export const spentSkillPoints = (ranks: SkillRanks) => branches.reduce((total, branch) =>
  total + skillTree[branch].tiers.slice(0, ranks[branch]).reduce((sum, tier) => sum + tier.cost, 0), 0);

export function buySkill(ranks: SkillRanks, lifetimeStyle: number, branch: SkillBranch): SkillRanks {
  const next = skillTree[branch].tiers[ranks[branch]];
  if (!next || next.cost > earnedSkillPoints(lifetimeStyle) - spentSkillPoints(ranks)) return ranks;
  return { ...ranks, [branch]: ranks[branch] + 1 };
}

export function skillEffects(r: SkillRanks) {
  return {
    charm: r.smooth >= 1 ? 1.15 : 1, bluffBonus: r.smooth >= 2 ? 0.12 : 0,
    rerolls: r.smooth >= 3 ? 1 : 0, cuddle: r.smooth >= 4 ? 1.25 : 1,
    breath: r.shadow >= 1 ? 1.25 : 1, noise: r.shadow >= 2 ? 0.75 : 1,
    hideTime: r.shadow >= 3 ? 0.75 : 1, throws: r.shadow >= 4 ? 1 : 0,
    mash: r.escape >= 1 ? 1.25 : 1, dive: r.escape >= 2 ? 1.25 : 1,
    bluffRetry: r.escape >= 3, recovery: r.escape >= 4 ? 0.75 : 1,
  };
}
