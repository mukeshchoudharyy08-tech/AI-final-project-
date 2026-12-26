import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { Button, Modal } from './Primitives';

export function ImageCropperModal({
  open,
  file,
  onClose,
  onCropComplete,
}: {
  open: boolean;
  file: File | null;
  onClose: () => void;
  onCropComplete: (croppedFile: File) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (!file) {
      setImg(null);
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      setImg(image);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
    };
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 280;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0A0A0D';
    ctx.fillRect(0, 0, size, size);

    const baseScale = Math.max(size / img.width, size / img.height);
    const drawW = img.width * baseScale * zoom;
    const drawH = img.height * baseScale * zoom;
    const x = (size - drawW) / 2 + offsetX;
    const y = (size - drawH) / 2 + offsetY;
    ctx.drawImage(img, x, y, drawW, drawH);
  }, [img, zoom, offsetX, offsetY]);

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        onCropComplete(new File([blob], 'avatar-cropped.png', { type: 'image/png' }));
      },
      'image/png',
      0.92
    );
  };

  return (
    <Modal open={open} onClose={onClose} title="Crop Profile Picture" maxWidth="max-w-md">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-[280px] h-[280px] rounded-2xl overflow-hidden border border-[var(--bn-border)] bg-[#0A0A0D]">
          <canvas ref={canvasRef} width={280} height={280} className="block w-full h-full" />
          <div className="pointer-events-none absolute inset-1 rounded-full border-2 border-white/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.38)]" />
        </div>
        <div className="w-full space-y-2.5">
          <div className="flex items-center gap-3">
            <ZoomOut className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
            <input
              type="range"
              min="1"
              max="2.5"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-zinc-300"
              aria-label="Zoom"
            />
            <ZoomIn className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs text-[var(--bn-text-muted)]">
            <label className="flex flex-col gap-1">
              Horizontal
              <input
                type="range"
                min="-100"
                max="100"
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="accent-zinc-300"
              />
            </label>
            <label className="flex flex-col gap-1">
              Vertical
              <input
                type="range"
                min="-100"
                max="100"
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="accent-zinc-300"
              />
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 w-full pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Use Cropped Photo</Button>
        </div>
      </div>
    </Modal>
  );
}
