import { money117, date117 } from './publicCard117';
import type { Card117 } from './publicCard117';

const BLUE = '#163967';
const GOLD = '#93682c';
const MUTED = '#4f6076';

const serif = (size: number): string => `${size}px Caslon400`;
const sans = (size: number): string => `${size}px Jakarta400`;
const sansBold = (size: number): string => `600 ${size}px Jakarta600`;

const FONT_LIST: readonly string[] = [
  serif(62),
  sansBold(26),
  sansBold(28),
  sansBold(36),
  sans(36),
  sans(35),
  sansBold(54),
  sans(38),
  serif(38),
  serif(40),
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

  const line = (text: string, font: string, color: string, lead: number, width = 922): void => {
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

  y = 56;
  line('M A C A', serif(62), BLUE, 88);
  line('C O T I Z A C I Ó N', sansBold(26), GOLD, 65);

  for (const [i, x] of card.options.entries()) {
    const image = images[i];
    if (image) {
      ops.push({ kind: 'image', image, y });
      y += 735;
    }

    if (card.options.length > 1) {
      line('OPCIÓN ' + (i + 1), sansBold(28), GOLD, 48);
    }

    if (i === 0 && card.folio) {
      line('Folio ' + card.folio, sansBold(36), BLUE, 62);
    }

    line(x.name || 'Ramo a medida', serif(62), BLUE, 85);
    line(x.size, sans(36), MUTED, 56);

    if (x.description.trim()) {
      line(x.description.trim(), sans(35), MUTED, 49);
    }

    y += 17;

    line(money117(x.priceCents) + ' MXN', sansBold(54), BLUE, 79);
    line(
      'Anticipo de ' + money117(x.depositCents) + '  ·  ' + card.percent + ' %',
      sans(38),
      GOLD,
      86,
    );
  }

  line('Válida hasta el ' + date117(card.expiry), serif(38), BLUE, 65);

  if (card.how === 'En la tarjeta') {
    if (!card.terms) throw new Error('Missing card terms');
    line('Cómo comprar', serif(40), BLUE, 62);
    line(card.terms, sans(36), MUTED, 52);
  }

  if (y > 12000) throw new Error('Card height limit exceeded');

  canvas.width = 1080;
  canvas.height = y + 65;

  ctx.fillStyle = '#fffdf6';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#cdb280';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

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
    const scale = Math.min(952 / w, 690 / a);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(64, op.y, 952, 690, 24);
    ctx.clip();
    ctx.drawImage(
      op.image,
      0,
      0,
      w,
      a,
      540 - (w * scale) / 2,
      op.y + 345 - (a * scale) / 2,
      w * scale,
      a * scale,
    );
    ctx.restore();
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG encoding failed');

  return { canvas, blob };
}
