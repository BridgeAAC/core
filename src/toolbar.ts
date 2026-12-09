import type { Settings } from './settings';

export type ToolId =
  | 'home'
  | 'back'
  | 'find'
  | 'vocab'
  | 'keyboard'
  | 'phrases'
  | 'tools'
  | 'model'
  | 'edit'
  | 'install'
  | 'speak'
  | 'word'
  | 'letter'
  | 'clear'
  | 'save'
  | 'show'
  | 'predictions';

export const NAV_TOOLS: readonly ToolId[] = ['home', 'back', 'find', 'vocab', 'keyboard', 'phrases', 'tools', 'model', 'edit', 'install'];
export const MESSAGE_TOOLS: readonly ToolId[] = ['speak', 'word', 'letter', 'clear', 'save', 'show', 'predictions'];
export const ALL_TOOLS: readonly ToolId[] = [...NAV_TOOLS, ...MESSAGE_TOOLS];
export const BASICS_HIDDEN: readonly ToolId[] = ['find', 'vocab', 'tools', 'model', 'install', 'letter', 'save', 'show'];

export interface ToolContext {
  editing?: boolean;
}

export function speakIsHideable(s: Pick<Settings, 'speakOnTapWindow'>): boolean {
  return s.speakOnTapWindow;
}

export function toolShown(s: Pick<Settings, 'hiddenTools' | 'speakOnTapWindow'>, id: ToolId, ctx: ToolContext = {}): boolean {
  if (id === 'edit' && ctx.editing) return true;
  if (id === 'speak' && !speakIsHideable(s)) return true;
  return !(s.hiddenTools ?? []).includes(id);
}

export function cleanHiddenTools(list: readonly string[]): ToolId[] {
  const known = new Set<string>(ALL_TOOLS);
  return [...new Set(list.filter((id): id is ToolId => known.has(id)))];
}
