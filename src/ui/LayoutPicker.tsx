import { t } from '../i18n/t';
import { settings, updateSettings, LAYOUT_IDS, type LayoutSetting } from '../settings';

const CELL_COLORS = ['#f6d34a', '#8fd18a', '#8fd18a', '#f7b067', '#9fc4ee', '#f5a9cb'];

function cells(x: number, y: number, w: number, h: number, cols: number, rows: number) {
  const gap = 2;
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = (h - gap * (rows - 1)) / rows;
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out.push(
        <rect
          key={`${r}-${c}`}
          x={x + c * (cw + gap)}
          y={y + r * (ch + gap)}
          width={cw}
          height={ch}
          rx="2"
          fill={CELL_COLORS[(r * cols + c) % CELL_COLORS.length]}
        />,
      );
    }
  }
  return out;
}

function bar(x: number, y: number, w: number, h: number, fill = '#d6dae3') {
  return <rect x={x} y={y} width={w} height={h} rx="3" fill={fill} />;
}

function speak(x: number, y: number, w: number, h: number) {
  return <rect x={x} y={y} width={w} height={h} rx="3" fill="#1f4fbf" />;
}

function symbolWords(x: number, y: number, n: number, size: number) {
  return Array.from({ length: n }, (_, i) => (
    <g key={i}>
      <rect x={x + i * (size + 3)} y={y} width={size} height={size} rx="2" fill="#ffffff" stroke="#c4c9d4" />
      <circle cx={x + i * (size + 3) + size / 2} cy={y + size * 0.42} r={size * 0.22} fill={CELL_COLORS[i % CELL_COLORS.length]} />
    </g>
  ));
}

function Preview({ id }: { id: LayoutSetting }) {
  return (
    <svg viewBox="0 0 160 100" role="img" aria-hidden="true">
      <rect width="160" height="100" fill="#eef0f4" />
      {id === 'classic' && (
        <>
          {bar(4, 4, 152, 8)}
          <rect x="4" y="15" width="112" height="14" rx="3" fill="#ffffff" stroke="#c4c9d4" />
          {speak(119, 15, 16, 14)}
          {bar(138, 15, 18, 14)}
          {cells(4, 33, 152, 63, 6, 4)}
        </>
      )}
      {id === 'strip' && (
        <>
          {bar(4, 4, 152, 8)}
          <rect x="4" y="15" width="112" height="24" rx="3" fill="#ffffff" stroke="#c4c9d4" />
          {symbolWords(8, 18, 4, 18)}
          {speak(119, 15, 16, 24)}
          {bar(138, 15, 18, 24)}
          {cells(4, 43, 152, 53, 6, 3)}
        </>
      )}
      {id === 'tabs' && (
        <>
          <rect x="4" y="4" width="112" height="14" rx="3" fill="#ffffff" stroke="#c4c9d4" />
          {speak(119, 4, 16, 14)}
          {bar(138, 4, 18, 14)}
          {cells(4, 22, 152, 58, 6, 4)}
          {bar(0, 84, 160, 16, '#d6dae3')}
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx={16 + i * 25.5} cy={92} r="3.5" fill="#6e7486" />
          ))}
        </>
      )}
      {id === 'rail' && (
        <>
          {bar(4, 4, 152, 8)}
          <rect x="4" y="15" width="152" height="14" rx="3" fill="#ffffff" stroke="#c4c9d4" />
          {cells(4, 33, 124, 63, 5, 4)}
          {speak(132, 33, 24, 24)}
          {bar(132, 60, 24, 10)}
          {bar(132, 73, 24, 10)}
          {bar(132, 86, 24, 10)}
        </>
      )}
      {id === 'focus' && (
        <>
          {bar(4, 4, 12, 14)}
          {bar(18, 4, 12, 14)}
          <rect x="33" y="4" width="84" height="14" rx="3" fill="#ffffff" stroke="#c4c9d4" />
          {speak(120, 4, 16, 14)}
          {bar(139, 4, 17, 14)}
          {cells(4, 22, 152, 74, 6, 4)}
        </>
      )}
    </svg>
  );
}

export function layoutName(id: LayoutSetting): string {
  switch (id) {
    case 'strip':
      return t("Picture message");
    case 'tabs':
      return t("Toolbar at the bottom");
    case 'rail':
      return t("Side controls");
    case 'focus':
      return t("Focus");
    default:
      return t("Standard");
  }
}

function layoutDescription(id: LayoutSetting): string {
  switch (id) {
    case 'strip':
      return t("Each word in the message shows its picture, in a larger message bar. Helpful for people who are still learning to read.");
    case 'tabs':
      return t("The message at the top, and Home, Back and the other tools in a bar along the bottom.");
    case 'rail':
      return t("Speak, Delete and Clear in a column beside the board, so the message bar and the buttons get more room.");
    case 'focus':
      return t("Only Home, Back, the message, Speak, Delete and Clear. Everything else is in the More menu.");
    default:
      return t("The BridgeAAC layout: the toolbar and message at the top.");
  }
}

export function LayoutChoices({ showPictureOption = true }: { showPictureOption?: boolean }) {
  const s = settings.value;
  const current = s.layout || 'classic';

  function choose(id: LayoutSetting) {
    updateSettings({ layout: id });
  }

  function onKeyDown(e: KeyboardEvent, idx: number) {
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown';
    const backward = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
    if (!forward && !backward) return;
    e.preventDefault();
    const rtl = document.documentElement.dir === 'rtl' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft');
    const step = (forward ? 1 : -1) * (rtl ? -1 : 1);
    const next = (idx + step + LAYOUT_IDS.length) % LAYOUT_IDS.length;
    choose(LAYOUT_IDS[next]);
    const group = (e.currentTarget as HTMLElement).parentElement;
    group?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <>
      <div class="layout-picker" role="radiogroup" aria-label={t("Layout")}>
        {LAYOUT_IDS.map((id, idx) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={current === id}
            tabIndex={current === id ? 0 : -1}
            class="layout-option"
            onClick={() => choose(id)}
            onKeyDown={(e) => onKeyDown(e, idx)}
          >
            <Preview id={id} />
            <span class="layout-option-name">{layoutName(id)}</span>
            <span class="layout-option-desc">{layoutDescription(id)}</span>
          </button>
        ))}
      </div>
      {showPictureOption && (
      <label class="check-label" style={{ marginTop: '12px' }}>
        <input
          type="checkbox"
          checked={current === 'strip' || s.messageSymbols}
          disabled={current === 'strip'}
          onChange={(e) => updateSettings({ messageSymbols: (e.target as HTMLInputElement).checked })}
        />
        {t("Show a picture with each word in the message")}
      </label>
      )}
      {showPictureOption && current === 'strip' && <p class="hint">{t("Always on with the Picture message layout.")}</p>}
    </>
  );
}

export function LayoutPicker() {
  return (
    <div class="section-box">
      <strong>{t("Layout")}</strong>
      <p class="hint">{t("Choose how the screen is arranged. Your boards, words and settings stay the same.")}</p>
      <LayoutChoices />
    </div>
  );
}
