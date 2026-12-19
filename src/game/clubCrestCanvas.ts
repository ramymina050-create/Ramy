// Shared HTML5 Canvas renderer for authentic club crests on 3D jerseys
// Mirrors the exact colors and iconic emblems used in clubBadges.tsx

export interface CrestDrawOptions {
  clubId?: string;
  teamName?: string;
  primaryHex?: string;
  trimHex?: string;
  size?: number;
}

function resolveCrestKey(clubId?: string, teamName?: string): string {
  const id = (clubId || '').toLowerCase();
  const name = (teamName || '').toLowerCase();
  if (id.includes('ahly') || name.includes('الأهلي') || name.includes('ahly')) return 'ahly';
  if (id.includes('zamalek') || name.includes('الزمالك') || name.includes('zamalek')) return 'zamalek';
  if (id.includes('pyramids') || name.includes('بيراميدز') || name.includes('pyramids')) return 'pyramids';
  if (id.includes('ismaily') || name.includes('الإسماعيلي') || name.includes('الدراويش')) return 'ismaily';
  if (id.includes('masry') || name.includes('المصري')) return 'masry';
  if (id.includes('smouha') || name.includes('سموحة')) return 'smouha';
  if (id.includes('enppi') || name.includes('إنبي')) return 'enppi';
  if (id.includes('ittihad') || name.includes('الاتحاد')) return 'ittihad';
  if (id.includes('ceramica') || name.includes('سيراميكا')) return 'ceramica';
  if (id.includes('real') || name.includes('ريال مدريد')) return 'real_madrid';
  if (id.includes('barcelona') || name.includes('برشلونة')) return 'barcelona';
  if (id.includes('liverpool') || name.includes('ليفربول')) return 'liverpool';
  if (id.includes('city') || name.includes('مانشستر سيتي')) return 'man_city';
  if (id.includes('egypt') || name.includes('منتخب مصر') || name === 'مصر') return 'egypt';
  return 'default';
}

function drawShieldPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.78, cy - r * 0.72);
  ctx.lineTo(cx + r * 0.78, cy - r * 0.72);
  ctx.lineTo(cx + r * 0.78, cy + r * 0.05);
  ctx.quadraticCurveTo(cx + r * 0.65, cy + r * 0.72, cx, cy + r * 0.96);
  ctx.quadraticCurveTo(cx - r * 0.65, cy + r * 0.72, cx - r * 0.78, cy + r * 0.05);
  ctx.closePath();
}

export function drawClubCrestOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  opts: CrestDrawOptions
) {
  const key = resolveCrestKey(opts.clubId, opts.teamName);
  const r = size * 0.5;
  ctx.save();

  if (key === 'ahly') {
    // Red + Gold shield with Eagle & stars & 1907
    drawShieldPath(ctx, cx, cy + r * 0.06, r * 0.88);
    ctx.fillStyle = '#c8102e';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    // Inner diagonal sheen
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(cx - r * 0.55, cy - r * 0.45, r * 1.1, r * 0.18);

    // Top stars
    ctx.fillStyle = '#fde047';
    for (const dx of [-0.42, 0, 0.42]) {
      ctx.beginPath();
      ctx.arc(cx + dx * r, cy - r * 0.72, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
    // Golden eagle silhouette
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.25);
    ctx.lineTo(cx + r * 0.48, cy - r * 0.02);
    ctx.lineTo(cx + r * 0.22, cy + r * 0.15);
    ctx.lineTo(cx + r * 0.14, cy + r * 0.46);
    ctx.lineTo(cx, cy + r * 0.34);
    ctx.lineTo(cx - r * 0.14, cy + r * 0.46);
    ctx.lineTo(cx - r * 0.22, cy + r * 0.15);
    ctx.lineTo(cx - r * 0.48, cy - r * 0.02);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(8, Math.round(r * 0.26))}px Cairo, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1907', cx, cy + r * 0.65);
  } else if (key === 'zamalek') {
    // White shield with two red horizontal bands & archer figure
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.strokeStyle = '#dc2626';
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - r * 0.64, cy - r * 0.2, r * 1.28, r * 0.13);
    ctx.fillRect(cx - r * 0.64, cy + r * 0.08, r * 1.28, r * 0.13);

    // Stylized archer bow
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(1.2, r * 0.08);
    ctx.beginPath();
    ctx.arc(cx - r * 0.05, cy - r * 0.1, r * 0.32, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.12, cy - r * 0.1);
    ctx.lineTo(cx + r * 0.42, cy - r * 0.28);
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.font = `900 ${Math.max(8, Math.round(r * 0.23))}px Cairo, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1911', cx, cy + r * 0.56);
  } else if (key === 'pyramids') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#0f2b6d';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    // Pyramids triangles
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.05, cy - r * 0.38);
    ctx.lineTo(cx + r * 0.48, cy + r * 0.38);
    ctx.lineTo(cx - r * 0.56, cy + r * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.05, cy - r * 0.38);
    ctx.lineTo(cx + r * 0.48, cy + r * 0.38);
    ctx.lineTo(cx - r * 0.05, cy + r * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.22))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PFC', cx, cy + r * 0.63);
  } else if (key === 'ismaily') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.strokeStyle = '#1d4ed8';
    ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(cx - r * 0.62, cy - r * 0.18, r * 1.24, r * 0.28);
    ctx.fillStyle = '#facc15';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.22))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ISC', cx, cy - r * 0.04);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.22))}px Arial, sans-serif`;
    ctx.fillText('1924', cx, cy + r * 0.5);
  } else if (key === 'masry') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#15803d';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.42);
    ctx.lineTo(cx + r * 0.44, cy - r * 0.02);
    ctx.lineTo(cx, cy + r * 0.36);
    ctx.lineTo(cx - r * 0.44, cy - r * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.2))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1920', cx, cy - r * 0.02);
  } else if (key === 'smouha') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.strokeStyle = '#e0f2fe';
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.4, r * 0.1);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.5, cy + r * 0.05);
    ctx.quadraticCurveTo(cx - r * 0.2, cy - r * 0.3, cx, cy + r * 0.05);
    ctx.quadraticCurveTo(cx + r * 0.2, cy + r * 0.35, cx + r * 0.5, cy + r * 0.05);
    ctx.stroke();
  } else if (key === 'enppi') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#1d4ed8';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.strokeStyle = '#f97316';
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.fillRect(cx - r * 0.62, cy - r * 0.14, r * 1.24, r * 0.32);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.22))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ENPPI', cx, cy + r * 0.02);
  } else if (key === 'real_madrid') {
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.08, r * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();
    // Diagonal blue sash
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.48, cy + r * 0.42);
    ctx.lineTo(cx + r * 0.48, cy - r * 0.25);
    ctx.stroke();
    // Gold crown
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy - r * 0.56);
    ctx.lineTo(cx - r * 0.2, cy - r * 0.88);
    ctx.lineTo(cx, cy - r * 0.62);
    ctx.lineTo(cx + r * 0.2, cy - r * 0.88);
    ctx.lineTo(cx + r * 0.42, cy - r * 0.56);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'barcelona') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#1e3a8a';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.strokeStyle = '#facc15';
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - r * 0.58, cy - r * 0.6, r * 0.58, r * 0.56);
    ctx.fillRect(cx - r * 0.12, cy + r * 0.08, r * 0.24, r * 0.65);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cx - r * 0.62, cy - r * 0.04, r * 1.24, r * 0.18);
    ctx.fillStyle = '#111827';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.21))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FCB', cx, cy + r * 0.05);
  } else if (key === 'liverpool') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#b91c1c';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.strokeStyle = '#fde047';
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.24, r * 0.38, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(7, Math.round(r * 0.22))}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LFC', cx, cy + r * 0.56);
  } else if (key === 'man_city') {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    drawShieldPath(ctx, cx, cy + r * 0.04, r * 0.45);
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.22, cy - r * 0.02);
    ctx.lineTo(cx + r * 0.22, cy - r * 0.02);
    ctx.lineTo(cx + r * 0.14, cy + r * 0.16);
    ctx.lineTo(cx - r * 0.14, cy + r * 0.16);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'egypt') {
    drawShieldPath(ctx, cx, cy, r * 0.9);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.1);
    ctx.strokeStyle = '#facc15';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - r * 0.62, cy - r * 0.18, r * 1.24, r * 0.36);
    ctx.fillStyle = '#111827';
    ctx.fillRect(cx - r * 0.52, cy + r * 0.22, r * 1.04, r * 0.36);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawShieldPath(ctx, cx, cy, r * 0.88);
    ctx.fillStyle = opts.primaryHex || '#dc2626';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.11);
    ctx.strokeStyle = opts.trimHex || '#facc15';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = opts.primaryHex || '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
