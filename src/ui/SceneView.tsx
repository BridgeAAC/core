import { t } from '../i18n/t';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Button, Hotspot, ImageRef, Page } from '../model';
import { assetsVersion, loadAssetUrl, resolveImageSync } from '../store/assets';
import { resolveButton } from '../state';
import { clampHotspot } from '../edit';
import { safeImageSrc } from './ButtonPicture';

export function useImageSrc(ref: ImageRef | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined);
  const version = assetsVersion.value;
  useEffect(() => {
    let cancelled = false;
    if (!ref) {
      setUrl(undefined);
      return;
    }
    if (ref.startsWith('img:')) {
      void loadAssetUrl(ref.slice(4)).then((u) => {
        if (!cancelled) setUrl(safeImageSrc(u));
      });
    } else {
      const r = resolveImageSync(ref);
      setUrl(r && r !== 'loading' && r.kind === 'src' ? safeImageSrc(r.url) : undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [ref, version]);
  return url;
}

export function orderedHotspots(page: Page): Button[] {
  return page.buttons
    .filter((b) => b.hotspot)
    .sort((a, b) => a.hotspot!.y - b.hotspot!.y || a.hotspot!.x - b.hotspot!.x);
}

export interface SceneHandlers {
  onDown(b: Button): void;
  onUp(b: Button): void;
  onEnter(b: Button): void;
  onLeave(): void;
  onActivate(b: Button): void;
  onEditTap(b: Button): void;
  onDraw(spot: Hotspot): void;
  onSpotChange(b: Button, spot: Hotspot): void;
}

interface Gesture {
  kind: 'draw' | 'move' | 'resize';
  pointerId: number;
  startX: number;
  startY: number;
  button?: Button;
  origin?: Hotspot;
  moved: boolean;
}

const TAP_SLOP = 0.012;

export function SceneView({
  page,
  isEdit,
  locked,
  scanIds,
  scanLevel,
  modeledId,
  handlers,
}: {
  page: Page;
  isEdit: boolean;
  locked: boolean;
  scanIds: Set<string>;
  scanLevel: string;
  modeledId: string | null;
  handlers: SceneHandlers;
}) {
  const src = useImageSrc(page.scene?.image);
  const [ratio, setRatio] = useState(4 / 3);
  const [draft, setDraft] = useState<{ id: string; spot: Hotspot } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);

  useEffect(() => {
    gestureRef.current = null;
    setDraft(null);
  }, [page.id, isEdit]);

  function point(e: PointerEvent): { x: number; y: number } {
    const rect = stageRef.current!.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width);
    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  }

  function begin(e: PointerEvent, kind: Gesture['kind'], button?: Button) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const p = point(e);
    gestureRef.current = {
      kind,
      pointerId: e.pointerId,
      startX: p.x,
      startY: p.y,
      button,
      origin: button?.hotspot,
      moved: false,
    };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  }

  function shape(g: Gesture, p: { x: number; y: number }): Hotspot {
    if (g.kind === 'draw') {
      return {
        x: Math.min(g.startX, p.x),
        y: Math.min(g.startY, p.y),
        w: Math.abs(p.x - g.startX),
        h: Math.abs(p.y - g.startY),
      };
    }
    const o = g.origin!;
    const dx = p.x - g.startX;
    const dy = p.y - g.startY;
    if (g.kind === 'move') return clampHotspot({ ...o, x: o.x + dx, y: o.y + dy });
    return clampHotspot({ ...o, w: o.w + dx, h: o.h + dy });
  }

  function move(e: PointerEvent) {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const p = point(e);
    if (!g.moved && Math.hypot(p.x - g.startX, p.y - g.startY) < TAP_SLOP) return;
    if (g.kind !== 'draw' && locked) return;
    g.moved = true;
    setDraft({ id: g.button?.id ?? '__new', spot: shape(g, p) });
  }

  function end(e: PointerEvent) {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;
    setDraft(null);
    const p = point(e);
    if (!g.moved) {
      if (g.button) handlers.onEditTap(g.button);
      return;
    }
    const spot = shape(g, p);
    if (g.kind === 'draw') {
      if (spot.w >= 0.03 && spot.h >= 0.03) handlers.onDraw(spot);
      return;
    }
    if (g.button && !locked) handlers.onSpotChange(g.button, spot);
  }

  function cancel() {
    gestureRef.current = null;
    setDraft(null);
  }

  const spots = orderedHotspots(page);

  return (
    <div class="scene-frame">
      {!src ? (
        <div class="scene-missing">{t("Loading photo…")}</div>
      ) : (
        <div
          ref={stageRef}
          class={`scene-stage ${isEdit ? 'is-edit' : ''}`}
          style={{ '--scene-ratio': String(ratio) } as Record<string, string>}
          onPointerDown={isEdit ? (e) => begin(e, 'draw') : undefined}
          onPointerMove={isEdit ? move : undefined}
          onPointerUp={isEdit ? end : undefined}
          onPointerCancel={isEdit ? cancel : undefined}
        >
          <img
            class="scene-photo"
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => {
              const img = e.currentTarget as HTMLImageElement;
              if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
            }}
          />
          {spots.map((b) => {
            const r = resolveButton(b);
            if (r.hidden && !isEdit) return null;
            const spot = draft?.id === b.id ? draft.spot : b.hotspot!;
            const label = r.label || r.message || '';
            return (
              <button
                key={b.id}
                type="button"
                data-btn-id={b.id}
                class={[
                  'scene-spot',
                  r.hidden ? 'is-hidden-edit' : '',
                  scanIds.has(b.id) ? `scan-highlight scan-${scanLevel}` : '',
                  modeledId === b.id ? 'is-modeled' : '',
                  draft?.id === b.id ? 'is-dragging' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  left: `${spot.x * 100}%`,
                  top: `${spot.y * 100}%`,
                  width: `${spot.w * 100}%`,
                  height: `${spot.h * 100}%`,
                }}
                aria-label={label || t("Button")}
                onPointerDown={(e) => (isEdit ? begin(e, 'move', b) : handlers.onDown(b))}
                onPointerUp={isEdit ? undefined : () => handlers.onUp(b)}
                onPointerEnter={isEdit ? undefined : () => handlers.onEnter(b)}
                onPointerLeave={isEdit ? undefined : () => handlers.onLeave()}
                onPointerCancel={isEdit ? undefined : () => handlers.onLeave()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isEdit) handlers.onEditTap(b);
                    else handlers.onActivate(b);
                  }
                }}
              >
                {label && <span class="scene-spot-label">{label}</span>}
                {isEdit && r.hidden && <span class="hidden-tag">{t("Hidden")}</span>}
                {isEdit && !locked && (
                  <span
                    class="scene-spot-handle"
                    aria-hidden="true"
                    onPointerDown={(e) => begin(e as unknown as PointerEvent, 'resize', b)}
                  />
                )}
              </button>
            );
          })}
          {draft?.id === '__new' && (
            <div
              class="scene-spot is-drawing"
              aria-hidden="true"
              style={{
                left: `${draft.spot.x * 100}%`,
                top: `${draft.spot.y * 100}%`,
                width: `${draft.spot.w * 100}%`,
                height: `${draft.spot.h * 100}%`,
              }}
            />
          )}
        </div>
      )}
      {isEdit && (
        <p class="scene-hint" role="note">
          {spots.length === 0
            ? t("Drag across the photo to draw a spot that speaks.")
            : locked
              ? t("Tap a spot to edit it. Drag on the photo to add another.")
              : t("Tap a spot to edit it. Drag a spot to move it, or its corner to resize it. Drag on the photo to add another.")}
        </p>
      )}
    </div>
  );
}
