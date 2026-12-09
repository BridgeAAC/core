import type { Button, Page, Vocabulary } from './model';

function sameSpot(a: Button, b: Button): boolean {
  if (a.row !== b.row || a.col !== b.col || a.rowSpan !== b.rowSpan || a.colSpan !== b.colSpan) {
    return false;
  }
  const ha = a.hotspot;
  const hb = b.hotspot;
  if (!ha || !hb) return !ha === !hb;
  return ha.x === hb.x && ha.y === hb.y && ha.w === hb.w && ha.h === hb.h;
}

function sameSceneSpot(a: Button, b: Button): boolean {
  const ha = a.hotspot;
  const hb = b.hotspot;
  if (!ha || !hb) return !ha === !hb;
  return ha.x === hb.x && ha.y === hb.y && ha.w === hb.w && ha.h === hb.h;
}

export function movedButtonCount(prev: Vocabulary, next: Vocabulary): number {
  const before = new Map<string, { page: Page; button: Button }>();
  for (const page of prev.pages) for (const button of page.buttons) before.set(button.id, { page, button });
  const prevPages = new Map(prev.pages.map((p) => [p.id, p]));
  let moved = 0;
  for (const page of next.pages) {
    const old = prevPages.get(page.id);
    const scene = !!page.scene && !!old?.scene;
    if (old && !scene && (old.rows !== page.rows || old.cols !== page.cols) && old.buttons.length > 0) moved++;
    for (const button of page.buttons) {
      const was = before.get(button.id);
      if (!was) continue;
      if (was.page.id !== page.id) {
        moved++;
        continue;
      }
      if (scene ? !sameSceneSpot(was.button, button) : !sameSpot(was.button, button)) moved++;
    }
  }
  return moved;
}
