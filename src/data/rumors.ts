import type { GossipKind } from '../systems/campaignExtras';

export const roomRumors: Record<GossipKind, string> = {
  clean: 'I heard you know how to leave quietly.',
  alerts: 'Somebody said you turned an evening into a building-wide announcement.',
  escapes: 'Is the story about the dive true?',
  evidence: 'You might want to check you still have both shoes when you leave.',
  lies: 'I heard your last cover story needed footnotes.',
  ally: 'Steve said you make a decent wingman.',
  sabotage: 'Steve says hello. Well, his hair says hello.',
};

export const ryannaRumor = (trust: number) => trust > 0
  ? 'People say you’ve been looking out for them. I’d like to hear your version.'
  : trust < 0 ? 'I’ve heard a few versions of your nights out. I’d like the one that actually happened.' : '';
