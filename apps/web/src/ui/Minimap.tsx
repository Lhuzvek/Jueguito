import { useEffect, useRef, type CSSProperties, type ReactElement } from "react";
import { VISIBLE_TILES_W, VISIBLE_TILES_H, MINIMAP_PX } from "../config/render";
import { entityStore } from "../net/entityStore";

interface Props {
  blockedTiles: Set<string>;
  mapWidth: number;
  mapHeight: number;
  /** Menos chrome — para tarjeta HUD. */
  compact?: boolean;
}

/* ── Minimap-local colors ── */
const BG = "#0d0d1a";
const BLOCKED = "#1e0e16";
const SELF_CLR = "#4ecca3";
const OTHER_CLR = "#b83d58";
const VIEW_STROKE = "rgba(78, 204, 163, 0.35)";

const HEADING_DX = [0, 1, 0, -1];
const HEADING_DY = [-1, 0, 1, 0];

export function Minimap({ blockedTiles, mapWidth, mapHeight, compact }: Props): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blockedRef = useRef(blockedTiles);
  blockedRef.current = blockedTiles;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scaleX = MINIMAP_PX / mapWidth;
    const scaleY = MINIMAP_PX / mapHeight;

    function draw(): void {
      if (!ctx) return;

      /* Background */
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, MINIMAP_PX, MINIMAP_PX);

      /* Blocked tiles */
      ctx.fillStyle = BLOCKED;
      const tw = Math.ceil(scaleX);
      const th = Math.ceil(scaleY);
      for (const k of blockedRef.current) {
        const [xs, ys] = k.split(",");
        ctx.fillRect(Number(xs) * scaleX, Number(ys) * scaleY, tw, th);
      }

      /* Entities */
      const entities = entityStore.getAll();
      let selfEntity: (typeof entities)[number] | null = null;

      for (const e of entities) {
        if (e.isSelf) { selfEntity = e; continue; }

        const cx = (e.position.x + 0.5) * scaleX;
        const cy = (e.position.y + 0.5) * scaleY;
        ctx.fillStyle = OTHER_CLR;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(scaleX * 0.8, 2), 0, Math.PI * 2);
        ctx.fill();
      }

      /* Viewport rectangle */
      if (selfEntity) {
        const vx = (selfEntity.position.x - VISIBLE_TILES_W / 2 + 0.5) * scaleX;
        const vy = (selfEntity.position.y - VISIBLE_TILES_H / 2 + 0.5) * scaleY;
        const vw = VISIBLE_TILES_W * scaleX;
        const vh = VISIBLE_TILES_H * scaleY;
        ctx.strokeStyle = VIEW_STROKE;
        ctx.lineWidth = 1;
        ctx.strokeRect(vx, vy, vw, vh);
      }

      /* Self (drawn last, always on top) */
      if (selfEntity) {
        const cx = (selfEntity.position.x + 0.5) * scaleX;
        const cy = (selfEntity.position.y + 0.5) * scaleY;
        const r = Math.max(scaleX * 1.2, 3);

        ctx.fillStyle = SELF_CLR;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        /* Heading line */
        const hdx = HEADING_DX[selfEntity.heading] ?? 0;
        const hdy = HEADING_DY[selfEntity.heading] ?? 0;
        ctx.strokeStyle = SELF_CLR;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + hdx * r * 2, cy + hdy * r * 2);
        ctx.stroke();
      }
    }

    draw();
    return entityStore.subscribe(draw);
  }, [mapWidth, mapHeight]);

  return (
    <div style={compact ? wrapperCompact : wrapper}>
      {!compact ? <div style={title}>Minimap</div> : (
        <div style={titleCompact}>Mapa</div>
      )}
      <canvas
        ref={canvasRef}
        width={MINIMAP_PX}
        height={MINIMAP_PX}
        style={compact ? canvasCompact : canvasStyle}
      />
    </div>
  );
}

const wrapper: CSSProperties = {
  background: "#131325",
  border: "1px solid #252540",
  borderRadius: 8,
  padding: 8,
};

const wrapperCompact: CSSProperties = {
  background: "rgba(0,0,0,0.25)",
  border: "1px solid rgba(255,255,255,0.06)",
  borderRadius: 10,
  padding: 4,
};

const title: CSSProperties = {
  fontSize: 11,
  color: "#666",
  marginBottom: 6,
  textTransform: "uppercase",
  letterSpacing: 1,
};

const titleCompact: CSSProperties = {
  fontSize: 9,
  fontWeight: 700,
  color: "rgba(255,255,255,0.35)",
  marginBottom: 4,
  textTransform: "uppercase",
  letterSpacing: 1.2,
};

const canvasStyle: CSSProperties = {
  display: "block",
  borderRadius: 4,
  width: "100%",
};

const canvasCompact: CSSProperties = {
  display: "block",
  borderRadius: 8,
  width: "100%",
  maxWidth: 200,
  height: "auto",
  margin: "0 auto",
};
