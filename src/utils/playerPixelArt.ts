import { FIGHTER_AVATARS } from '../game/avatars';
import type { FighterAvatarConfig, PlayerSpritePose } from '../types/game';

/**
 * Draws a crisp, finely-shaded 16-bit SNES pixel-art Student Martial Artist facing right,
 * styled dynamically from the chosen FighterAvatarConfig (male/female hairstyles & gi colors).
 */
export function drawPlayerFighter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  pose: PlayerSpritePose,
  timeSec: number,
  poseProgress: number,
  hitFlash: boolean,
  avatar: FighterAvatarConfig = FIGHTER_AVATARS[0]
): void {
  const unit = 3;
  ctx.save();

  // Contact shadow on wooden dojo floor
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  const shadowWidth = pose === 'ko' ? 76 : pose === 'roundhouse' ? 60 : 48;
  ctx.ellipse(cx, groundY + 3, shadowWidth, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const p = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = hitFlash ? '#ffffff' : color;
    ctx.fillRect(
      Math.round(cx + gx * unit),
      Math.round(groundY + gy * unit),
      Math.round(gw * unit),
      Math.round(gh * unit)
    );
  };

  const OUTLINE = '#0f172a';
  const SKIN = avatar.skinTone;
  const SKIN_HI = avatar.skinHi;
  const SKIN_SHADE = avatar.skinShade;
  const SKIN_DEEP = avatar.skinDeep;
  const HAIR = avatar.hairColor;
  const HAIR_MID = avatar.hairMid;
  const HAIR_HI = avatar.hairHi;
  const BAND = avatar.bandColor;
  const BAND_HI = avatar.bandHi;
  const BAND_DARK = avatar.bandDark;
  const GI = avatar.giPrimary;
  const GI_SHADE = avatar.giShade;
  const GI_DEEP = avatar.giDeep;
  const BELT = avatar.beltColor;
  const BELT_HI = avatar.beltHi;
  const GLOVE = avatar.gloveColor;
  const GLOVE_HI = avatar.gloveHi;
  const GLOVE_DARK = avatar.gloveDark;

  if (pose === 'ko') {
    p(-28, -11, 56, 11, OUTLINE);
    p(-27, -10, 16, 9, GI_SHADE);
    p(-26, -9, 14, 6, GI);
    p(-12, -10, 22, 9, GI);
    p(-12, -4, 22, 3, GI_SHADE);
    p(-4, -10, 4, 9, BELT);
    p(11, -13, 14, 11, SKIN);
    p(17, -15, 10, 5, HAIR);
    p(13, -12, 11, 3, BAND);
    p(-31, -7, 5, 5, SKIN_SHADE);
    ctx.restore();
    return;
  }

  const bob = pose === 'idle' ? Math.round(Math.sin(timeSec * 6.5) * 1.1) : 0;
  const lunge =
    pose === 'jab'
      ? Math.sin(Math.min(1, poseProgress) * Math.PI) * 10
      : pose === 'roundhouse'
        ? Math.sin(Math.min(1, poseProgress) * Math.PI) * 14
        : pose === 'hadouken'
          ? 5
          : pose === 'hurt'
            ? -Math.sin(Math.min(1, poseProgress) * Math.PI) * 8
            : 0;

  ctx.translate(Math.round(lunge * unit), Math.round(bob * unit));
  const lean = pose === 'hurt' ? -4 : pose === 'hadouken' ? 3 : pose === 'jab' ? 3 : 0;

  // --- LEGS & STANCE ---
  if (pose === 'roundhouse') {
    p(-9, -25, 9, 24, OUTLINE);
    p(-8, -24, 7, 18, GI);
    p(-8, -24, 3, 18, GI_SHADE);
    p(-8, -6, 8, 5, SKIN_SHADE);
    p(-7, -5, 6, 3, SKIN);

    p(0, -39, 30, 9, OUTLINE);
    p(1, -38, 22, 7, GI);
    p(1, -34, 22, 3, GI_SHADE);
    p(22, -38, 8, 6, SKIN);
    p(24, -39, 6, 3, SKIN_HI);

    if (!hitFlash) {
      ctx.strokeStyle = BAND_HI;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx + 4 * unit, groundY - 31 * unit, 33 * unit, -0.58, 0.35);
      ctx.stroke();
    }
  } else {
    p(-15, -24, 10, 24, OUTLINE);
    p(-14, -23, 8, 18, GI_SHADE);
    p(-12, -23, 4, 17, GI);
    p(-15, -5, 8, 5, OUTLINE);
    p(-14, -4, 7, 4, SKIN_SHADE);

    p(3, -24, 10, 24, OUTLINE);
    p(4, -23, 8, 18, GI);
    p(4, -23, 3, 18, GI_SHADE);
    p(4, -5, 10, 5, OUTLINE);
    p(5, -4, 8, 4, SKIN);
    p(10, -3, 3, 2, SKIN_SHADE);
  }

  // --- TORSO ---
  p(-12 + lean, -48, 24, 26, OUTLINE);
  p(-11 + lean, -47, 22, 24, GI);
  p(-11 + lean, -47, 7, 24, GI_SHADE);
  p(-11 + lean, -35, 4, 12, GI_DEEP);

  // Chest V-opening & collar trim
  p(-2 + lean, -47, 7, 9, SKIN);
  p(-2 + lean, -47, 2, 7, SKIN_SHADE);
  p(-4 + lean, -47, 2, 12, GI_DEEP);
  p(5 + lean, -47, 2, 12, GI_DEEP);
  p(-1 + lean, -38, 4, 4, GI_SHADE);

  // Gi flared skirt below belt
  p(-12 + lean, -25, 24, 4, GI);
  p(-12 + lean, -23, 24, 2, GI_SHADE);

  // Belt & hanging tails
  p(-11 + lean, -29, 22, 4, BELT);
  p(-9 + lean, -29, 18, 1, BELT_HI);
  p(1 + lean, -30, 5, 5, OUTLINE);
  p(2 + lean, -29, 3, 3, BELT_HI);
  p(2 + lean, -25, 3, 9, BELT);
  p(5 + lean, -24, 3, 8, BELT_HI);

  // --- HEAD, HAIRSTYLE & HEADBAND ---
  const hx = -8 + lean;
  const hy = -66;
  const tailWave = Math.round(Math.sin(timeSec * 11) * 1.5);

  // Flowing headband ribbons
  p(hx - 10, hy + 6 + tailWave, 10, 3, BAND);
  p(hx - 16, hy + 9 - tailWave, 9, 3, BAND_DARK);
  p(hx - 9, hy + 6 + tailWave, 6, 1, BAND_HI);

  // High ponytail behind head for Sora
  if (avatar.hairStyle === 'ponytail') {
    p(hx - 10, hy + 2 + tailWave, 9, 6, HAIR);
    p(hx - 15, hy + 7 + tailWave, 7, 10, HAIR_MID);
    p(hx - 17, hy + 13 + tailWave, 5, 7, HAIR);
    p(hx - 4, hy + 1, 3, 4, BAND);
  }

  // Head silhouette & jawline
  p(hx - 1, hy - 1, 20, 19, OUTLINE);
  p(hx, hy, 18, 17, SKIN);
  p(hx + 2, hy + 13, 14, 4, SKIN_SHADE);
  p(hx, hy + 6, 3, 9, SKIN_SHADE);
  p(hx + 4, hy + 4, 10, 4, SKIN_HI);
  p(hx - 2, hy + 7, 3, 5, SKIN_SHADE);
  p(hx - 1, hy + 8, 1, 3, SKIN_DEEP);

  // Hairstyle geometry
  if (avatar.hairStyle === 'spiky') {
    p(hx - 2, hy - 5, 20, 8, HAIR);
    p(hx + 1, hy - 8, 6, 4, HAIR_MID);
    p(hx + 9, hy - 9, 6, 5, HAIR_MID);
    p(hx + 11, hy - 8, 3, 2, HAIR_HI);
    p(hx + 3, hy - 7, 3, 2, HAIR_HI);
    p(hx - 3, hy + 1, 4, 7, HAIR);
  } else if (avatar.hairStyle === 'fade') {
    p(hx - 1, hy - 5, 19, 8, HAIR);
    p(hx + 1, hy - 7, 15, 3, HAIR_MID);
    p(hx + 3, hy - 6, 11, 2, HAIR_HI);
    p(hx - 2, hy + 2, 3, 6, HAIR_MID);
  } else if (avatar.hairStyle === 'ponytail') {
    p(hx - 2, hy - 4, 20, 7, HAIR);
    p(hx + 2, hy - 6, 14, 3, HAIR_HI);
    p(hx - 3, hy + 2, 4, 9, HAIR);
  } else if (avatar.hairStyle === 'buns') {
    p(hx - 2, hy - 4, 20, 7, HAIR);
    p(hx - 5, hy - 8, 7, 7, HAIR);
    p(hx - 4, hy - 7, 3, 3, HAIR_HI);
    p(hx + 10, hy - 8, 7, 7, HAIR);
    p(hx + 12, hy - 7, 3, 3, HAIR_HI);
    p(hx - 3, hy + 2, 4, 8, HAIR_MID);
  }

  // Headband across forehead
  p(hx - 1, hy + 3, 19, 4, BAND);
  p(hx, hy + 3, 17, 2, BAND_HI);
  p(hx, hy + 6, 17, 1, BAND_DARK);

  // Eye & expression
  p(hx + 10, hy + 8, 7, 2, OUTLINE);
  p(hx + 11, hy + 10, 4, 3, '#ffffff');
  p(hx + 13, hy + 10, 2, 3, OUTLINE);
  p(hx + 15, hy + 11, 2, 3, SKIN_SHADE);
  p(hx + 10, hy + 15, 5, 1, SKIN_DEEP);

  // --- ARMS & COMBAT POSES ---
  if (pose === 'jab') {
    p(-10 + lean, -43, 9, 9, OUTLINE);
    p(-9 + lean, -42, 6, 7, SKIN);
    p(-5 + lean, -42, 5, 6, GLOVE);

    p(5 + lean, -44, 27, 8, OUTLINE);
    p(6 + lean, -43, 17, 6, SKIN);
    p(6 + lean, -43, 14, 2, SKIN_HI);
    p(22 + lean, -44, 10, 8, GLOVE);
    p(23 + lean, -43, 7, 3, GLOVE_HI);
    p(23 + lean, -39, 7, 2, GLOVE_DARK);
  } else if (pose === 'hadouken') {
    p(3 + lean, -44, 22, 11, OUTLINE);
    p(4 + lean, -43, 14, 9, SKIN);
    p(17 + lean, -44, 8, 11, GLOVE);
    p(18 + lean, -43, 5, 4, GLOVE_HI);
    if (!hitFlash) {
      p(25 + lean, -46, 6, 13, '#38bdf8');
      p(27 + lean, -43, 4, 7, '#ffffff');
    }
  } else if (pose === 'roundhouse') {
    p(-8 + lean, -44, 12, 9, OUTLINE);
    p(-7 + lean, -43, 8, 7, SKIN);
    p(0 + lean, -44, 6, 7, GLOVE);
  } else if (pose === 'hurt') {
    p(-11 + lean, -47, 8, 11, OUTLINE);
    p(-10 + lean, -46, 6, 9, SKIN);
    p(5 + lean, -48, 8, 9, GLOVE);
  } else {
    const fistShift = Math.round(Math.sin(timeSec * 6.5 + 1) * 1.1);
    p(-9, -43 + fistShift, 10, 8, OUTLINE);
    p(-8, -42 + fistShift, 6, 6, SKIN);
    p(-2, -43 + fistShift, 6, 7, GLOVE);
    p(-1, -42 + fistShift, 4, 2, GLOVE_HI);

    p(6, -45 - fistShift, 14, 8, OUTLINE);
    p(7, -44 - fistShift, 8, 6, SKIN);
    p(14, -46 - fistShift, 8, 8, GLOVE);
    p(15, -45 - fistShift, 6, 3, GLOVE_HI);
  }

  ctx.restore();
}

export function drawHadoukenProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number
): void {
  ctx.save();
  const pulse = 1 + Math.sin(timeSec * 36) * 0.14;
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.beginPath();
  ctx.ellipse(-18, 0, 34, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const px = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(gx * 3, gy * 3, gw * 3, gh * 3);
  };

  px(-12, -5, 5, 3, '#0ea5e9');
  px(-10, 2, 6, 3, '#0ea5e9');
  px(-8, -7, 12, 14, '#0284c7');
  px(-5, -5, 11, 10, '#38bdf8');
  px(-2, -4, 9, 8, '#bae6fd');
  px(0, -3, 6, 6, '#ffffff');
  px(5, -2, 4, 4, '#fde047');

  ctx.restore();
}
