import type { Button, ButtonStyle, Hotspot, ID, ImageRef, Page, Vocabulary } from './model';
import { commit, currentPage, gotoPage, pageId, vocab } from './state';
import { randomToken } from './store/secure';
import { WORD_CLASS } from './data/palette';

export function uid(prefix = 'x'): string {
  return `${prefix}_${randomToken(12)}`;
}

function mapPage(v: Vocabulary, id: ID, fn: (p: Page) => Page): Vocabulary {
  let changed = false;
  const pages = v.pages.map((p) => {
    if (p.id !== id) return p;
    const np = fn(p);
    if (np !== p) changed = true;
    return np;
  });
  return changed ? { ...v, pages } : v;
}

export function occupancy(page: Page, ignoreId?: ID): (ID | null)[][] {
  const grid: (ID | null)[][] = Array.from({ length: page.rows }, () =>
    Array<ID | null>(page.cols).fill(null),
  );
  for (const b of page.buttons) {
    if (b.id === ignoreId) continue;
    for (let r = b.row; r < Math.min(page.rows, b.row + b.rowSpan); r++) {
      for (let c = b.col; c < Math.min(page.cols, b.col + b.colSpan); c++) grid[r][c] = b.id;
    }
  }
  return grid;
}

export function firstFreeCell(page: Page): { row: number; col: number } | null {
  const occ = occupancy(page);
  for (let r = 0; r < page.rows; r++) {
    for (let c = 0; c < page.cols; c++) {
      if (!occ[r][c]) return { row: r, col: c };
    }
  }
  return null;
}

export function newButton(row: number, col: number, partial: Partial<Button> = {}): Button {
  return {
    id: uid('b'),
    label: '',
    style: {},
    actions: [],
    row,
    col,
    rowSpan: 1,
    colSpan: 1,
    ...partial,
  };
}

export function saveButton(pId: ID, button: Button): void {
  commit((v) =>
    mapPage(v, pId, (p) => {
      const occ = occupancy(p, button.id);
      const row = Math.max(0, Math.min(p.rows - 1, button.row));
      const col = Math.max(0, Math.min(p.cols - 1, button.col));
      let maxColSpan = Math.max(1, Math.min(button.colSpan || 1, p.cols - col));
      let maxRowSpan = Math.max(1, Math.min(button.rowSpan || 1, p.rows - row));
      for (let r = row; r < row + maxRowSpan; r++) {
        for (let c = col; c < col + maxColSpan; c++) {
          if (occ[r]?.[c]) {
            if (c > col) maxColSpan = Math.min(maxColSpan, c - col);
            else if (r > row) maxRowSpan = Math.min(maxRowSpan, r - row);
          }
        }
      }
      const safeBtn: Button = {
        ...button,
        row,
        col,
        rowSpan: Math.max(1, maxRowSpan),
        colSpan: Math.max(1, maxColSpan),
      };
      const exists = p.buttons.some((b) => b.id === safeBtn.id);
      return {
        ...p,
        buttons: exists
          ? p.buttons.map((b) => (b.id === safeBtn.id ? safeBtn : b))
          : [...p.buttons, safeBtn],
      };
    }),
  );
}

export function deleteButton(pId: ID, buttonId: ID): void {
  commit((v) =>
    mapPage(v, pId, (p) => ({ ...p, buttons: p.buttons.filter((b) => b.id !== buttonId) })),
  );
}

export function planMove(page: Page, buttonId: ID, row: number, col: number): Button[] | null {
  const btn = page.buttons.find((b) => b.id === buttonId);
  if (!btn) return null;
  if (row < 0 || col < 0 || row + btn.rowSpan > page.rows || col + btn.colSpan > page.cols) {
    return null;
  }
  if (row === btn.row && col === btn.col) return page.buttons;
  const occ = occupancy(page, buttonId);
  const blockers = new Set<ID>();
  for (let r = row; r < row + btn.rowSpan; r++) {
    for (let c = col; c < col + btn.colSpan; c++) {
      const id = occ[r][c];
      if (id) blockers.add(id);
    }
  }
  if (blockers.size === 0) {
    return page.buttons.map((b) => (b.id === buttonId ? { ...b, row, col } : b));
  }
  if (blockers.size !== 1) return null;
  const otherId = [...blockers][0];
  const other = page.buttons.find((b) => b.id === otherId);
  if (!other) return null;
  const dRow = row - btn.row;
  const dCol = col - btn.col;
  const candidates = [
    { row: btn.row, col: btn.col },
    { row: other.row - dRow, col: other.col - dCol },
  ];
  for (const spot of candidates) {
    if (
      spot.row < 0 ||
      spot.col < 0 ||
      spot.row + other.rowSpan > page.rows ||
      spot.col + other.colSpan > page.cols
    ) {
      continue;
    }
    const moved = page.buttons.map((b) =>
      b.id === buttonId ? { ...b, row, col } : b.id === otherId ? { ...b, ...spot } : b,
    );
    if (!overlaps(page.rows, page.cols, moved)) return moved;
  }
  return null;
}

function overlaps(rows: number, cols: number, buttons: Button[]): boolean {
  const seen: boolean[][] = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  for (const b of buttons) {
    for (let r = b.row; r < Math.min(rows, b.row + b.rowSpan); r++) {
      for (let c = b.col; c < Math.min(cols, b.col + b.colSpan); c++) {
        if (seen[r][c]) return true;
        seen[r][c] = true;
      }
    }
  }
  return false;
}

export function moveButton(pId: ID, buttonId: ID, row: number, col: number): boolean {
  const page = vocab.value?.pages.find((p) => p.id === pId);
  if (!page) return false;
  const next = planMove(page, buttonId, row, col);
  if (!next) return false;
  if (next !== page.buttons) {
    commit((v) => mapPage(v, pId, (p) => ({ ...p, buttons: next })));
  }
  return true;
}

export function transferButton(
  fromPageId: ID,
  buttonId: ID,
  toPageId: ID,
  row: number,
  col: number,
): boolean {
  if (fromPageId === toPageId) return moveButton(fromPageId, buttonId, row, col);
  const v = vocab.value;
  const from = v?.pages.find((p) => p.id === fromPageId);
  const to = v?.pages.find((p) => p.id === toPageId);
  const btn = from?.buttons.find((b) => b.id === buttonId);
  if (!from || !to || !btn) return false;
  const occ = occupancy(to);
  if (occ[row]?.[col] !== null) return false;
  let colSpan = Math.max(1, Math.min(btn.colSpan, to.cols - col));
  let rowSpan = Math.max(1, Math.min(btn.rowSpan, to.rows - row));
  for (let r = row; r < row + rowSpan; r++) {
    for (let c = col; c < col + colSpan; c++) {
      if (occ[r][c]) {
        if (c > col) colSpan = Math.min(colSpan, c - col);
        else if (r > row) rowSpan = Math.min(rowSpan, r - row);
      }
    }
  }
  const placed: Button = { ...btn, row, col, rowSpan, colSpan };
  commit((vv) => ({
    ...vv,
    pages: vv.pages.map((p) =>
      p.id === fromPageId
        ? { ...p, buttons: p.buttons.filter((b) => b.id !== buttonId) }
        : p.id === toPageId
          ? { ...p, buttons: [...p.buttons, placed] }
          : p,
    ),
  }));
  return true;
}

export function pasteButton(pId: ID, source: Button, row: number, col: number): void {
  saveButton(pId, { ...structuredClone(source), id: uid('b'), row, col });
}

export function setPageProps(pId: ID, patch: Partial<Pick<Page, 'name' | 'bg' | 'hidden'>>): void {
  commit((v) => mapPage(v, pId, (p) => ({ ...p, ...patch })));
}

export function resizePage(pId: ID, rows: number, cols: number): number {
  rows = Math.max(1, Math.min(30, Math.round(rows)));
  cols = Math.max(1, Math.min(30, Math.round(cols)));
  let removed = 0;
  commit((v) =>
    mapPage(v, pId, (p) => {
      const keep: Button[] = [];
      for (const b of p.buttons) {
        if (b.row >= rows || b.col >= cols) {
          removed++;
          continue;
        }
        keep.push({
          ...b,
          rowSpan: Math.min(b.rowSpan, rows - b.row),
          colSpan: Math.min(b.colSpan, cols - b.col),
        });
      }
      return { ...p, rows, cols, buttons: keep };
    }),
  );
  return removed;
}

export function addPage(
  name: string,
  rows = 6,
  cols = 8,
  opts: { linkFromCurrent?: boolean; style?: ButtonStyle } = {},
): ID {
  const id = uid('p');
  const cur = currentPage.value;
  commit((v) => {
    let pages: Page[] = [...v.pages, { id, name: name || 'New page', rows, cols, buttons: [] }];
    if (opts.linkFromCurrent && cur) {
      const spot = firstFreeCell(cur);
      if (spot) {
        const link = newButton(spot.row, spot.col, {
          label: name || 'New page',
          style: opts.style ?? { bg: '#80cbc4', border: '#3d968e', bold: true },
          actions: [{ type: 'navigate', pageId: id }],
        });
        pages = pages.map((p) => (p.id === cur.id ? { ...p, buttons: [...p.buttons, link] } : p));
      }
    }
    return { ...v, pages };
  });
  return id;
}

export function deletePage(pId: ID): boolean {
  const v = vocab.value;
  if (!v || v.pages.length <= 1) return false;
  const remaining = v.pages.filter((p) => p.id !== pId);
  commit((vv) => {
    const homePageId = vv.homePageId === pId ? remaining[0].id : vv.homePageId;
    const pages = remaining.map((p) => {
      let touched = false;
      const buttons = p.buttons.map((b) => {
        const strip = (acts: Button['actions']) =>
          acts.filter((a) => !(a.type === 'navigate' && a.pageId === pId));
        const actions = strip(b.actions);
        let variants = b.variants;
        if (variants) {
          const nv: NonNullable<Button['variants']> = {};
          for (const [k, vr] of Object.entries(variants)) {
            nv[+k] = vr.actions ? { ...vr, actions: strip(vr.actions) } : vr;
          }
          variants = nv;
        }
        if (actions.length !== b.actions.length) {
          touched = true;
          return { ...b, actions, variants };
        }
        return b;
      });
      return touched ? { ...p, buttons } : p;
    });
    return { ...vv, pages, homePageId };
  });
  if (pageId.value === pId) gotoPage(vocab.value!.homePageId);
  return true;
}

export function setHomePage(pId: ID): void {
  commit((v) => (v.homePageId === pId ? v : { ...v, homePageId: pId }));
}

export function duplicatePage(pId: ID): ID | null {
  const v = vocab.value;
  const src = v?.pages.find((p) => p.id === pId);
  if (!v || !src) return null;
  const id = uid('p');
  const copy: Page = {
    ...structuredClone(src),
    id,
    name: src.name + ' copy',
    buttons: src.buttons.map((b) => ({ ...structuredClone(b), id: uid('b') })),
  };
  commit((vv) => ({ ...vv, pages: [...vv.pages, copy] }));
  return id;
}

export function styleAllButtons(pId: ID, patch: Partial<ButtonStyle>): void {
  commit((v) =>
    mapPage(v, pId, (p) => ({
      ...p,
      buttons: p.buttons.map((b) => ({ ...b, style: { ...b.style, ...patch } })),
    })),
  );
}

export function renameVocabulary(name: string, description?: string): void {
  commit((v) => ({
    ...v,
    name: name.trim() || v.name,
    description: description ?? v.description,
  }));
}

export function searchButtons(query: string, limit = 60): { page: Page; button: Button }[] {
  const v = vocab.value;
  const q = query.trim().toLowerCase();
  if (!v || !q) return [];
  const out: { page: Page; button: Button }[] = [];
  for (const p of v.pages) {
    if (p.hidden) continue;
    for (const b of p.buttons) {
      if (b.hidden) continue;
      let hay = (b.label + ' ' + (b.message ?? '')).toLowerCase();
      if (b.variants) {
        for (const vr of Object.values(b.variants)) {
          hay += ' ' + vr.label.toLowerCase() + ' ' + (vr.message ?? '').toLowerCase();
        }
      }
      if (hay.includes(q)) {
        out.push({ page: p, button: b });
        if (out.length >= limit) return out;
      }
    }
  }
  return out;
}

export function hasBackButton(page: Page): boolean {
  return page.buttons.some((b) => b.actions.some((a) => a.type === 'back'));
}

export function backButtonSpot(page: Page): { row: number; col: number } | null {
  const occ = occupancy(page);
  if (page.rows > 0 && page.cols > 0 && !occ[0][0]) return { row: 0, col: 0 };
  return firstFreeCell(page);
}

export function addBackButtons(pageIds: ID[], label: string): { added: ID[]; full: ID[] } {
  const v = vocab.value;
  const added: ID[] = [];
  const full: ID[] = [];
  if (!v) return { added, full };
  const wanted = new Set(pageIds);
  const pages = v.pages.map((p) => {
    if (!wanted.has(p.id) || p.id === v.homePageId || p.scene || hasBackButton(p)) return p;
    const spot = backButtonSpot(p);
    if (!spot) {
      full.push(p.id);
      return p;
    }
    added.push(p.id);
    const swatch = WORD_CLASS.control;
    const button = newButton(spot.row, spot.col, {
      label,
      image: 'svg:ctrl-back',
      actions: [{ type: 'back' }],
      style: { bg: swatch.bg, border: swatch.border, bold: true, borderWidth: 2, labelOnTop: false },
    });
    return { ...p, buttons: [button, ...p.buttons] };
  });
  if (!added.length) return { added, full };
  commit(() => ({ ...v, pages }));
  return vocab.value === v ? { added: [], full } : { added, full };
}

const CONTROL_ACTIONS = new Set(['navigate', 'back', 'home', 'clear', 'backspace', 'deleteWord', 'speakWindow', 'keyboard']);

export function isWordButton(b: Button): boolean {
  return !b.actions.some((a) => CONTROL_ACTIONS.has(a.type));
}

export function setButtonsHidden(pId: ID, ids: ID[], hidden: boolean): number {
  const wanted = new Set(ids);
  let changed = 0;
  commit((v) =>
    mapPage(v, pId, (p) => {
      const buttons = p.buttons.map((b) => {
        if (!wanted.has(b.id) || !!b.hidden === hidden) return b;
        changed++;
        return { ...b, hidden: hidden || undefined };
      });
      return changed ? { ...p, buttons } : p;
    }),
  );
  return changed;
}

export function clampHotspot(h: Hotspot): Hotspot {
  const round = (n: number) => Math.round(n * 10000) / 10000;
  const w = Math.max(0.02, Math.min(1, h.w));
  const hh = Math.max(0.02, Math.min(1, h.h));
  const x = Math.max(0, Math.min(1 - w, h.x));
  const y = Math.max(0, Math.min(1 - hh, h.y));
  return { x: round(x), y: round(y), w: round(w), h: round(hh) };
}

export function addScenePage(name: string, image: ImageRef): ID {
  const id = uid('p');
  commit((v) => ({
    ...v,
    pages: [...v.pages, { id, name: name || 'Scene', rows: 3, cols: 4, buttons: [], scene: { image } }],
  }));
  return id;
}

export function setSceneImage(pId: ID, image: ImageRef | null): void {
  commit((v) =>
    mapPage(v, pId, (p) => {
      if (image) return { ...p, scene: { image } };
      if (!p.scene) return p;
      const { scene: _scene, ...rest } = p;
      return { ...rest, buttons: p.buttons.map(({ hotspot: _h, ...b }) => b) };
    }),
  );
}

export function addHotspot(pId: ID, spot: Hotspot, partial: Partial<Button> = {}): ID | null {
  const page = vocab.value?.pages.find((p) => p.id === pId);
  if (!page) return null;
  const free = firstFreeCell(page);
  const rows = free ? page.rows : Math.min(30, page.rows + 1);
  const cell = free ?? (rows > page.rows ? { row: page.rows, col: 0 } : null);
  if (!cell) return null;
  const button = newButton(cell.row, cell.col, {
    label: '',
    style: { bg: '#ffffff', border: '#9aa6ad', borderWidth: 2, bold: true, labelOnTop: true },
    actions: [{ type: 'insert' }],
    ...partial,
    hotspot: clampHotspot(spot),
  });
  commit((v) => mapPage(v, pId, (p) => ({ ...p, rows, buttons: [...p.buttons, button] })));
  return vocab.value?.pages.find((p) => p.id === pId)?.buttons.some((b) => b.id === button.id) ? button.id : null;
}

export function setHotspot(pId: ID, buttonId: ID, spot: Hotspot): void {
  const next = clampHotspot(spot);
  commit((v) =>
    mapPage(v, pId, (p) => {
      const cur = p.buttons.find((b) => b.id === buttonId)?.hotspot;
      if (cur && cur.x === next.x && cur.y === next.y && cur.w === next.w && cur.h === next.h) return p;
      return { ...p, buttons: p.buttons.map((b) => (b.id === buttonId ? { ...b, hotspot: next } : b)) };
    }),
  );
}
