export const practiceLessons = [
  { name: 'Move quietly', goals: [
    ['walk', 'Walk', 'Move with WASD or arrows.', 'Move the left stick.', 'Drag the movement stick.'],
    ['sneak', 'Sneak', 'Hold C while moving.', 'Hold LT while moving.', 'Tap Sneak, then move.'],
    ['run', 'Run', 'Hold Shift while moving and watch the noise ripple.', 'Hold RT while moving and watch the noise ripple.', 'Tap Run, then move. Watch the noise ripple.'],
  ], line: 'Walk first. This building charges extra for dramatic footsteps.' },
  { name: 'Talk, charm and combo', goals: [
    ['talk', 'Start a conversation', 'Get close and press {use}.', 'Get close and press A.', 'Get close and tap Talk.'],
    ['combo', 'Build a charm combo', 'Pick three kind or funny replies in a row.', 'Use D-pad and A for three good replies.', 'Tap three kind or funny replies in a row.'],
  ], line: 'A good line gets a smile. A few good lines get you past “so, how’s work?”' },
  { name: 'Do something together', goals: [
    ['task', 'Return the mug', 'Pick up the mug with {use}. Bring it back to Dre.', 'Use A to pick up and return the mug.', 'Tap Pick up at the mug. Take it back and tap Give.'],
    ['date', 'Finish the date activity', 'Stand near Dre, press T and match his cues with 1 and 2.', 'Near Dre, press X. Answer the cues with A and X.', 'Tap the date activity. Tap the matching cues.'],
  ], line: 'Acts of service. Today that service is locating a mug three feet from a sink.' },
  { name: 'Ask for cover', goals: [
    ['cover', 'Spend patience to block a door', 'Press {ally}, then choose Block the door.', 'Press RB, then pick Block the door.', 'Open More → Ask her and choose Block the door.'],
  ], line: 'See that patience meter? Favors cost a little. Good conversation gives you more room.' },
  { name: 'Get ready for company', goals: [
    ['stall', 'Send a stall text', 'Watch the warning chip. Press {ally}, then Stall him.', 'Watch the warning chip. Press RB, then choose Stall him.', 'Watch the warning. Tap More → Ask her → Stall him.'],
    ['tidy', 'Tidy the evidence', 'Find the spare glass and hold still after pressing {use}.', 'Find the spare glass, press A, and hold still.', 'Tap Tidy by the spare glass. Wait for the cleanup.'],
    ['prop', 'Grab a disguise', 'Pick up the delivery bag with {use}.', 'Use A at the delivery bag.', 'Tap Pick up at the delivery bag.'],
  ], line: 'A warning buys time. Spend it on a cover story with props, ideally props you can explain.' },
  { name: 'Hide and hold your breath', goals: [
    ['hide', 'Enter the four-star spot', 'Use {use} beside the marked hiding spot.', 'Press A beside the marked hiding spot.', 'Tap Hide beside the marked spot.'],
    ['breath', 'Pass the breath check', 'Hold Space, then release at BREATHE.', 'Hold A, then release at BREATHE.', 'Hold the breath card until it says Release.'],
  ], line: 'Stars mean security. Even a four-star nook can’t hide a full-volume breath.' },
  { name: 'Watch the cone', goals: [
    ['light', 'Switch the lamp off', 'Press {use} at the lamp to shrink your visibility.', 'Press A at the lamp to shrink your visibility.', 'Tap Use beside the lamp.'],
    ['door', 'Shut the practice door', 'Wait for Cardboard Kevin to pass, then press {use} at the door.', 'Wait for Cardboard Kevin to pass, then close the door with A.', 'Let Kevin pass, then tap Close door.'],
  ], line: 'The cone shows where eyes are aimed. A closed door blocks sight, and darkness makes you harder to spot.' },
  { name: 'Bluff in person', goals: [
    ['prop', 'Pick up a delivery bag', 'Find the delivery bag and press {use}.', 'Find the delivery bag and press A.', 'Find the delivery bag and tap Pick up.'],
    ['bluff', 'Convince Cardboard Kevin', 'Approach his cone and answer the delivery questions.', 'Approach his cone and answer with D-pad and A.', 'Approach his cone and tap the plausible replies.'],
  ], line: 'Cardboard Kevin has questions. You have a delivery bag. Make them agree.' },
  { name: 'Break a chase', goals: [
    ['chase', 'Start the practice chase', 'Step into the marked cone.', 'Step into the marked cone.', 'Step into the marked cone.'],
    ['escape', 'Escape the pursuit', 'Run to an exit, vault with {use}, or break sight for three seconds.', 'Run to an exit, vault with A, or break sight for three seconds.', 'Run to an exit, use ACTION to vault, or break sight for three seconds.'],
  ], line: 'When he catches sight of you, move. The couch is for vaulting. It knows what it did.' },
  { name: 'Finish the night', goals: [
    ['exit', 'Use an exit with full charm', 'Take the green exit and press {use}.', 'Take the green exit with A.', 'Tap Leave at the green exit.'],
  ], line: 'Full charm opens the exits. Beat the doorbell for a Ghost Clear. A quick, quiet finish pays more stars, style and cash.' },
] as const;

export type PracticeAction = typeof practiceLessons[number]['goals'][number][0];

export function practiceProgress(lesson: number, completed: number, action: PracticeAction) {
  const goals = practiceLessons[lesson]?.goals;
  return goals?.[completed]?.[0] === action ? completed + 1 : completed;
}

export const PRACTICE_CASH = 75;
