import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { t } from '@/i18n';
import { clamp01, hexToHsv, hsvToHex, isHexColor, type HsvColor } from '@/features/editor/color/colorUtils';
import { useRecentColorsStore } from '@/features/editor/color/recentColors';
import { normalizeHex } from '@/features/editor/store/mapDefaults';

interface ColorGradientPickerProps {
  value: string;
  onChange: (hex: string) => void;
  onClose: () => void;
}

const HUE_GRADIENT =
  'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)';

/**
 * Inline gradient picker: saturation/brightness field + hue strip + hex entry, plus the
 * user's recently used colors (persisted in localStorage).
 */
export function ColorGradientPicker({ value, onChange, onClose }: ColorGradientPickerProps) {
  const recentColors = useRecentColorsStore((s) => s.colors);
  const rememberColor = useRecentColorsStore((s) => s.remember);

  const hsvRef = useRef<HsvColor>(hexToHsv(value));
  const [hsv, setHsv] = useState<HsvColor>(hsvRef.current);
  const [hexText, setHexText] = useState(() => normalizeHex(value));

  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const svDragging = useRef(false);
  const hueDragging = useRef(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const applyHsv = (next: HsvColor, commit: boolean) => {
    hsvRef.current = next;
    setHsv(next);
    const hex = hsvToHex(next);
    setHexText(hex);
    if (commit) {
      onChange(hex);
      rememberColor(hex);
    }
  };

  const svFromPointer = (clientX: number, clientY: number, commit: boolean) => {
    const rect = svRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const s = clamp01((clientX - rect.left) / rect.width);
    const v = 1 - clamp01((clientY - rect.top) / rect.height);
    applyHsv({ ...hsvRef.current, s, v }, commit);
  };

  const hueFromPointer = (clientX: number, commit: boolean) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const ratio = clamp01((clientX - rect.left) / rect.width);
    applyHsv({ ...hsvRef.current, h: Math.round(ratio * 360) }, commit);
  };

  const onSvKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const current = hsvRef.current;
    let { s, v } = current;
    switch (event.key) {
      case 'ArrowLeft':
        s = clamp01(s - step);
        break;
      case 'ArrowRight':
        s = clamp01(s + step);
        break;
      case 'ArrowUp':
        v = clamp01(v + step);
        break;
      case 'ArrowDown':
        v = clamp01(v - step);
        break;
      default:
        return;
    }
    event.preventDefault();
    applyHsv({ ...current, s, v }, true);
  };

  const onHueKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const delta = event.key === 'ArrowLeft' ? -step : step;
    applyHsv({ ...hsvRef.current, h: ((hsvRef.current.h + delta + 360) % 360) }, true);
  };

  const commitHex = () => {
    const trimmed = hexText.trim();
    if (!isHexColor(trimmed)) {
      setHexText(hsvToHex(hsvRef.current));
      return;
    }
    const hex = normalizeHex(trimmed.startsWith('#') ? trimmed : `#${trimmed}`);
    applyHsv(hexToHsv(hex), true);
    setHexText(hex);
  };

  const currentHex = hsvToHex(hsv);
  const svCursorLeft = `${hsv.s * 100}%`;
  const svCursorTop = `${(1 - hsv.v) * 100}%`;
  const hueCursorLeft = `${Math.min(98, Math.max(2, (hsv.h / 360) * 100))}%`;

  return (
    <div
      className="mt-2 space-y-2 border border-ink-600 bg-ink-900 p-2.5"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="micro-label">{t('editor.colorPicker.heading')}</span>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] text-paper-muted">{currentHex}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('editor.colorPicker.close')}
            title={t('editor.colorPicker.close')}
            className="btn btn-ghost h-6 w-6 p-0"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={svRef}
        role="slider"
        tabIndex={0}
        aria-label={t('editor.colorPicker.saturationValue')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={t('editor.colorPicker.svValue', {
          saturation: Math.round(hsv.s * 100),
          brightness: Math.round(hsv.v * 100),
          hex: currentHex,
        })}
        className="relative h-28 w-full touch-none overflow-hidden ring-1 ring-ink-600 focus-visible:ring-2 focus-visible:ring-mean-400 focus-visible:outline-none"
        style={{ backgroundColor: hsvToHex({ h: hsv.h, s: 1, v: 1 }) }}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          svDragging.current = true;
          svFromPointer(e.clientX, e.clientY, false);
        }}
        onPointerMove={(e) => {
          if (svDragging.current) svFromPointer(e.clientX, e.clientY, false);
        }}
        onPointerUp={(e) => {
          if (!svDragging.current) return;
          svDragging.current = false;
          svFromPointer(e.clientX, e.clientY, true);
        }}
        onPointerCancel={() => {
          svDragging.current = false;
        }}
        onKeyDown={onSvKeyDown}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black to-transparent" />
        <span
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(11,15,25,0.9)]"
          style={{ left: svCursorLeft, top: svCursorTop }}
        />
      </div>

      <div
        ref={hueRef}
        role="slider"
        tabIndex={0}
        aria-label={t('editor.colorPicker.hue')}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuetext={t('editor.colorPicker.hueValue', { hue: Math.round(hsv.h), hex: currentHex })}
        className="relative h-6 w-full touch-none cursor-pointer focus-visible:ring-2 focus-visible:ring-mean-400 focus-visible:outline-none"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          hueDragging.current = true;
          hueFromPointer(e.clientX, false);
        }}
        onPointerMove={(e) => {
          if (hueDragging.current) hueFromPointer(e.clientX, false);
        }}
        onPointerUp={(e) => {
          if (!hueDragging.current) return;
          hueDragging.current = false;
          hueFromPointer(e.clientX, true);
        }}
        onPointerCancel={() => {
          hueDragging.current = false;
        }}
        onKeyDown={onHueKeyDown}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 ring-1 ring-ink-600"
          style={{ background: HUE_GRADIENT }}
        />
        <span
          className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(11,15,25,0.9)]"
          style={{ left: hueCursorLeft }}
        />
      </div>

      <label className="flex items-center gap-2">
        <span className="shrink-0 text-[10px] text-warm-400">{t('editor.colorPicker.hex')}</span>
        <input
          type="text"
          value={hexText}
          aria-label={t('editor.colorPicker.hex')}
          spellCheck={false}
          onChange={(e) => setHexText(e.target.value)}
          onBlur={commitHex}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitHex();
            }
          }}
          className="field min-w-0 flex-1 px-2 py-1 font-mono text-[11px]"
        />
      </label>

      {recentColors.length > 0 && (
        <div className="space-y-1">
          <span className="micro-label block">{t('editor.colorPicker.recent')}</span>
          <div className="flex flex-wrap gap-1">
            {recentColors.map((color) => {
              const active = currentHex === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => applyHsv(hexToHsv(color), true)}
                  aria-label={t('editor.legend.swatchAria', { color })}
                  aria-pressed={active}
                  title={color}
                  className="inline-flex h-6 w-6 items-center justify-center"
                >
                  <span
                    className={`h-4 w-4 transition-transform hover:scale-110 ${
                      active
                        ? 'ring-2 ring-paper ring-offset-1 ring-offset-ink-900'
                        : 'ring-1 ring-ink-600'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
