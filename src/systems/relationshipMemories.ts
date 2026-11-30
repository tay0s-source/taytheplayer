import type { Choice, Convo } from '../data/types';

export type MemoryKind = 'honest' | 'funny' | 'rude' | 'gift' | 'cuddle' | 'trouble';
export interface Memory { kind: MemoryKind; detail?: string }

const callbacks: Record<MemoryKind, string> = {
  honest: 'Last time you actually told me the truth. I remember.',
  funny: '“{detail}” Still makes me laugh. Got any new material?',
  rude: 'Last time you got a little rude. Let’s have a better night.',
  gift: 'I still owe you one for bringing me {detail}.',
  cuddle: 'I saved your side of the blanket. It’s the side without the squeaky spring.',
  trouble: 'I had some explaining to do after last time. Can we keep it quiet tonight?',
};

export function lineMemory(choice: Choice): Memory {
  return { kind: choice.charm < 0 ? 'rude' : choice.tone === 'funny' ? 'funny' : 'honest', detail: choice.text };
}

export function recordMemory(history: readonly Memory[], memory: Memory) {
  return [...history.filter((item) => item.kind !== memory.kind || item.detail !== memory.detail), memory].slice(-16);
}

export function memoryOpener(history: readonly Memory[], ngPlus: boolean) {
  const last = history.at(-1);
  const callback = last && callbacks[last.kind].replace('{detail}', last.detail?.slice(0, 92) ?? 'my things');
  return [ngPlus ? 'Tay, back for another round? I remember how this story goes.' : '', callback].filter(Boolean).join(' ');
}

export function openConversation(convo: Convo, opener: string): Convo {
  if (!opener) return convo;
  return { ...convo, nodes: { ...convo.nodes, [convo.start]: {
    ...convo.nodes[convo.start], text: opener + ' ' + convo.nodes[convo.start].text,
  } } };
}
