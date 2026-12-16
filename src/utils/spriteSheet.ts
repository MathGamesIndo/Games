import kenjiSheetUrl from '../assets/images/kenji_fighter_sprites_1795942122029.jpg';
import mayaSheetUrl from '../assets/images/maya_fighter_sprites_1795942124185.jpg';
import soraSheetUrl from '../assets/images/sora_fighter_sprites_1795942121834.jpg';
import tariqSheetUrl from '../assets/images/tariq_fighter_sprites_1795942122975.jpg';
import { FIGHTER_AVATARS } from '../game/avatars';
import type {
  BossSpritePose,
  FighterAvatarConfig,
  FighterAvatarId,
  PlayerSpritePose,
} from '../types/game';

export interface ProcessedBossSprites {
  portraitDataUrl: string;
  poses: Record<BossSpritePose, HTMLCanvasElement>;
}

export interface ProcessedPlayerSprites {
  portraitDataUrl: string;
  poses: Record<PlayerSpritePose, HTMLCanvasElement>;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
  flipX: boolean;
  /** Optional sheet-coordinate boundary below/left of which Row 1 caption pixels are cleared */
  clearSheetZone?: { maxX: number; maxY: number };
  /** Clip portrait cleanly inside circle so edge aura never bleeds */
  circularClip?: boolean;
}

const SPRITE_CROPS: Record<'portrait' | BossSpritePose, CropRect> = {
  portrait: { x: 616, y: 51, w: 258, h: 269, flipX: false, circularClip: true },
  idle: { x: 34, y: 52, w: 242, h: 404, flipX: true },
  powerup: { x: 320, y: 26, w: 268, h: 430, flipX: true },
  jab: { x: 34, y: 510, w: 376, h: 341, flipX: true },
  hurt: { x: 621, y: 466, w: 254, h: 385, flipX: false },
  ko: { x: 602, y: 923, w: 261, h: 233, flipX: false },
};

const PLAYER_SHEET_URLS: Record<FighterAvatarId, string> = {
  kenji: kenjiSheetUrl,
  sora: soraSheetUrl,
  tariq: tariqSheetUrl,
  maya: mayaSheetUrl,
};

const PLAYER_SPRITE_CROPS: Record<
  FighterAvatarId,
  Record<'portrait' | PlayerSpritePose, CropRect>
> = {
  kenji: {
    portrait: { x: 616, y: 52, w: 258, h: 268, flipX: false, circularClip: true },
    idle: { x: 31, y: 42, w: 245, h: 416, flipX: false },
    hadouken: { x: 306, y: 59, w: 298, h: 397, flipX: false },
    jab: { x: 29, y: 504, w: 376, h: 352, flipX: false },
    roundhouse: {
      x: 482,
      y: 484,
      w: 411,
      h: 294,
      flipX: true,
      clearSheetZone: { maxX: 622, maxY: 495 },
    },
    hurt: { x: 24, y: 936, w: 390, h: 218, flipX: false },
    ko: { x: 602, y: 916, w: 276, h: 245, flipX: false },
  },
  sora: {
    portrait: { x: 616, y: 52, w: 258, h: 269, flipX: false, circularClip: true },
    idle: { x: 35, y: 37, w: 223, h: 422, flipX: false },
    hadouken: { x: 301, y: 56, w: 295, h: 403, flipX: false },
    jab: { x: 32, y: 499, w: 370, h: 357, flipX: false },
    roundhouse: {
      x: 495,
      y: 466,
      w: 389,
      h: 314,
      flipX: true,
      clearSheetZone: { maxX: 622, maxY: 495 },
    },
    hurt: { x: 10, y: 938, w: 405, h: 215, flipX: false },
    ko: { x: 603, y: 919, w: 282, h: 241, flipX: false },
  },
  tariq: {
    portrait: { x: 616, y: 52, w: 258, h: 268, flipX: false, circularClip: true },
    idle: { x: 31, y: 51, w: 241, h: 407, flipX: false },
    hadouken: { x: 318, y: 66, w: 284, h: 392, flipX: false },
    jab: { x: 30, y: 514, w: 380, h: 341, flipX: false },
    roundhouse: {
      x: 510,
      y: 490,
      w: 386,
      h: 362,
      flipX: true,
      clearSheetZone: { maxX: 622, maxY: 495 },
    },
    hurt: { x: 32, y: 924, w: 384, h: 229, flipX: false },
    ko: { x: 602, y: 932, w: 263, h: 228, flipX: false },
  },
  maya: {
    portrait: { x: 616, y: 52, w: 258, h: 270, flipX: false, circularClip: true },
    idle: { x: 34, y: 52, w: 242, h: 407, flipX: false },
    hadouken: { x: 308, y: 70, w: 296, h: 388, flipX: false },
    jab: { x: 34, y: 506, w: 370, h: 350, flipX: false },
    roundhouse: {
      x: 520,
      y: 478,
      w: 362,
      h: 302,
      flipX: true,
      clearSheetZone: { maxX: 622, maxY: 495 },
    },
    hurt: { x: 11, y: 938, w: 404, h: 216, flipX: false },
    ko: { x: 602, y: 917, w: 282, h: 244, flipX: false },
  },
};

function chromaKeyImageData(imgData: ImageData): void {
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const minRB = Math.min(r, b);
    const magentaDelta = minRB - g;

    if (r > 125 && b > 125 && magentaDelta > 48 && Math.abs(r - b) < 95) {
      data[i + 3] = 0;
      continue;
    }

    if (r > 95 && b > 95 && magentaDelta > 20 && Math.abs(r - b) < 80) {
      if (magentaDelta > 32) {
        data[i + 3] = 0;
      } else {
        data[i] = Math.min(r, g + 16);
        data[i + 2] = Math.min(b, g + 16);
      }
    }
  }
}

function extractSpriteCanvas(
  source: HTMLImageElement,
  rect: CropRect
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = rect.w;
  canvas.height = rect.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = false;
  if (rect.circularClip) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(rect.w / 2, rect.h / 2, Math.min(rect.w, rect.h) / 2 - 1, 0, Math.PI * 2);
    ctx.clip();
  }

  if (rect.flipX) {
    ctx.save();
    ctx.translate(rect.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
    ctx.restore();
  } else {
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
  }

  if (rect.circularClip) {
    ctx.restore();
  }

  // Clear any corner overlap with Row 1 caption text in sheet space before flipping/keying
  if (rect.clearSheetZone) {
    const clearW = Math.max(0, rect.clearSheetZone.maxX - rect.x);
    const clearH = Math.max(0, rect.clearSheetZone.maxY - rect.y);
    if (clearW > 0 && clearH > 0) {
      const clearX = rect.flipX ? rect.w - clearW : 0;
      ctx.clearRect(clearX, 0, clearW, clearH);
    }
  }

  const imgData = ctx.getImageData(0, 0, rect.w, rect.h);
  chromaKeyImageData(imgData);
  ctx.putImageData(imgData, 0, 0);

  return canvas;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load sprite sheet: ${src}`));
    img.src = src;
  });
}

export async function loadAndProcessBossSprites(
  src = '/assets/aistudio/pak_sladek_sprites_d8d78356.png'
): Promise<ProcessedBossSprites> {
  const img = await loadImage(src);
  const portraitCanvas = extractSpriteCanvas(img, SPRITE_CROPS.portrait);
  const portraitDataUrl = portraitCanvas.toDataURL('image/png');

  const poses: Record<BossSpritePose, HTMLCanvasElement> = {
    idle: extractSpriteCanvas(img, SPRITE_CROPS.idle),
    powerup: extractSpriteCanvas(img, SPRITE_CROPS.powerup),
    jab: extractSpriteCanvas(img, SPRITE_CROPS.jab),
    hurt: extractSpriteCanvas(img, SPRITE_CROPS.hurt),
    ko: extractSpriteCanvas(img, SPRITE_CROPS.ko),
  };

  return { portraitDataUrl, poses };
}

export async function loadAndProcessPlayerSprites(
  avatarId: FighterAvatarId
): Promise<ProcessedPlayerSprites> {
  const img = await loadImage(PLAYER_SHEET_URLS[avatarId]);
  const crops = PLAYER_SPRITE_CROPS[avatarId];
  const portraitCanvas = extractSpriteCanvas(img, crops.portrait);
  const portraitDataUrl = portraitCanvas.toDataURL('image/png');

  const poses: Record<PlayerSpritePose, HTMLCanvasElement> = {
    idle: extractSpriteCanvas(img, crops.idle),
    jab: extractSpriteCanvas(img, crops.jab),
    roundhouse: extractSpriteCanvas(img, crops.roundhouse),
    hadouken: extractSpriteCanvas(img, crops.hadouken),
    hurt: extractSpriteCanvas(img, crops.hurt),
    ko: extractSpriteCanvas(img, crops.ko),
  };

  return { portraitDataUrl, poses };
}

export async function loadAndProcessAllPlayerSprites(): Promise<
  Record<FighterAvatarId, ProcessedPlayerSprites>
> {
  const entries = await Promise.all(
    FIGHTER_AVATARS.map(async (avatar) => {
      const processed = await loadAndProcessPlayerSprites(avatar.id);
      return [avatar.id, processed] as const;
    })
  );
  return Object.fromEntries(entries) as Record<
    FighterAvatarId,
    ProcessedPlayerSprites
  >;
}

/**
 * Generates a matching 16-bit pixel-art circular portrait for any of the 4 fighters.
 */
export function createPlayerPortraitDataUrl(
  avatar: FighterAvatarConfig = FIGHTER_AVATARS[0]
): string {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(32, 32, 30, 0, Math.PI * 2);
  ctx.fillStyle = avatar.backdropBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#111827';
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = avatar.backdropHi;
  ctx.fillRect(0, 0, 64, 24);

  // Gi shoulders & collar
  px(10, 48, 44, 20, avatar.giPrimary);
  px(14, 48, 8, 18, avatar.giShade);
  px(42, 48, 8, 18, avatar.giShade);
  px(24, 46, 16, 18, avatar.skinTone);
  px(20, 47, 6, 16, '#1e293b');
  px(38, 47, 6, 16, '#1e293b');
  px(22, 48, 4, 15, avatar.giPrimary);
  px(38, 48, 4, 15, avatar.giPrimary);

  // Back hair layer for female hairstyles
  if (avatar.hairStyle === 'ponytail') {
    px(15, 16, 34, 26, avatar.hairColor);
    px(44, 18, 7, 18, avatar.hairMid);
  } else if (avatar.hairStyle === 'buns') {
    px(11, 10, 10, 10, avatar.hairColor);
    px(43, 10, 10, 10, avatar.hairColor);
    px(13, 11, 6, 4, avatar.hairHi);
    px(45, 11, 6, 4, avatar.hairHi);
  }

  // Head silhouette
  px(20, 18, 24, 28, avatar.skinTone);
  px(18, 24, 3, 14, avatar.skinShade);
  px(43, 24, 3, 14, avatar.skinShade);
  px(22, 43, 20, 4, avatar.skinShade);

  // Hairstyle variations
  if (avatar.hairStyle === 'spiky') {
    px(18, 10, 28, 12, avatar.hairColor);
    px(15, 14, 5, 10, avatar.hairColor);
    px(44, 14, 5, 10, avatar.hairColor);
    px(22, 6, 6, 6, avatar.hairMid);
    px(30, 5, 8, 7, avatar.hairHi);
    px(39, 8, 6, 6, avatar.hairColor);
  } else if (avatar.hairStyle === 'fade') {
    px(19, 10, 26, 11, avatar.hairColor);
    px(20, 8, 24, 4, avatar.hairMid);
    px(22, 9, 20, 2, avatar.hairHi);
    px(18, 15, 3, 9, avatar.hairMid);
    px(43, 15, 3, 9, avatar.hairMid);
  } else if (avatar.hairStyle === 'ponytail') {
    px(18, 10, 28, 11, avatar.hairColor);
    px(21, 9, 22, 4, avatar.hairHi);
    px(17, 16, 4, 14, avatar.hairColor);
    px(43, 16, 4, 14, avatar.hairColor);
  } else if (avatar.hairStyle === 'buns') {
    px(18, 11, 28, 10, avatar.hairColor);
    px(22, 10, 20, 3, avatar.hairHi);
    px(17, 17, 4, 12, avatar.hairMid);
    px(43, 17, 4, 12, avatar.hairMid);
  }

  // Headband / ribbon
  px(18, 19, 28, 5, avatar.bandColor);
  px(20, 20, 24, 2, avatar.bandHi);
  px(10, 21, 8, 4, avatar.bandColor);
  px(7, 24, 6, 3, avatar.bandDark);

  // Eyes & expression
  px(22, 27, 7, 2, '#1f140e');
  px(35, 27, 7, 2, '#1f140e');
  px(24, 30, 4, 4, '#ffffff');
  px(36, 30, 4, 4, '#ffffff');
  px(26, 30, 3, 4, '#0f172a');
  px(37, 30, 3, 4, '#0f172a');

  if (avatar.gender === 'Female') {
    px(22, 29, 2, 2, '#0f172a');
    px(40, 29, 2, 2, '#0f172a');
  }

  px(31, 33, 2, 4, avatar.skinShade);
  px(27, 40, 10, 2, '#7c3f26');
  px(35, 39, 3, 2, '#7c3f26');

  ctx.restore();
  return canvas.toDataURL('image/png');
}

export function createAllPlayerPortraits(): Record<FighterAvatarId, string> {
  const result = {} as Record<FighterAvatarId, string>;
  for (const avatar of FIGHTER_AVATARS) {
    result[avatar.id] = createPlayerPortraitDataUrl(avatar);
  }
  return result;
}
