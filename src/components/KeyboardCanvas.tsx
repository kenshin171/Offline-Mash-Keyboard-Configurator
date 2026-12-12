import React, { useMemo } from 'react';
import { LayoutKeyDef, M96_DEFINITION } from '../data/m96Layout';
import { byteToKeycodeLabel } from '../data/keycodes';

export interface KeyboardCanvasProps {
  keys?: LayoutKeyDef[];
  layerMatrix?: number[];
  protocolVersion: number;
  selectedPos: { row: number; col: number } | null;
  onSelectKey: (key: LayoutKeyDef) => void;
  onDropKeycode?: (key: LayoutKeyDef, code: string) => void;
  perKeyColors?: Record<string, string>;
  colorMode?: boolean;
}

export const KeyboardCanvas: React.FC<KeyboardCanvasProps> = ({
  keys = M96_DEFINITION.layouts.keys,
  layerMatrix,
  protocolVersion,
  selectedPos,
  onSelectKey,
  onDropKeycode,
  perKeyColors,
  colorMode = false,
}) => {
  const { minX, minY, totalW, totalH } = useMemo(() => {
    let minXVal = Infinity;
    let minYVal = Infinity;
    let maxXVal = -Infinity;
    let maxYVal = -Infinity;
    for (const k of keys) {
      if (k.x < minXVal) minXVal = k.x;
      if (k.y < minYVal) minYVal = k.y;
      if (k.x + k.w > maxXVal) maxXVal = k.x + k.w;
      if (k.y + k.h > maxYVal) maxYVal = k.y + k.h;
    }
    return {
      minX: minXVal,
      minY: minYVal,
      totalW: maxXVal - minXVal,
      totalH: maxYVal - minYVal,
    };
  }, [keys]);

  const cols = M96_DEFINITION.matrix.cols;

  return (
    <div className="kb-shell">
      <div
        className="kb-board"
        style={{
          aspectRatio: `${totalW} / ${totalH}`,
        }}
      >
        {keys.map((k) => {
          const isSelected = selectedPos?.row === k.row && selectedPos?.col === k.col;
          const idx = k.row * cols + k.col;
          const rawKeycode = layerMatrix ? layerMatrix[idx] : undefined;
          const decoded =
            rawKeycode !== undefined
              ? byteToKeycodeLabel(rawKeycode, protocolVersion, M96_DEFINITION.customKeycodes)
              : null;

          const leftPct = ((k.x - minX) / totalW) * 100;
          const topPct = ((k.y - minY) / totalH) * 100;
          const widthPct = (k.w / totalW) * 100;
          const heightPct = (k.h / totalH) * 100;

          const ledColor = perKeyColors?.[`${k.row},${k.col}`];
          const hasLedGlow = colorMode && ledColor && ledColor !== '#000000';
          const isEncoder = k.ei !== undefined;

          return (
            <button
              key={`${k.row}-${k.col}`}
              type="button"
              title={decoded?.title ?? k.value}
              className={[
                'kb-key',
                `kb-key--${k.color}`,
                isEncoder ? 'kb-key--encoder' : '',
                isSelected ? 'kb-key--selected' : '',
                colorMode ? 'kb-key--paint' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
                ...(hasLedGlow
                  ? {
                      borderColor: ledColor,
                      boxShadow: `0 0 12px ${ledColor}88, inset 0 0 10px ${ledColor}44`,
                    }
                  : {}),
              }}
              onClick={() => onSelectKey(k)}
              onDragOver={(e) => {
                if (onDropKeycode) e.preventDefault();
              }}
              onDrop={(e) => {
                if (!onDropKeycode) return;
                e.preventDefault();
                const raw = e.dataTransfer.getData('application/x-mash-keycode');
                if (raw) {
                  try {
                    const parsed = JSON.parse(raw) as { code?: string };
                    if (parsed.code) onDropKeycode(k, parsed.code);
                  } catch {
                    // ignore invalid drag payload
                  }
                }
              }}
            >
              <span className="kb-key-top">{k.value}</span>
              {!colorMode && decoded && (
                <span className="kb-key-assigned">{decoded.label}</span>
              )}
              {colorMode && (
                <span
                  className="kb-key-led-dot"
                  style={{ backgroundColor: hasLedGlow ? ledColor : 'transparent' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
