'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, RotateCw, RotateCcw, Check, RefreshCw } from 'lucide-react';

interface FreeFormCropModalProps {
  open: boolean;
  imageSrc: string | null;
  sectionTitle: string;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => void;
}

interface CropBox {
  x: number; // percentage 0..100
  y: number;
  w: number;
  h: number;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

export function FreeFormCropModal({
  open,
  imageSrc,
  sectionTitle,
  onClose,
  onCropComplete,
}: FreeFormCropModalProps) {
  const [rotation, setRotation] = useState(0);
  const [box, setBox] = useState<CropBox>({ x: 10, y: 10, w: 80, h: 80 });
  const [saving, setSaving] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startBox: CropBox;
  }>({ handle: null, startX: 0, startY: 0, startBox: { x: 10, y: 10, w: 80, h: 80 } });

  useEffect(() => {
    if (open) {
      setRotation(0);
      setBox({ x: 8, y: 8, w: 84, h: 84 });
    }
  }, [open, imageSrc]);

  if (!open || !imageSrc) return null;

  const startDrag = (handle: DragHandle, clientX: number, clientY: number) => {
    dragRef.current = {
      handle,
      startX: clientX,
      startY: clientY,
      startBox: { ...box },
    };
  };

  const onPointerMove = (clientX: number, clientY: number) => {
    const { handle, startX, startY, startBox } = dragRef.current;
    if (!handle || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const dx = ((clientX - startX) / rect.width) * 100;
    const dy = ((clientY - startY) / rect.height) * 100;
    const minSize = 15;

    let { x, y, w, h } = startBox;

    if (handle === 'move') {
      x = Math.max(0, Math.min(100 - w, x + dx));
      y = Math.max(0, Math.min(100 - h, y + dy));
    } else if (handle === 'nw') {
      const nx = Math.max(0, Math.min(startBox.x + startBox.w - minSize, startBox.x + dx));
      const ny = Math.max(0, Math.min(startBox.y + startBox.h - minSize, startBox.y + dy));
      w = startBox.x + startBox.w - nx;
      h = startBox.y + startBox.h - ny;
      x = nx;
      y = ny;
    } else if (handle === 'ne') {
      const ny = Math.max(0, Math.min(startBox.y + startBox.h - minSize, startBox.y + dy));
      w = Math.max(minSize, Math.min(100 - startBox.x, startBox.w + dx));
      h = startBox.y + startBox.h - ny;
      y = ny;
    } else if (handle === 'sw') {
      const nx = Math.max(0, Math.min(startBox.x + startBox.w - minSize, startBox.x + dx));
      w = startBox.x + startBox.w - nx;
      h = Math.max(minSize, Math.min(100 - startBox.y, startBox.h + dy));
      x = nx;
    } else if (handle === 'se') {
      w = Math.max(minSize, Math.min(100 - startBox.x, startBox.w + dx));
      h = Math.max(minSize, Math.min(100 - startBox.y, startBox.h + dy));
    }

    setBox({ x, y, w, h });
  };

  const stopDrag = () => {
    dragRef.current.handle = null;
  };

  const handleSave = async () => {
    const imgEl = imgRef.current;
    if (!imgEl) return;
    setSaving(true);
    try {
      // 1. Render rotated source onto an offscreen canvas
      const rad = (rotation * Math.PI) / 180;
      const natW = imgEl.naturalWidth;
      const natH = imgEl.naturalHeight;
      const swap = Math.abs(rotation % 180) === 90;
      const rotW = swap ? natH : natW;
      const rotH = swap ? natW : natH;

      const rotCanvas = document.createElement('canvas');
      rotCanvas.width = rotW;
      rotCanvas.height = rotH;
      const rCtx = rotCanvas.getContext('2d');
      if (!rCtx) return;

      rCtx.translate(rotW / 2, rotH / 2);
      rCtx.rotate(rad);
      rCtx.drawImage(imgEl, -natW / 2, -natH / 2);

      // 2. Crop the percentage box from the rotated image
      const sx = Math.round((box.x / 100) * rotW);
      const sy = Math.round((box.y / 100) * rotH);
      const sw = Math.max(10, Math.round((box.w / 100) * rotW));
      const sh = Math.max(10, Math.round((box.h / 100) * rotH));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = sw;
      outCanvas.height = sh;
      const oCtx = outCanvas.getContext('2d');
      if (!oCtx) return;

      oCtx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
      onCropComplete(outCanvas.toDataURL('image/jpeg', 0.92));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3"
      onMouseMove={(e) => onPointerMove(e.clientX, e.clientY)}
      onMouseUp={stopDrag}
      onTouchMove={(e) => {
        if (e.touches[0]) onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={stopDrag}
    >
      <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Crop Design Photo</h3>
            <p className="text-[11px] text-gray-500">
              {sectionTitle} • Drag any of the 4 corners freely
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Free-Form Crop Area */}
        <div className="bg-[#111B21] p-4 flex items-center justify-center min-h-[300px] select-none">
          <div
            ref={containerRef}
            className="relative inline-block max-h-[340px] overflow-hidden touch-none"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              draggable={false}
              style={{ transform: `rotate(${rotation}deg)` }}
              className="max-h-[320px] max-w-full object-contain block transition-transform duration-150"
            />

            {/* Darkened outside mask + 4-corner draggable box */}
            <div
              onMouseDown={(e) => {
                e.stopPropagation();
                startDrag('move', e.clientX, e.clientY);
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
                if (e.touches[0]) startDrag('move', e.touches[0].clientX, e.touches[0].clientY);
              }}
              style={{
                left: `${box.x}%`,
                top: `${box.y}%`,
                width: `${box.w}%`,
                height: `${box.h}%`,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
              }}
              className="absolute border-2 border-white cursor-move"
            >
              {/* Grid lines */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                <div className="border-r border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-r border-b border-white/30" />
                <div className="border-b border-white/30" />
                <div className="border-r border-white/30" />
                <div className="border-r border-white/30" />
                <div />
              </div>

              {/* 4 Corner Handles */}
              {(
                [
                  { id: 'nw', cls: '-top-2 -left-2 cursor-nwse-resize' },
                  { id: 'ne', cls: '-top-2 -right-2 cursor-nesw-resize' },
                  { id: 'sw', cls: '-bottom-2 -left-2 cursor-nesw-resize' },
                  { id: 'se', cls: '-bottom-2 -right-2 cursor-nwse-resize' },
                ] as const
              ).map((h) => (
                <div
                  key={h.id}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    startDrag(h.id, e.clientX, e.clientY);
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    if (e.touches[0]) startDrag(h.id, e.touches[0].clientX, e.touches[0].clientY);
                  }}
                  className={`absolute w-4 h-4 bg-[#5B43EE] border-2 border-white rounded-full shadow ${h.cls}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Rotate & Reset Controls */}
        <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-700"
            >
              <RotateCcw className="w-3.5 h-3.5" /> -90°
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-700"
            >
              <RotateCw className="w-3.5 h-3.5" /> +90°
            </button>
            <button
              type="button"
              onClick={() => {
                setRotation(0);
                setBox({ x: 8, y: 8, w: 84, h: 84 });
              }}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-700"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3.5 bg-white border-t border-gray-200 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-full bg-[#5B43EE] hover:bg-[#4A34D4] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save & Upload'}
          </button>
        </div>
      </div>
    </div>
  );
}
