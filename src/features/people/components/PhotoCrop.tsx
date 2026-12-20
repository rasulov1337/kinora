import { useLanguage } from "@/i18n/LanguageProvider.tsx";
import styles from "./PhotoCrop.module.css";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

export async function decodePhoto(file: File) {
  try {
    return await createImageBitmap(file);
  } catch (error) {
    const { isHeic, heicTo } = await import("heic-to");
    if (!/\.(heic|heif)$/i.test(file.name) && !(await isHeic(file)))
      throw error;
    return heicTo({ blob: file, type: "bitmap" });
  }
}

const portraitSize = 256;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function PhotoCrop({
  image,
  onCancel,
  onApply,
}: {
  image: ImageBitmap;
  onCancel: () => void;
  onApply: (photo: string) => void;
}) {
  const { t } = useLanguage();

  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<{
    clientX: number;
    clientY: number;
    position: { x: number; y: number };
  } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0.5, y: 0.5 });
  const shortSide = Math.min(image.width, image.height);
  const maxZoom = Math.max(1, shortSide / portraitSize);
  const size = shortSide / zoom;
  const travelX = image.width - size;
  const travelY = image.height - size;
  const x = travelX * position.x;
  const y = travelY * position.y;
  function changeZoom(next: number) {
    // Keep the same point under the center until an image edge is reached.
    const nextSize = shortSide / next;
    function recenter(origin: number, length: number) {
      const travel = length - nextSize;
      return travel ? clamp((origin + (size - nextSize) / 2) / travel) : 0.5;
    }
    setPosition({ x: recenter(x, image.width), y: recenter(y, image.height) });
    setZoom(next);
  }

  const drawCrop = useCallback(
    (target: HTMLCanvasElement) => {
      const ctx = target.getContext("2d");
      if (!ctx) throw Error("Canvas unavailable");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, x, y, size, size, 0, 0, target.width, target.height);
    },
    [image, x, y, size],
  );

  useLayoutEffect(() => {
    if (canvas.current) drawCrop(canvas.current);
  }, [drawCrop]);

  function apply() {
    const output = document.createElement("canvas");
    output.width = output.height = portraitSize;
    drawCrop(output);
    onApply(output.toDataURL("image/jpeg", 0.87));
  }

  return (
    <dialog
      className={styles.photoCrop}
      aria-labelledby="photoCropTitle"
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
    >
      <div className={styles.photoCropContent}>
        <h2 id="photoCropTitle">{t("Crop profile photo")}</h2>
        <p>
          {maxZoom > 1
            ? t("Drag the photo to position it. Zoom in for a closer crop.")
            : t("This photo is already at full resolution for the portrait.")}
        </p>
        <div className={styles.photoCropPreview}>
          <canvas
            ref={canvas}
            width={880}
            height={880}
            role="img"
            aria-label={t("Cropped portrait preview")}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer.current = {
                clientX: event.clientX,
                clientY: event.clientY,
                position,
              };
            }}
            onPointerMove={(event) => {
              if (!pointer.current || !event.isPrimary) return;
              const start = pointer.current;
              const rect = event.currentTarget.getBoundingClientRect();
              const dx = ((event.clientX - start.clientX) * size) / rect.width;
              const dy = ((event.clientY - start.clientY) * size) / rect.height;
              setPosition({
                x: travelX ? clamp(start.position.x - dx / travelX) : 0.5,
                y: travelY ? clamp(start.position.y - dy / travelY) : 0.5,
              });
            }}
            onLostPointerCapture={() => {
              pointer.current = null;
            }}
          />
        </div>
        <label>
          <span>
            {t("Zoom ·")} {Number(zoom.toFixed(2))}×
          </span>
          <input
            type="range"
            min={1}
            aria-label={t("Zoom")}
            max={maxZoom}
            disabled={maxZoom === 1}
            step="any"
            value={zoom}
            onChange={(e) => changeZoom(e.target.valueAsNumber)}
          />
        </label>
        {(
          [
            ["x", t("Horizontal position"), travelX],
            ["y", t("Vertical position"), travelY],
          ] as const
        ).map(([axis, label, travel]) => (
          <label key={axis}>
            {label}
            <input
              type="range"
              min={0}
              max={1}
              step="any"
              disabled={!travel}
              value={position[axis]}
              onChange={(e) => {
                const value = e.target.valueAsNumber;
                setPosition((current) => ({ ...current, [axis]: value }));
              }}
            />
          </label>
        ))}
        <div className="row">
          <button type="button" onClick={onCancel}>
            {t("Cancel")}
          </button>
          <button type="button" className="primary" onClick={apply}>
            {t("Use photo")}
          </button>
        </div>
      </div>
    </dialog>
  );
}
