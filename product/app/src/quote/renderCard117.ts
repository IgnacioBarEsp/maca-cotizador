import { money117, date117 } from './publicCard117';
import type { Card117 } from './publicCard117';

const BROWN = '#2e2213';
const MUTED = '#56432b';
const ACCENT = '#8a4a22';
const PAPER = '#fffdf6';
const KRAFT = '#ecd9b6';
const KRAFT_EDGE = '#c9ab78';

const serif = (size: number): string => `${size}px Caslon400`;
const sans = (size: number): string => `${size}px Jakarta400`;
const sansBold = (size: number): string => `600 ${size}px Jakarta600`;

const FONT_LIST: readonly string[] = [
  serif(66),
  serif(58),
  serif(42),
  serif(36),
  sans(36),
  sans(34),
  sansBold(26),
  sansBold(28),
  sansBold(36),
  sansBold(54),
  sans(38),
];

async function loadFonts(): Promise<void> {
  const unique = Array.from(new Set(FONT_LIST));
  await Promise.all(unique.map((font) => document.fonts.load(font)));
}

function validateImageSrc(src: string): void {
  if (!/^data:image\/(?:jpeg|png|webp);base64,/.test(src)) {
    throw new Error('Invalid image data');
  }

  const comma = src.indexOf(',');
  const payload = src.slice(comma + 1);
  if (
    payload.length === 0 ||
    payload.length > 546136 ||
    payload.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)
  ) {
    throw new Error('Invalid image data');
  }
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  validateImageSrc(src);

  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    image.onload = (): void => {
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        resolve(image);
      } else {
        reject(new Error('Invalid image'));
      }
    };

    image.onerror = (): void => {
      reject(new Error('Invalid image'));
    };

    try {
      image.src = src;
    } catch {
      reject(new Error('Invalid image'));
    }
  });
}

type TextOp = {
  readonly kind: 'text';
  readonly text: string;
  readonly font: string;
  readonly color: string;
  readonly y: number;
};

type ImageOp = {
  readonly kind: 'image';
  readonly image: HTMLImageElement;
  readonly y: number;
};

type Op = TextOp | ImageOp;

export async function renderCard117(card: Card117): Promise<{ canvas: HTMLCanvasElement; blob: Blob }> {
  for (const option of card.options) {
    if (option.image !== null) validateImageSrc(option.image);
  }

  const images = await Promise.all(
    card.options.map(async (option) => (option.image === null ? null : await loadImage(option.image))),
  );

  await loadFonts();

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');

  const ops: Op[] = [];
  let y = 0;

  const line = (text: string, font: string, color: string, lead: number, width = 880): void => {
    ctx.font = font;
    let str = '';

    for (const ch of String(text)) {
      if (ctx.measureText(str + ch).width > width || ch === '\n') {
        let cut = ch === '\n' ? str.length : str.lastIndexOf(' ');
        if (cut < 1) cut = str.length;

        ops.push({ kind: 'text', text: str.slice(0, cut), font, color, y });
        y += lead;
        str = str.slice(cut).trimStart();
      }

      if (ch !== '\n') str += ch;
    }

    if (str) {
      ops.push({ kind: 'text', text: str, font, color, y });
      y += lead;
    }
  };

  y = 54;
  line('M A C A', serif(66), BROWN, 74, 1000);
  line('F l o r e r í a', sansBold(26), MUTED, 52, 1000);
  y += 8;

  for (const [i, x] of card.options.entries()) {
    const image = images[i];
    if (image) {
      ops.push({ kind: 'image', image, y });
      y += 760;
    }

    if (card.options.length > 1) {
      line('OPCIÓN ' + (i + 1), sansBold(30), ACCENT, 44);
    }

    if (i === 0 && card.folio) {
      line('Folio ' + card.folio, sansBold(34), ACCENT, 54);
    }

    line(x.name || 'Ramo a medida', serif(58), BROWN, 72);
    line(x.size, sans(34), MUTED, 50);

    if (x.description.trim()) {
      line(x.description.trim(), sans(34), MUTED, 46);
    }

    y += 14;

    line(money117(x.priceCents) + ' MXN', sansBold(54), BROWN, 72);
    line(
      'Anticipo de ' + money117(x.depositCents) + '  ·  ' + card.percent + ' %',
      sans(36),
      MUTED,
      78,
    );
  }

  line('Válida hasta el ' + date117(card.expiry), serif(36), BROWN, 58);

  if (card.how === 'En la tarjeta') {
    if (!card.terms) throw new Error('Missing card terms');
    line('Cómo comprar', serif(38), BROWN, 54);
    line(card.terms, sans(34), MUTED, 48);
  }

  if (y > 12000) throw new Error('Card height limit exceeded');

  canvas.width = 1080;
  canvas.height = y + 76;

  ctx.fillStyle = KRAFT;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,255,255,.055)';
  for (let fy = 0; fy < canvas.height; fy += 9) {
    ctx.fillRect(0, fy, canvas.width, 2);
  }
  ctx.strokeStyle = KRAFT_EDGE;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  ctx.strokeStyle = 'rgba(86,67,43,.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(35, 35, canvas.width - 70, canvas.height - 70);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  for (const op of ops) {
    if (op.kind === 'text') {
      ctx.font = op.font;
      ctx.fillStyle = op.color;
      ctx.fillText(op.text, 540, op.y);
      continue;
    }

    const w = op.image.naturalWidth;
    const a = op.image.naturalHeight;
    const frameW = 700;
    const frameH = 650;
    const frameX = 540 - frameW / 2;
    const scale = Math.min((frameW - 34) / w, (frameH - 64) / a);
    const drawW = w * scale;
    const drawH = a * scale;
    const drawX = 540 - drawW / 2;
    const drawY = op.y + 17 + (frameH - 64 - drawH) / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(60,35,10,.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = PAPER;
    ctx.fillRect(frameX, op.y, frameW, frameH);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(frameX + 17, op.y + 17, frameW - 34, frameH - 64);
    ctx.clip();
    ctx.fillStyle = '#efe5d8';
    ctx.fillRect(frameX + 17, op.y + 17, frameW - 34, frameH - 64);
    ctx.drawImage(op.image, drawX, drawY, drawW, drawH);
    ctx.restore();

    ctx.fillStyle = 'rgba(240,232,210,.86)';
    ctx.save();
    ctx.translate(540, op.y + 1);
    ctx.rotate(-0.045);
    ctx.fillRect(-105, -15, 210, 30);
    ctx.restore();
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG encoding failed');

  return { canvas, blob };
}
