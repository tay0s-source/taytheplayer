export interface DateData {
  title: string;
  instructions: string;
  mode: 'beat' | 'sequence' | 'trace' | 'still' | 'volume';
  beats?: string[];
  period?: number;
  goal?: number;
  pattern?: number[];
  cueDeadline?: number;
  slider?: string;
}

export const dates: Record<string, DateData> = {
  stage1: { title: 'Stir with Jasmine', instructions: 'Stir as the timer hits the gold mark. Keep an eye on the door.', mode: 'beat', beats: ['Stir'], period: 1200 },
  stage2: { title: 'Spot Bianca', instructions: 'Call each rep on the beat.', mode: 'beat', beats: ['Count the rep'], period: 840, goal: 6 },
  stage3: { title: 'Wax the surfboard', instructions: 'Hold the pointer and trace the lit points in order.', mode: 'trace', goal: 5 },
  stage4: { title: 'Sit for a portrait', instructions: 'Hold the pose for four seconds. Any movement spoils the sketch.', mode: 'still' },
  stage5: { title: 'Piano duet with Naomi', instructions: 'Play the highlighted key.', mode: 'sequence', beats: ['Low C', 'High G'], pattern: [0, 0, 1, 0] },
  stage6: { title: 'Read aloud with Imani', instructions: 'Keep your reading voice inside the gold zone as it moves.', mode: 'volume' },
  stage7: { title: 'Crossfade with Lena', instructions: 'Slide into the gold zone to blend the next track.', mode: 'volume', goal: 5, slider: 'Crossfade' },
  stage8: { title: 'Salsa steps with Valentina', instructions: 'Step on the downbeat. Rico hears the misses.', mode: 'beat', beats: ['Step'], period: 1000, goal: 6 },
  stage9: { title: 'Plate Simone’s dish', instructions: 'Add the garnish she calls out.', mode: 'sequence', beats: ['Basil', 'Lemon'] },
  stage10: { title: 'Aaliyah’s first-aid demo', instructions: 'Follow her instructions to treat a very dramatic pillow.', mode: 'sequence', beats: ['Ice pack', 'Reassure pillow'], pattern: [1, 0, 1, 1, 0], goal: 5 },
  stage11: { title: 'Co-op with Mei', instructions: 'Cover the lane Mei calls before the next wave.', mode: 'sequence', beats: ['Left lane', 'Right lane'], pattern: [1, 0, 0, 1, 0, 1], cueDeadline: 1500, goal: 6 },
  stage12: { title: 'Rehearse Destiny’s speech', instructions: 'Pause on cue. The podium is a plant.', mode: 'beat', beats: ['Pause for applause'], period: 1450, goal: 5 },
};
