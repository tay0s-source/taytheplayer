import messages from '../data/messages.json';

export function availableMessages(cleared: readonly string[]) {
  return messages.filter((message) => 'stage' in message ? cleared.includes(message.stage!) : cleared.length >= (message.after ?? 0));
}
export function unreadMessages(cleared: readonly string[], read: readonly string[]) {
  return availableMessages(cleared).filter(({ id }) => !read.includes(id)).length;
}
