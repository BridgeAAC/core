import { t } from '../i18n/t';
import { useMemo, useState } from 'preact/hooks';
import { clearUsageLog, panel, toast, usageLog } from '../state';
import { settings, updateSettings } from '../settings';
import { addDays, dayKey, firstDay, summarizeUsage, usageCsv, type UsageSummary } from '../usage';
import { saveFile } from '../io/save';

type Range = '7' | '30' | '90' | 'all';

function formatDay(key: string, opts: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, opts);
}

function DayChart({ summary }: { summary: UsageSummary }) {
  const days = summary.perDay;
  const max = Math.max(1, ...days.map((d) => d.used));
  const width = 640;
  const height = 150;
  const top = 12;
  const bottom = 2;
  const plot = height - top - bottom;
  const slot = width / Math.max(1, days.length);
  const gap = Math.min(2, slot * 0.25);
  const bar = Math.max(1, slot - gap);
  const labelEvery = Math.max(1, Math.ceil(days.length / 7));
  const [hover, setHover] = useState<number | null>(null);
  const h = hover !== null ? days[hover] : null;

  return (
    <figure class="usage-chart">
      <figcaption class="usage-chart-title">{t("Words used each day")}</figcaption>
      <div class="usage-chart-tip" aria-live="polite">
        {h
          ? t("{0}: {1} used, {2} modeled", formatDay(h.date, { weekday: 'short', month: 'short', day: 'numeric' }), h.used, h.modeled)
          : t("Most in one day: {0}", max)}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={t("Bar chart of words used each day. The word table below has the same information.")}
        onPointerLeave={() => setHover(null)}
      >
        <line x1="0" x2={width} y1={top + plot} y2={top + plot} class="usage-axis" />
        {days.map((d, i) => {
          const hgt = (d.used / max) * plot;
          const x = i * slot + gap / 2;
          const r = Math.min(4, bar / 2, hgt);
          const y = top + plot - hgt;
          return (
            <g key={d.date}>
              {hgt > 0 && (
                <path
                  class={`usage-bar ${hover === i ? 'is-hover' : ''}`}
                  d={`M${x},${top + plot} V${y + r} Q${x},${y} ${x + r},${y} H${x + bar - r} Q${x + bar},${y} ${x + bar},${y + r} V${top + plot} Z`}
                />
              )}
              <rect
                x={i * slot}
                y={0}
                width={slot}
                height={height}
                fill="transparent"
                onPointerEnter={() => setHover(i)}
                onPointerDown={() => setHover(i)}
              >
                <title>{`${d.date}: ${d.used}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      <div class="usage-ticks" aria-hidden="true">
        {days.map((d, i) =>
          i % labelEvery === 0 ? (
            <span key={d.date} style={{ left: `${((i + 0.5) / days.length) * 100}%` }}>
              {formatDay(d.date, { month: 'numeric', day: 'numeric' })}
            </span>
          ) : null,
        )}
      </div>
    </figure>
  );
}

export function UsageModal() {
  const s = settings.value;
  const log = usageLog.value;
  const [range, setRange] = useState<Range>('30');
  const [showAll, setShowAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const today = dayKey();
  const from = useMemo(() => {
    if (range === 'all') {
      const first = firstDay(log);
      return first && first < today ? first : today;
    }
    return addDays(today, -(Number(range) - 1));
  }, [range, log, today]);
  const summary = useMemo(() => summarizeUsage(log, from, today), [log, from, today]);
  const rows = showAll ? summary.rows : summary.rows.slice(0, 40);
  const empty = summary.used === 0 && summary.modeled === 0 && summary.spoken === 0;

  function close() {
    panel.value = null;
  }

  function exportCsv() {
    const csv = usageCsv(log, from, today, [t("Date"), t("Word or phrase"), t("Used"), t("Modeled")]);
    void saveFile(`bridgeaac-word-use-${from}-to-${today}.csv`, csv, 'text/csv')
      .then(() => toast(t("Word use saved to a file"), 'success'))
      .catch(() => toast(t("Couldn't save the file."), 'error'));
  }

  return (
    <div class="modal-backdrop" onClick={close}>
      <div
        class="modal-card modal-lg usage-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t("Word use")}
        onClick={(e) => e.stopPropagation()}
      >
        <div class="modal-header">
          <h2>{t("Word use")}</h2>
          <button type="button" class="icon-close" onClick={close} aria-label={t("Close")}>
            ×
          </button>
        </div>
        <div class="modal-body">
          <div class="section-box">
            <label class="check-label">
              <input
                type="checkbox"
                checked={s.usageLog}
                onChange={(e) => updateSettings({ usageLog: (e.target as HTMLInputElement).checked })}
              />
              <span>
                <strong>{t("Keep a word use log")}</strong>
                {t(". Counts which board buttons and quick phrases are used each day, and how many messages are spoken. It stays on this device.")}
              </span>
            </label>
            {!s.usageLog && (
              <p class="hint">{t("The log is off. Nothing new is being counted.")}</p>
            )}
          </div>

          <div class="usage-toolbar" role="group" aria-label={t("Time range")}>
            {(['7', '30', '90', 'all'] as Range[]).map((r) => (
              <button
                key={r}
                type="button"
                class={`tab-btn ${range === r ? 'active' : ''}`}
                aria-pressed={range === r}
                onClick={() => setRange(r)}
              >
                {r === 'all' ? t("All") : t("Last {0} days", r)}
              </button>
            ))}
          </div>

          <p class="hint">
            {formatDay(from, { year: 'numeric', month: 'long', day: 'numeric' })} –{' '}
            {formatDay(today, { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>

          {empty ? (
            <p class="usage-empty">
              {s.usageLog
                ? t("Nothing logged in this time yet. Words show up here as buttons are used.")
                : t("Turn on the log above to start counting words.")}
            </p>
          ) : (
            <>
              <div class="usage-tiles">
                <div class="usage-tile">
                  <span class="usage-num">{summary.used.toLocaleString()}</span>
                  <span class="usage-cap">{t("Words used")}</span>
                </div>
                <div class="usage-tile">
                  <span class="usage-num">{summary.unique.toLocaleString()}</span>
                  <span class="usage-cap">{t("Different words")}</span>
                </div>
                <div class="usage-tile">
                  <span class="usage-num">
                    {summary.activeDays} / {summary.days}
                  </span>
                  <span class="usage-cap">{t("Days with use")}</span>
                </div>
                <div class="usage-tile">
                  <span class="usage-num">{summary.spoken.toLocaleString()}</span>
                  <span class="usage-cap">{t("Messages spoken")}</span>
                </div>
                <div class="usage-tile">
                  <span class="usage-num">{summary.modeled.toLocaleString()}</span>
                  <span class="usage-cap">{t("Modeled by a partner")}</span>
                </div>
              </div>

              {summary.days > 1 && <DayChart summary={summary} />}

              <table class="usage-table">
                <caption>{t("Words and phrases, most used first")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("Word or phrase")}</th>
                    <th scope="col" class="num">{t("Used")}</th>
                    <th scope="col" class="num">{t("Modeled")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.word}>
                      <th scope="row">{r.word}</th>
                      <td class="num">{r.used}</td>
                      <td class="num">{r.modeled}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {summary.rows.length > rows.length && (
                <button type="button" class="sm-btn" onClick={() => setShowAll(true)}>
                  {t("Show all {0}", summary.rows.length)}
                </button>
              )}
            </>
          )}

          <p class="hint">
            {t("Only button taps and quick phrases are counted, not typing on the keyboard. The log is kept for about 13 months. It's included in encrypted backups and erased by Erase all data.")}
          </p>

          <div class="modal-footer">
            <div class="footer-left">
              {confirmClear ? (
                <>
                  <button type="button" class="btn secondary" onClick={() => setConfirmClear(false)}>
                    {t("Cancel")}
                  </button>
                  <button
                    type="button"
                    class="btn danger"
                    onClick={() => {
                      clearUsageLog();
                      setConfirmClear(false);
                      toast(t("Word use log cleared"), 'info');
                    }}
                  >
                    {t("Clear the whole log")}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  class="btn secondary"
                  disabled={!firstDay(log)}
                  onClick={() => setConfirmClear(true)}
                >
                  {t("Clear log")}
                </button>
              )}
            </div>
            <div class="footer-right">
              <button type="button" class="btn secondary" disabled={empty} onClick={exportCsv}>
                {t("Export CSV")}
              </button>
              <button type="button" class="btn primary" onClick={close}>
                {t("Done")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
