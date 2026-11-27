import type { AuditConfig } from '../types/game';
import { formatDuration } from './wordSearch';

export interface CertificateRenderOptions {
  config: AuditConfig;
  candidateName: string;
  wordsCount: number;
  elapsedSeconds: number;
  hintsUsed: number;
  sealImageUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }

    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function slugifyFilename(input: string): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'candidato'
  );
}

/**
 * Generates and downloads a crisp high-resolution PNG image of the official
 * "Certificación Navideña 2026" diploma using pure HTML5 Canvas 2D so it works
 * cleanly on desktop and mobile browsers without Tailwind v4 oklch issues.
 */
export async function downloadCertificatePng(
  opts: CertificateRenderOptions
): Promise<void> {
  if (typeof document === 'undefined') return;

  // Ensure web fonts (Fraunces, Plus Jakarta Sans, JetBrains Mono) are ready
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font readiness fails
    }
  }

  const sealImg = await loadImage(opts.sealImageUrl);

  const width = 1200;
  const padX = 96;
  const innerWidth = width - padX * 2;
  const voucherPadX = 52;
  const voucherInnerWidth = innerWidth - voucherPadX * 2;

  const displayName = opts.candidateName.trim() || opts.config.recipient;
  const certTitle = opts.config.title?.trim() || 'Certificación Navideña 2026';
  const unlockText = opts.config.unlockMessage?.trim() || '';
  const giftTitle = opts.config.giftTitle?.trim() || 'VALE POR UN REGALO SORPRESA';
  const giftMessage = opts.config.giftMessage?.trim() || '';
  const giftCode = opts.config.giftCode?.trim() || '';
  const sender = opts.config.sender?.trim() || 'Tribunal de Certificación Fit-to-Gift';

  // Measure dynamic wrapped text heights on a scratch canvas first
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) return;

  mCtx.font = '700 58px "Fraunces", Georgia, serif';
  const titleLines = wrapText(mCtx, certTitle, innerWidth);

  mCtx.font = '400 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const unlockLines = unlockText ? wrapText(mCtx, unlockText, innerWidth - 20) : [];

  mCtx.font = '700 36px "Fraunces", Georgia, serif';
  const giftTitleLines = wrapText(mCtx, giftTitle, voucherInnerWidth - 190);

  mCtx.font = '400 27px "Plus Jakarta Sans", system-ui, sans-serif';
  const giftMsgLines = giftMessage ? wrapText(mCtx, giftMessage, voucherInnerWidth) : [];

  const headerImgHeight = 360;
  const titleBlockHeight = 44 + titleLines.length * 68;
  const nameBlockHeight = 178;
  const statsBlockHeight = 76;
  const unlockBlockHeight = unlockLines.length > 0 ? unlockLines.length * 42 + 44 : 12;

  const voucherHeaderHeight = Math.max(88, 36 + giftTitleLines.length * 46);
  const voucherMsgHeight = giftMsgLines.length > 0 ? giftMsgLines.length * 40 + 28 : 0;
  const voucherCodeHeight = giftCode ? 104 : 0;
  const voucherBoxHeight =
    48 + voucherHeaderHeight + voucherMsgHeight + voucherCodeHeight + 48;

  const footerHeight = 128;
  const totalHeight = Math.max(
    1440,
    headerImgHeight +
      titleBlockHeight +
      nameBlockHeight +
      statsBlockHeight +
      unlockBlockHeight +
      voucherBoxHeight +
      footerHeight +
      56
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Base rich slate canvas background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(0.55, '#152036');
  bgGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, totalHeight);

  // Subtle ambient warm gold radial glow behind top seal
  const topGlow = ctx.createRadialGradient(width / 2, 160, 20, width / 2, 160, 560);
  topGlow.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
  topGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, 620);

  // 2. Top Seal Header Image (cover-cropped cleanly with gradient scrim)
  if (sealImg) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, headerImgHeight);
    ctx.clip();

    const imgRatio = sealImg.width / sealImg.height;
    const boxRatio = width / headerImgHeight;
    let drawW = width;
    let drawH = headerImgHeight;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > boxRatio) {
      drawH = headerImgHeight;
      drawW = drawH * imgRatio;
      offsetX = (width - drawW) / 2;
    } else {
      drawW = width;
      drawH = drawW / imgRatio;
      offsetY = (headerImgHeight - drawH) / 2;
    }

    ctx.drawImage(sealImg, offsetX, offsetY, drawW, drawH);

    // Smooth scrim into dark slate card
    const scrim = ctx.createLinearGradient(0, 0, 0, headerImgHeight);
    scrim.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
    scrim.addColorStop(0.55, 'rgba(15, 23, 42, 0.58)');
    scrim.addColorStop(1, '#121c30');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, headerImgHeight);
    ctx.restore();
  } else {
    // Graceful vector gold emblem fallback
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, 175, 76, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(width / 2, 175, 62, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 32px "Fraunces", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2026', width / 2, 177);
    ctx.restore();
  }

  // 3. Executive Double-Hairline Gold Diploma Frame
  ctx.save();
  drawRoundedRect(ctx, 28, 28, width - 56, totalHeight - 56, 26);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
  ctx.stroke();

  drawRoundedRect(ctx, 44, 44, width - 88, totalHeight - 88, 18);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
  ctx.stroke();
  ctx.restore();

  // 4. Title Section ("Certificación Navideña 2026")
  let y = headerImgHeight - 10;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CERTIFICADO OFICIAL  ·  FIT-TO-GIFT  ·  APTO CON HONORES', width / 2, y);
  y += 44;

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 58px "Fraunces", Georgia, serif';
  for (const line of titleLines) {
    ctx.fillText(line, width / 2, y);
    y += 68;
  }

  // Ornamental gold hairline rule
  y += 18;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, y);
  ctx.lineTo(width / 2 + 140, y);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.stroke();

  // 5. Nominative Candidate Name
  y += 32;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Se concede oficialmente a favor de', width / 2, y);
  y += 38;

  // Auto-scale name font size slightly if very long
  const nameFontSize = displayName.length > 26 ? 42 : displayName.length > 18 ? 50 : 58;
  ctx.fillStyle = '#fef3c7';
  ctx.font = `700 ${nameFontSize}px "Fraunces", Georgia, serif`;
  ctx.fillText(displayName, width / 2, y);
  y += nameFontSize + 28;

  // 6. Stats Strip (tabular JetBrains Mono)
  const statsText = `${opts.wordsCount}/${opts.wordsCount} competencias   ·   Tiempo ${formatDuration(
    opts.elapsedSeconds
  )}   ·   ${opts.hintsUsed} pistas`;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(statsText, width / 2, y);
  y += 58;

  // Hairline divider
  ctx.beginPath();
  ctx.moveTo(padX, y);
  ctx.lineTo(width - padX, y);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.stroke();
  y += 34;

  // 7. Unlock Message
  if (unlockLines.length > 0) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '400 28px "Plus Jakarta Sans", system-ui, sans-serif';
    for (const line of unlockLines) {
      ctx.fillText(line, width / 2, y);
      y += 42;
    }
    y += 28;
  }

  // 8. Gift Voucher Card with Tilted Emerald APTO Stamp
  const voucherX = padX;
  const voucherY = y;
  ctx.save();
  drawRoundedRect(ctx, voucherX, voucherY, innerWidth, voucherBoxHeight, 22);
  ctx.fillStyle = '#0b1220';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  ctx.stroke();
  ctx.restore();

  let vy = voucherY + 42;
  const vLeft = voucherX + voucherPadX;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#34d399';
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('REGALO DESBLOQUEADO', vLeft, vy);
  vy += 34;

  ctx.fillStyle = '#fcd34d';
  ctx.font = '700 36px "Fraunces", Georgia, serif';
  for (const line of giftTitleLines) {
    ctx.fillText(line, vLeft, vy);
    vy += 46;
  }

  // Draw Official Tilted Emerald APTO Ink Stamp (top-right inside voucher)
  ctx.save();
  const stampCenterX = voucherX + innerWidth - voucherPadX - 78;
  const stampCenterY = voucherY + 84;
  ctx.translate(stampCenterX, stampCenterY);
  ctx.rotate(-0.11);
  drawRoundedRect(ctx, -74, -27, 148, 54, 6);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A P T O', 0, 2);
  ctx.restore();

  // Voucher message
  vy = Math.max(vy + 12, voucherY + 42 + voucherHeaderHeight);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '400 27px "Plus Jakarta Sans", system-ui, sans-serif';
  for (const line of giftMsgLines) {
    ctx.fillText(line, vLeft, vy);
    vy += 40;
  }

  // Validated Credential Code
  if (giftCode) {
    vy += 24;
    ctx.beginPath();
    ctx.moveTo(vLeft, vy);
    ctx.lineTo(voucherX + innerWidth - voucherPadX, vy);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.9)';
    ctx.stroke();
    vy += 26;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('CREDENCIAL VALIDADA', vLeft, vy);
    vy += 30;

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 32px "JetBrains Mono", monospace';
    ctx.fillText(giftCode, vLeft, vy);
  }

  // 9. Footer Issuer Signature
  const footerY = voucherY + voucherBoxHeight + 46;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`Emitido por ${sender}`, padX, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('NAVIDAD 2026', width - padX, footerY);

  // Trigger clean PNG download
  const fileName = `certificacion-navidena-2026-${slugifyFilename(displayName)}.png`;

  await new Promise<void>((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.setTimeout(() => URL.revokeObjectURL(url), 5000);
          resolve();
          return;
        }

        // Fallback via dataURL
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        resolve();
      },
      'image/png',
      1
    );
  });
}
