/**
 * Lightweight, zero-dependency 3D/2D isometric projection & canvas helpers
 * for DevOpsKit interactive simulators. Supports drag-to-orbit in 3D and flat 2D view.
 */

export interface IsoCamera {
  cx: number;
  cy: number;
  scale: number;
  /** Radians around vertical Y axis (default ~0.68) */
  yaw: number;
  /** Radians vertical tilt (default ~0.58 for 3D, ~1.48 for top-down 2D) */
  pitch: number;
  mode: "3d" | "2d";
}

export interface Vec3 {
  x: number;
  y: number; // height (up)
  z: number;
}

export function project(cam: IsoCamera, p: Vec3): { sx: number; sy: number; depth: number } {
  if (cam.mode === "2d") {
    return {
      sx: cam.cx + p.x * cam.scale * 1.15,
      sy: cam.cy + p.z * cam.scale * 1.05 - p.y * cam.scale * 0.25,
      depth: p.z,
    };
  }
  const cosY = Math.cos(cam.yaw);
  const sinY = Math.sin(cam.yaw);
  const rx = p.x * cosY - p.z * sinY;
  const rz = p.x * sinY + p.z * cosY;

  const cosP = Math.cos(cam.pitch);
  const sinP = Math.sin(cam.pitch);
  const sy = cam.cy + (rz * sinP - p.y * cosP) * cam.scale;
  const sx = cam.cx + rx * cam.scale;
  return { sx, sy, depth: rz };
}

export function drawGridFloor(
  ctx: CanvasRenderingContext2D,
  cam: IsoCamera,
  halfExtent = 5,
  step = 1,
  dark = true
) {
  ctx.save();
  ctx.strokeStyle = dark ? "rgba(51, 65, 85, 0.38)" : "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1;

  for (let i = -halfExtent; i <= halfExtent; i += step) {
    const a = project(cam, { x: i, y: 0, z: -halfExtent });
    const b = project(cam, { x: i, y: 0, z: halfExtent });
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();

    const c = project(cam, { x: -halfExtent, y: 0, z: i });
    const d = project(cam, { x: halfExtent, y: 0, z: i });
    ctx.beginPath();
    ctx.moveTo(c.sx, c.sy);
    ctx.lineTo(d.sx, d.sy);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPrism(
  ctx: CanvasRenderingContext2D,
  cam: IsoCamera,
  cx: number,
  cz: number,
  w: number,
  d: number,
  h: number,
  colors: { top: string; left: string; right: string; stroke?: string; glow?: string },
  baseY = 0
) {
  const hw = w / 2;
  const hd = d / 2;
  const y0 = baseY;
  const y1 = baseY + Math.max(0.05, h);

  const p000 = project(cam, { x: cx - hw, y: y0, z: cz - hd });
  const p100 = project(cam, { x: cx + hw, y: y0, z: cz - hd });
  const p101 = project(cam, { x: cx + hw, y: y0, z: cz + hd });
  const p001 = project(cam, { x: cx - hw, y: y0, z: cz + hd });

  const p010 = project(cam, { x: cx - hw, y: y1, z: cz - hd });
  const p110 = project(cam, { x: cx + hw, y: y1, z: cz - hd });
  const p111 = project(cam, { x: cx + hw, y: y1, z: cz + hd });
  const p011 = project(cam, { x: cx - hw, y: y1, z: cz + hd });

  const poly = (pts: { sx: number; sy: number }[], fill: string, stroke?: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].sx, pts[0].sy);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  };

  ctx.save();
  if (colors.glow) {
    ctx.shadowColor = colors.glow;
    ctx.shadowBlur = 12;
  }

  if (cam.mode === "2d") {
    poly([p010, p110, p111, p011], colors.top, colors.stroke);
    ctx.restore();
    return;
  }

  // Draw the two front-facing side faces based on yaw quadrant
  const faces = [
    { pts: [p001, p101, p111, p011], depth: (p001.depth + p101.depth) / 2, fill: colors.right },
    { pts: [p100, p101, p111, p110], depth: (p100.depth + p101.depth) / 2, fill: colors.left },
    { pts: [p000, p001, p011, p010], depth: (p000.depth + p001.depth) / 2, fill: colors.left },
    { pts: [p000, p100, p110, p010], depth: (p000.depth + p100.depth) / 2, fill: colors.right },
  ].sort((a, b) => a.depth - b.depth);

  // Draw the 2 nearest side faces
  poly(faces[2].pts, faces[2].fill, colors.stroke);
  poly(faces[3].pts, faces[3].fill, colors.stroke);
  // Top face
  poly([p010, p110, p111, p011], colors.top, colors.stroke);
  ctx.restore();
}

export function drawLink3D(
  ctx: CanvasRenderingContext2D,
  cam: IsoCamera,
  a: Vec3,
  b: Vec3,
  color: string,
  width = 1.5
) {
  const pa = project(cam, a);
  const pb = project(cam, b);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(pa.sx, pa.sy);
  ctx.lineTo(pb.sx, pb.sy);
  ctx.stroke();
  ctx.restore();
}

export function drawGlowingOrb(
  ctx: CanvasRenderingContext2D,
  cam: IsoCamera,
  p: Vec3,
  radius: number,
  color: string
) {
  const pt = project(cam, p);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(pt.sx, pt.sy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(pt.sx - radius * 0.25, pt.sy - radius * 0.25, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawLabelPill(
  ctx: CanvasRenderingContext2D,
  cam: IsoCamera,
  p: Vec3,
  title: string,
  subtitle?: string,
  dark = true
) {
  const pt = project(cam, p);
  ctx.save();
  ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
  const w1 = ctx.measureText(title).width;
  ctx.font = "500 9.5px ui-monospace, SFMono-Regular, monospace";
  const w2 = subtitle ? ctx.measureText(subtitle).width : 0;
  const padX = 9;
  const boxW = Math.max(w1, w2) + padX * 2;
  const boxH = subtitle ? 30 : 20;
  const x = pt.sx - boxW / 2;
  const y = pt.sy - boxH - 6;

  ctx.fillStyle = dark ? "rgba(15, 23, 42, 0.9)" : "rgba(255, 255, 255, 0.95)";
  ctx.strokeStyle = dark ? "rgba(100, 116, 139, 0.45)" : "rgba(148, 163, 184, 0.7)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 6);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = dark ? "#f8fafc" : "#0f172a";
  ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(title, pt.sx, subtitle ? y + 10 : y + boxH / 2);

  if (subtitle) {
    ctx.fillStyle = dark ? "#94a3b8" : "#475569";
    ctx.font = "500 9.5px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText(subtitle, pt.sx, y + 22);
  }
  ctx.restore();
}
