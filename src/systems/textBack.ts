export const replyOptions = [
  { text: 'I had fun. How are you holding up?', charm: 15 },
  { text: 'You have got to tell me the rest of that story.', charm: 10 },
  { text: 'Hey! Good to hear from you.', charm: 5 },
  { text: 'Who is this again?', charm: -5 },
] as const;

export function replyWindow(order: number) { return 8000 + (order % 5) * 1000; }

export function replyResult(elapsed: number, window: number, choice?: number) {
  return elapsed >= window ? -10 : choice === undefined ? undefined : replyOptions[choice]?.charm;
}

export function optionsFor(order: number) {
  const offset = order % replyOptions.length;
  return [...replyOptions.slice(offset), ...replyOptions.slice(0, offset)];
}
