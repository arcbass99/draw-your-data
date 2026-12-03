import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import type { Annotation } from '@/types/project';
import { renderRichSvgText } from '@/engine/typography/richTextSvg';
import {
  pauseProjectHistory,
  resumeProjectHistory,
  useProjectStore,
} from '@/store/useProjectStore';
import { useUiStore } from '@/store/useUiStore';

export interface AnnotationLayerProps {
  annotations: Annotation[];
  inkColor: string;
}

type DragTarget =
  | { kind: 'text'; id: string; startX: number; startY: number; origX: number; origY: number }
  | { kind: 'box-move'; id: string; startX: number; startY: number; origX: number; origY: number }
  | {
      kind: 'box-resize';
      id: string;
      startX: number;
      startY: number;
      origW: number;
      origH: number;
    }
  | {
      kind: 'arrow-move';
      id: string;
      startX: number;
      startY: number;
      origFrom: { x: number; y: number };
      origTo: { x: number; y: number };
    }
  | { kind: 'arrow-from'; id: string; startX: number; startY: number; origFrom: { x: number; y: number } }
  | { kind: 'arrow-to'; id: string; startX: number; startY: number; origTo: { x: number; y: number } }
  | {
      kind: 'bracket-move';
      id: string;
      startX: number;
      startY: number;
      origX1: number;
      origX2: number;
      origY: number;
    }
  | { kind: 'bracket-x1'; id: string; startX: number; startY: number; origX1: number; origY: number }
  | { kind: 'bracket-x2'; id: string; startX: number; startY: number; origX2: number; origY: number };

function clientToSvgPoint(
  svgEl: SVGSVGElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const ctm = svgEl.getScreenCTM?.();
  if (ctm) {
    const pt = svgEl.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  }
  const rect = svgEl.getBoundingClientRect();
  const vb = (svgEl.getAttribute('viewBox') ?? '0 0 1600 900').split(/\s+/).map(Number);
  const scaleX = (vb[2] || 1600) / Math.max(1, rect.width);
  const scaleY = (vb[3] || 900) / Math.max(1, rect.height);
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  };
}

/**
 * Interactive pure-SVG Annotation Layer rendered inside `#imd-export-root`.
 * Supports drag-repositioning & resizing for callout arrows, highlight boxes, and free text.
 * Selection handles are tagged `data-editor-only="true"` and stripped cleanly on export.
 */
export function AnnotationLayer({ annotations, inkColor }: AnnotationLayerProps) {
  const dragRef = useRef<DragTarget | null>(null);
  const updateAnnotation = useProjectStore((s) => s.updateAnnotation);
  const isAnnotationMode = useUiStore((s) => s.isAnnotationMode);
  const selectedAnnotationId = useUiStore((s) => s.selectedAnnotationId);
  const setSelectedAnnotationId = useUiStore((s) => s.setSelectedAnnotationId);
  const setAnnotationMode = useUiStore((s) => s.setAnnotationMode);

  const startDrag = (
    event: ReactPointerEvent<SVGElement>,
    buildDrag: (pt: { x: number; y: number }) => DragTarget,
    annotationId: string,
  ) => {
    const svgEl = event.currentTarget.ownerSVGElement;
    if (!svgEl) return;

    event.stopPropagation();
    setAnnotationMode(true);
    setSelectedAnnotationId(annotationId);

    const startPt = clientToSvgPoint(svgEl, event.clientX, event.clientY);
    dragRef.current = buildDrag(startPt);
    pauseProjectHistory();

    const handleMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const curPt = clientToSvgPoint(svgEl, moveEvent.clientX, moveEvent.clientY);
      const dx = curPt.x - drag.startX;
      const dy = curPt.y - drag.startY;

      if (drag.kind === 'text') {
        updateAnnotation(drag.id, {
          position: { x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) },
        });
      } else if (drag.kind === 'box-move') {
        updateAnnotation(drag.id, {
          x: Math.round(drag.origX + dx),
          y: Math.round(drag.origY + dy),
        });
      } else if (drag.kind === 'box-resize') {
        updateAnnotation(drag.id, {
          width: Math.max(40, Math.round(drag.origW + dx)),
          height: Math.max(30, Math.round(drag.origH + dy)),
        });
      } else if (drag.kind === 'arrow-move') {
        updateAnnotation(drag.id, {
          from: { x: Math.round(drag.origFrom.x + dx), y: Math.round(drag.origFrom.y + dy) },
          to: { x: Math.round(drag.origTo.x + dx), y: Math.round(drag.origTo.y + dy) },
        });
      } else if (drag.kind === 'arrow-from') {
        updateAnnotation(drag.id, {
          from: { x: Math.round(drag.origFrom.x + dx), y: Math.round(drag.origFrom.y + dy) },
        });
      } else if (drag.kind === 'arrow-to') {
        updateAnnotation(drag.id, {
          to: { x: Math.round(drag.origTo.x + dx), y: Math.round(drag.origTo.y + dy) },
        });
      } else if (drag.kind === 'bracket-move') {
        updateAnnotation(drag.id, {
          x1: Math.round(drag.origX1 + dx),
          x2: Math.round(drag.origX2 + dx),
          y: Math.round(drag.origY + dy),
        });
      } else if (drag.kind === 'bracket-x1') {
        updateAnnotation(drag.id, {
          x1: Math.round(drag.origX1 + dx),
          y: Math.round(drag.origY + dy),
        });
      } else if (drag.kind === 'bracket-x2') {
        updateAnnotation(drag.id, {
          x2: Math.round(drag.origX2 + dx),
          y: Math.round(drag.origY + dy),
        });
      }
    };

    const handleUp = () => {
      dragRef.current = null;
      resumeProjectHistory();
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  if (annotations.length === 0) {
    return <g id="imd-annotation-layer" />;
  }

  return (
    <g id="imd-annotation-layer">
      <defs>
        {annotations
          .filter((a) => a.type === 'callout-arrow')
          .map((a) => {
            const fill = a.color ?? inkColor;
            return (
              <marker
                key={`mk-${a.id}`}
                id={`imd-arrow-${a.id}`}
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill={fill} />
              </marker>
            );
          })}
      </defs>

      {annotations.map((ann) => {
        const stroke = ann.color ?? inkColor;
        const isSelected = isAnnotationMode && selectedAnnotationId === ann.id;

        if (ann.type === 'callout-arrow') {
          return (
            <g key={ann.id} data-annotation-id={ann.id} data-annotation-type="callout-arrow">
              <g
                style={{ cursor: 'move' }}
                onPointerDown={(e) =>
                  startDrag(
                    e,
                    (pt) => ({
                      kind: 'arrow-move',
                      id: ann.id,
                      startX: pt.x,
                      startY: pt.y,
                      origFrom: { ...ann.from },
                      origTo: { ...ann.to },
                    }),
                    ann.id,
                  )
                }
              >
                {/* Invisible wider hit-target for effortless dragging */}
                <line
                  x1={ann.from.x}
                  y1={ann.from.y}
                  x2={ann.to.x}
                  y2={ann.to.y}
                  stroke="transparent"
                  strokeWidth={16}
                />
                <line
                  x1={ann.from.x}
                  y1={ann.from.y}
                  x2={ann.to.x}
                  y2={ann.to.y}
                  stroke={stroke}
                  strokeWidth={2.5}
                  markerEnd={`url(#imd-arrow-${ann.id})`}
                />
                <text
                  x={ann.from.x}
                  y={ann.from.y - 10}
                  fill={stroke}
                  fontSize={16}
                  fontWeight={700}
                >
                  {renderRichSvgText(ann.text)}
                </text>
              </g>

              {isSelected ? (
                <g data-editor-only="true">
                  <circle
                    cx={ann.from.x}
                    cy={ann.from.y}
                    r={7}
                    fill="#FFFFFF"
                    stroke="#2563EB"
                    strokeWidth={2}
                    style={{ cursor: 'grab' }}
                    onPointerDown={(e) =>
                      startDrag(
                        e,
                        (pt) => ({
                          kind: 'arrow-from',
                          id: ann.id,
                          startX: pt.x,
                          startY: pt.y,
                          origFrom: { ...ann.from },
                        }),
                        ann.id,
                      )
                    }
                  />
                  <circle
                    cx={ann.to.x}
                    cy={ann.to.y}
                    r={7}
                    fill="#2563EB"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    style={{ cursor: 'grab' }}
                    onPointerDown={(e) =>
                      startDrag(
                        e,
                        (pt) => ({
                          kind: 'arrow-to',
                          id: ann.id,
                          startX: pt.x,
                          startY: pt.y,
                          origTo: { ...ann.to },
                        }),
                        ann.id,
                      )
                    }
                  />
                </g>
              ) : null}
            </g>
          );
        }

        if (ann.type === 'highlight-box') {
          return (
            <g key={ann.id} data-annotation-id={ann.id} data-annotation-type="highlight-box">
              <g
                style={{ cursor: 'move' }}
                onPointerDown={(e) =>
                  startDrag(
                    e,
                    (pt) => ({
                      kind: 'box-move',
                      id: ann.id,
                      startX: pt.x,
                      startY: pt.y,
                      origX: ann.x,
                      origY: ann.y,
                    }),
                    ann.id,
                  )
                }
              >
                <rect
                  x={ann.x}
                  y={ann.y}
                  width={ann.width}
                  height={ann.height}
                  fill={stroke}
                  fillOpacity={0.14}
                  stroke={stroke}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  rx={8}
                />
                {ann.label ? (
                  <text
                    x={ann.x + 8}
                    y={ann.y - 8}
                    fill={stroke}
                    fontSize={14}
                    fontWeight={700}
                  >
                    {renderRichSvgText(ann.label)}
                  </text>
                ) : null}
              </g>

              {isSelected ? (
                <rect
                  data-editor-only="true"
                  x={ann.x + ann.width - 7}
                  y={ann.y + ann.height - 7}
                  width={14}
                  height={14}
                  rx={3}
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize' }}
                  onPointerDown={(e) =>
                    startDrag(
                      e,
                      (pt) => ({
                        kind: 'box-resize',
                        id: ann.id,
                        startX: pt.x,
                        startY: pt.y,
                        origW: ann.width,
                        origH: ann.height,
                      }),
                      ann.id,
                    )
                  }
                />
              ) : null}
            </g>
          );
        }

        if (ann.type === 'significance-bracket') {
          const left = Math.min(ann.x1, ann.x2);
          const right = Math.max(ann.x1, ann.x2);
          const tick = ann.tickHeight ?? 14;
          const midX = (left + right) / 2;
          const pathD = `M ${left} ${ann.y + tick} L ${left} ${ann.y} L ${right} ${ann.y} L ${right} ${ann.y + tick}`;

          return (
            <g
              key={ann.id}
              data-annotation-id={ann.id}
              data-annotation-type="significance-bracket"
            >
              <g
                style={{ cursor: 'move' }}
                onPointerDown={(e) =>
                  startDrag(
                    e,
                    (pt) => ({
                      kind: 'bracket-move',
                      id: ann.id,
                      startX: pt.x,
                      startY: pt.y,
                      origX1: ann.x1,
                      origX2: ann.x2,
                      origY: ann.y,
                    }),
                    ann.id,
                  )
                }
              >
                {/* Invisible wider hit-target for effortless dragging */}
                <path d={pathD} fill="none" stroke="transparent" strokeWidth={18} />
                <path
                  data-bracket-path="true"
                  d={pathD}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={2.2}
                  strokeLinecap="square"
                />
                <text
                  x={midX}
                  y={ann.y - 8}
                  textAnchor="middle"
                  fill={stroke}
                  fontSize={17}
                  fontWeight={700}
                >
                  {renderRichSvgText(ann.label)}
                </text>
              </g>

              {isSelected ? (
                <g>
                  <circle
                    data-editor-only="true"
                    cx={ann.x1}
                    cy={ann.y}
                    r={7}
                    fill="#FFFFFF"
                    stroke="#2558F5"
                    strokeWidth={2}
                    style={{ cursor: 'ew-resize' }}
                    onPointerDown={(e) =>
                      startDrag(
                        e,
                        (pt) => ({
                          kind: 'bracket-x1',
                          id: ann.id,
                          startX: pt.x,
                          startY: pt.y,
                          origX1: ann.x1,
                          origY: ann.y,
                        }),
                        ann.id,
                      )
                    }
                  />
                  <circle
                    data-editor-only="true"
                    cx={ann.x2}
                    cy={ann.y}
                    r={7}
                    fill="#2558F5"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    style={{ cursor: 'ew-resize' }}
                    onPointerDown={(e) =>
                      startDrag(
                        e,
                        (pt) => ({
                          kind: 'bracket-x2',
                          id: ann.id,
                          startX: pt.x,
                          startY: pt.y,
                          origX2: ann.x2,
                          origY: ann.y,
                        }),
                        ann.id,
                      )
                    }
                  />
                </g>
              ) : null}
            </g>
          );
        }

        return (
          <g
            key={ann.id}
            data-annotation-id={ann.id}
            data-annotation-type="text"
            style={{ cursor: 'move' }}
            onPointerDown={(e) =>
              startDrag(
                e,
                (pt) => ({
                  kind: 'text',
                  id: ann.id,
                  startX: pt.x,
                  startY: pt.y,
                  origX: ann.position.x,
                  origY: ann.position.y,
                }),
                ann.id,
              )
            }
          >
            {isSelected ? (
              <rect
                data-editor-only="true"
                x={ann.position.x - 8}
                y={ann.position.y - (ann.fontSize ?? 18) - 4}
                width={Math.max(80, ann.text.length * 10 + 16)}
                height={(ann.fontSize ?? 18) + 12}
                rx={6}
                fill="none"
                stroke="#2563EB"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            ) : null}
            <text
              x={ann.position.x}
              y={ann.position.y}
              fill={stroke}
              fontSize={ann.fontSize ?? 18}
              fontWeight={700}
            >
              {ann.text}
            </text>
          </g>
        );
      })}
    </g>
  );
}
