import React, { useEffect, useRef } from 'react';
import { FIGHTER_AVATARS } from '../game/avatars';
import type {
  BossSpritePose,
  FighterAvatarConfig,
  FighterAvatarId,
  PlayerAttackKind,
  PlayerSpritePose,
} from '../types/game';
import { drawHadoukenProjectile, drawPlayerFighter } from '../utils/playerPixelArt';
import type {
  ProcessedBossSprites,
  ProcessedPlayerSprites,
} from '../utils/spriteSheet';

export interface ArenaCombatEvent {
  id: number;
  type:
    | 'player_hit'
    | 'boss_hit'
    | 'phase_up'
    | 'victory_ko'
    | 'defeat_ko'
    | 'reset';
  attackKind?: PlayerAttackKind;
  comboCount?: number;
  bannerText?: string;
  timedOut?: boolean;
  tauntText?: string | null;
}

interface ArenaCanvasProps {
  bossSprites: ProcessedBossSprites | null;
  playerSprites: Record<FighterAvatarId, ProcessedPlayerSprites> | null;
  playerAvatar: FighterAvatarConfig;
  latestEvent: ArenaCombatEvent | null;
  paused: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

const STAGE_W = 1040;
const STAGE_H = 320;
const GROUND_Y = 294;
const PLAYER_X = 270;
const BOSS_X = 770;

function drawBackdrop(ctx: CanvasRenderingContext2D, timeSec: number): void {
  // Upper classroom wall (warm retro cream/tan with subtle 16-bit wainscoting stripe)
  ctx.fillStyle = '#d9c5a0';
  ctx.fillRect(0, 0, STAGE_W, 232);

  // Subtle vertical wallpaper stripes
  ctx.fillStyle = '#d0b990';
  for (let x = 0; x < STAGE_W; x += 24) {
    ctx.fillRect(x, 0, 4, 232);
  }

  // Lower classroom wooden wainscoting
  ctx.fillStyle = '#5c3419';
  ctx.fillRect(0, 202, STAGE_W, 34);
  ctx.fillStyle = '#7c4a24';
  ctx.fillRect(0, 204, STAGE_W, 4);
  for (let x = 16; x < STAGE_W; x += 48) {
    ctx.fillStyle = '#472610';
    ctx.fillRect(x, 210, 32, 22);
    ctx.fillStyle = '#6d3f1f';
    ctx.fillRect(x + 2, 212, 28, 18);
  }

  // --- NUMBER LINE BANNER ABOVE CHALKBOARD (-6 to +6) ---
  ctx.fillStyle = '#472610';
  ctx.fillRect(166, 4, 708, 24);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(168, 6, 704, 20);
  // Subtle green header border on number line strip
  ctx.fillStyle = '#15803d';
  ctx.fillRect(168, 6, 704, 2);
  // Horizontal axis line & arrowheads
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(184, 12, 672, 2);
  // Left & right arrows
  ctx.fillRect(180, 12, 4, 2);
  ctx.fillRect(183, 10, 3, 2);
  ctx.fillRect(183, 14, 3, 2);
  ctx.fillRect(856, 12, 4, 2);
  ctx.fillRect(854, 10, 3, 2);
  ctx.fillRect(854, 14, 3, 2);

  ctx.save();
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let n = -6; n <= 6; n++) {
    const tx = 520 + n * 52;
    const isZero = n === 0;
    ctx.fillStyle = isZero ? '#dc2626' : '#1e293b';
    ctx.fillRect(tx - 1, isZero ? 9 : 10, 2, isZero ? 7 : 5);
    if (isZero) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(tx - 2, 11, 4, 4);
    }
    ctx.fillStyle = isZero ? '#b91c1c' : '#0f172a';
    ctx.fillText(String(n), tx, 17);
  }
  ctx.restore();

  // --- LEFT WALL: ANALOG CLOCK & MATH POSTER ---
  // Analog pixel clock (top-left)
  ctx.fillStyle = '#3b200c';
  ctx.fillRect(20, 20, 50, 50);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(25, 25, 40, 40);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(44, 27, 2, 3);
  ctx.fillRect(44, 60, 2, 3);
  ctx.fillRect(27, 44, 3, 2);
  ctx.fillRect(60, 44, 3, 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(44, 32, 3, 13);
  ctx.fillRect(44, 43, 11, 3);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(44, 43, 3, 3);

  // Math Poster 1 (Left wall: "SOH CAH TOA" & Pi/Triangle)
  ctx.fillStyle = '#3b200c';
  ctx.fillRect(82, 18, 68, 102);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(86, 22, 60, 94);
  // Poster blue header bar
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(88, 24, 56, 16);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MATH', 116, 35);
  // Poster Pi & Trig graphic
  ctx.fillStyle = '#be123c';
  ctx.fillRect(96, 46, 24, 4);
  ctx.fillRect(101, 50, 4, 18);
  ctx.fillRect(111, 50, 4, 18);
  ctx.fillRect(115, 64, 4, 4);
  // Mini right triangle on poster
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 98);
  ctx.lineTo(134, 98);
  ctx.lineTo(134, 72);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#334155';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('a²+b²=c²', 116, 110);
  ctx.textAlign = 'left';

  // --- RIGHT WALL: GEOMETRY POSTER & DOJO SCROLL ---
  // Math Poster 2 (Right wall: Unit Circle & Integral symbol)
  ctx.fillStyle = '#3b200c';
  ctx.fillRect(890, 20, 64, 96);
  ctx.fillStyle = '#ecfeff';
  ctx.fillRect(894, 24, 56, 88);
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(896, 26, 52, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CALC', 922, 36);
  // Unit circle diagram
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(902, 70);
  ctx.lineTo(942, 70);
  ctx.moveTo(922, 48);
  ctx.lineTo(922, 92);
  ctx.stroke();
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(922, 70, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 7px monospace';
  ctx.fillText('sin²+cos²=1', 922, 104);
  ctx.textAlign = 'left';

  // Framed Dojo Scroll (far right)
  ctx.fillStyle = '#3b200c';
  ctx.fillRect(966, 22, 54, 104);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(971, 28, 44, 92);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(981, 35, 24, 5);
  ctx.fillStyle = '#1e293b';
  // Pixel Sigma symbol on dojo scroll
  ctx.fillRect(984, 48, 18, 4);
  ctx.fillRect(984, 52, 6, 4);
  ctx.fillRect(988, 56, 6, 4);
  ctx.fillRect(992, 60, 6, 4);
  ctx.fillRect(988, 64, 6, 4);
  ctx.fillRect(984, 68, 6, 4);
  ctx.fillRect(984, 72, 18, 4);
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(985, 90, 16, 16);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(989, 94, 8, 8);

  // --- GREEN CHALKBOARD BACK WALL WITH WORKED-OUT CALCULUS ---
  ctx.fillStyle = '#4a2810';
  ctx.fillRect(162, 31, 716, 178);
  ctx.fillStyle = '#854d27';
  ctx.fillRect(166, 35, 708, 170);
  ctx.fillStyle = '#173a29';
  ctx.fillRect(176, 43, 688, 148);
  // Subtle chalk smudges
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.fillRect(195, 58, 220, 92);
  ctx.fillRect(450, 60, 210, 96);
  ctx.fillRect(680, 56, 160, 96);

  // Worked-out Calculus on the Chalkboard
  ctx.save();
  ctx.globalAlpha = 0.56;
  ctx.font = 'bold 11px monospace';

  // Left section: Power & Chain Rule Derivative worked out
  ctx.fillStyle = '#fde68a';
  ctx.fillText('1) d/dx [ x³ - 4x² + 7 ]', 188, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText("   f'(x) = 3x² - 8x", 188, 79);
  ctx.fillText("   f'(2) = 3(4) - 16 = -4", 188, 96);
  // Chalk box around -4
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(334, 84, 24, 15);
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('lim(x->0) sin(x)/x = 1', 188, 122);
  ctx.fillStyle = '#f9a8d4';
  ctx.fillText('d/dx [e^(2x)] = 2e^(2x)', 188, 141);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('f(x) = a(x - h)² + k', 188, 162);

  // Vertical chalk divider
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(418, 52);
  ctx.lineTo(418, 178);
  ctx.moveTo(646, 52);
  ctx.lineTo(646, 178);
  ctx.stroke();

  // Middle section: Definite Integral & Area under y = x^2
  ctx.fillStyle = '#93c5fd';
  ctx.fillText('2) ∫₀² (3x² + 1) dx', 432, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(' = [ x³ + x ]₀²', 432, 79);
  ctx.fillText(' = (8 + 2) - 0 = 10', 432, 96);
  ctx.strokeStyle = '#93c5fd';
  ctx.strokeRect(546, 84, 22, 15);

  // Shaded Riemann / Integral Curve under y = x^2 (middle-bottom)
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(448, 168);
  ctx.lineTo(626, 168);
  ctx.moveTo(466, 114);
  ctx.lineTo(466, 176);
  ctx.stroke();
  // Shaded Riemann rectangles under curve
  ctx.fillStyle = 'rgba(147, 197, 253, 0.25)';
  for (let i = 0; i < 6; i++) {
    const rx = 472 + i * 20;
    const rh = Math.round(6 + i * i * 1.45);
    ctx.fillRect(rx, 168 - rh, 18, rh);
  }
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let dx = 0; dx <= 130; dx += 4) {
    const px = 466 + dx;
    const py = 168 - (dx * dx) / 310;
    if (dx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Right section: Fundamental Theorem & Slope Triangle
  ctx.fillStyle = '#f9a8d4';
  ctx.fillText('3) FTC: d/dx ∫ f(t)dt', 660, 62);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('   = f(x)', 660, 79);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('   dy/dx = lim Δy/Δx', 660, 98);
  // Tangent / slope triangle diagram
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(676, 166);
  ctx.lineTo(834, 166);
  ctx.moveTo(690, 112);
  ctx.lineTo(690, 176);
  ctx.stroke();
  ctx.strokeStyle = '#93c5fd';
  ctx.beginPath();
  ctx.moveTo(698, 158);
  ctx.lineTo(784, 158);
  ctx.lineTo(784, 118);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('Δx', 735, 166);
  ctx.fillText('Δy', 790, 142);
  ctx.restore();

  // Chalk tray along bottom of chalkboard
  ctx.fillStyle = '#6b3b18';
  ctx.fillRect(162, 193, 716, 14);
  ctx.fillStyle = '#9a5b2c';
  ctx.fillRect(162, 193, 716, 4);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(280, 189, 22, 5);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(312, 189, 18, 5);
  ctx.fillStyle = '#93c5fd';
  ctx.fillRect(340, 189, 16, 5);
  ctx.fillStyle = '#334155';
  ctx.fillRect(728, 185, 36, 9);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(730, 190, 32, 4);

  // --- DOJO / CLASSROOM WOODEN STAGE FLOOR ---
  ctx.fillStyle = '#9c5a2c';
  ctx.fillRect(0, 236, STAGE_W, STAGE_H - 236);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, 236, STAGE_W, 10);

  const plankYs = [254, 276, 300];
  ctx.fillStyle = '#6b3a17';
  for (const py of plankYs) {
    ctx.fillRect(0, py, STAGE_W, 2);
  }

  ctx.strokeStyle = '#6b3a17';
  ctx.lineWidth = 2;
  const centerX = STAGE_W / 2;
  for (let offset = -560; offset <= 560; offset += 95) {
    ctx.beginPath();
    ctx.moveTo(centerX + offset * 0.72, 236);
    ctx.lineTo(centerX + offset * 1.18, STAGE_H);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(STAGE_W / 2, GROUND_Y + 3, 360, 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  // --- LEFT CORNER PROPS: POTTED PLANT & THROWN SCHOOL BAG ---
  // 1) Potted Classroom Plant (left corner, x=18..76)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(47, 264, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Foliage stems & layered pixel leaves (drawn behind pot rim)
  ctx.fillStyle = '#14532d';
  ctx.fillRect(43, 184, 8, 36);
  ctx.fillRect(28, 192, 16, 6);
  ctx.fillRect(50, 188, 18, 6);
  // Left big leaf
  ctx.fillStyle = '#15803d';
  ctx.fillRect(14, 180, 24, 14);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(18, 182, 16, 8);
  // Upper-left leaf
  ctx.fillStyle = '#166534';
  ctx.fillRect(22, 162, 22, 16);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(26, 164, 14, 10);
  // Center tall leaf
  ctx.fillStyle = '#15803d';
  ctx.fillRect(38, 148, 18, 32);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(42, 152, 8, 18);
  // Right sweeping leaf
  ctx.fillStyle = '#166534';
  ctx.fillRect(52, 166, 26, 16);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(56, 168, 18, 10);
  // Lower-right leaf
  ctx.fillStyle = '#15803d';
  ctx.fillRect(54, 188, 22, 14);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(58, 190, 12, 6);
  // Terracotta pixel pot
  ctx.fillStyle = '#451a03';
  ctx.fillRect(26, 214, 42, 48);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(28, 222, 38, 38);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(30, 224, 12, 34);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(54, 224, 10, 34);
  // Pot rim
  ctx.fillStyle = '#d97706';
  ctx.fillRect(23, 212, 48, 10);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(25, 214, 18, 4);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(53, 214, 16, 6);

  // 2) School Bag Thrown in the Corner (slumped backpack at x=82..152, y=230..280)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.beginPath();
  ctx.ellipse(116, 280, 36, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Flopped shoulder strap spilling onto floor
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(138, 264, 22, 12);
  ctx.fillStyle = '#334155';
  ctx.fillRect(140, 266, 18, 8);
  // Main tilted/slumped backpack body (navy & crimson canvas)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(82, 232, 58, 46);
  // White math notebook & yellow pencil peeking out the unzipped top
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(92, 222, 22, 14);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(94, 225, 18, 2);
  ctx.fillRect(94, 229, 14, 2);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(118, 220, 4, 14);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(118, 218, 4, 3);
  // Backpack main fabric & top flap
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(85, 235, 52, 40);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(87, 236, 30, 18);
  // Top carry loop
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(104, 227, 14, 6);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(106, 228, 10, 4);
  // Front pocket + brass zipper + buckle straps
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(92, 250, 38, 22);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(94, 252, 34, 18);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(96, 254, 30, 2);
  ctx.fillRect(109, 256, 4, 4);

  // --- RIGHT CORNER PROPS: STACK OF MATH BOOKS & APPLE ON WOOD CRATE ---
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(984, 274, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Small wooden crate/stool
  ctx.fillStyle = '#451a03';
  ctx.fillRect(954, 240, 60, 34);
  ctx.fillStyle = '#92400e';
  ctx.fillRect(957, 243, 54, 28);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(954, 238, 60, 7);
  // Stack of colorful textbooks (Blue Algebra, Emerald Calc, Red Geometry)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(960, 224, 48, 14);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(962, 226, 44, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(964, 229, 34, 4);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(963, 211, 44, 13);
  ctx.fillStyle = '#047857';
  ctx.fillRect(965, 213, 40, 9);
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(967, 216, 30, 3);
  // Shiny red pixel apple on top of books
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(977, 197, 14, 14);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(979, 199, 10, 10);
  ctx.fillStyle = '#fca5a5';
  ctx.fillRect(981, 201, 3, 3);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(984, 194, 5, 4);

  // Floating chalk dust motes in sunlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let i = 0; i < 7; i++) {
    const mx = ((i * 163 + timeSec * 14) % (STAGE_W - 80)) + 40;
    const my = 56 + Math.sin(timeSec * 1.1 + i * 1.7) * 24 + (i % 3) * 32;
    ctx.fillRect(Math.round(mx), Math.round(my), 3, 3);
  }
}

function wrapWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawBossSpeechBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';

  const maxTextW = 246;
  const lines = wrapWords(ctx, text, maxTextW);
  const lineHeight = 18;
  const padX = 14;
  const padY = 10;

  let widest = 120;
  for (const line of lines) {
    widest = Math.max(widest, ctx.measureText(line).width);
  }
  const boxW = Math.round(widest + padX * 2);
  const boxH = Math.round(lines.length * lineHeight + padY * 2);

  // Anchor cleanly to the upper-left of Pak Sladek's head so both text and his face stay clear
  const boxRight = 720;
  const boxX = boxRight - boxW;
  const boxY = 18;

  // Pixel drop shadow
  ctx.fillStyle = '#090c12';
  ctx.fillRect(boxX + 4, boxY + 4, boxW, boxH);

  // Dark pixel outer border + white speech fill
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(boxX - 3, boxY - 3, boxW + 6, boxH + 6);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Inner pixel accent stripe
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(boxX, boxY, boxW, 4);

  // Pixel speech tail pointing right/down toward Pak Sladek
  const tailX = boxRight - 2;
  const tailY = boxY + Math.min(boxH - 18, 28);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(tailX, tailY - 2, 18, 12);
  ctx.fillRect(tailX + 10, tailY + 6, 12, 8);
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(tailX - 2, tailY + 1, 16, 6);
  ctx.fillRect(tailX + 10, tailY + 5, 8, 5);

  // Text lines
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, boxX + padX, boxY + padY + idx * lineHeight);
  });

  ctx.restore();
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = ({
  bossSprites,
  playerSprites,
  playerAvatar,
  latestEvent,
  paused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bossSpritesRef = useRef<ProcessedBossSprites | null>(bossSprites);
  const playerSpritesRef = useRef<Record<FighterAvatarId, ProcessedPlayerSprites> | null>(
    playerSprites
  );
  const playerAvatarRef = useRef<FighterAvatarConfig>(playerAvatar || FIGHTER_AVATARS[0]);
  const pausedRef = useRef<boolean>(paused);
  const lastHandledEventIdRef = useRef<number>(0);

  // Scratch canvas for clean white hit-flash silhouette on Pak Sladek
  const flashScratchRef = useRef<HTMLCanvasElement | null>(null);

  const simRef = useRef({
    timeSec: 0,
    hitstop: 0,
    trauma: 0,
    playerPose: 'idle' as PlayerSpritePose,
    playerPoseTimer: 0,
    playerPoseDuration: 0.4,
    playerFlash: 0,
    bossPose: 'idle' as BossSpritePose,
    bossPoseTimer: 0,
    bossPoseDuration: 0.5,
    bossFlash: 0,
    bossXOffset: 0,
    playerXOffset: 0,
    speechBubble: {
      active: false,
      text: '',
      timer: 0,
      duration: 4.2,
    },
    hadouken: {
      active: false,
      x: PLAYER_X + 70,
      y: GROUND_Y - 125,
      targetX: BOSS_X - 40,
    },
    particles: Array.from({ length: 56 }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.5,
      size: 4,
      color: '#fde047',
    })),
    particleCursor: 0,
    callouts: Array.from({ length: 6 }, (): FloatingCallout => ({
      active: false,
      x: 0,
      y: 0,
      vy: -55,
      text: '',
      color: '#fde047',
      life: 0,
      maxLife: 1.0,
      scale: 1,
    })),
    calloutCursor: 0,
  });

  useEffect(() => {
    bossSpritesRef.current = bossSprites;
  }, [bossSprites]);

  useEffect(() => {
    playerSpritesRef.current = playerSprites;
  }, [playerSprites]);

  useEffect(() => {
    playerAvatarRef.current = playerAvatar;
  }, [playerAvatar]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const spawnBurst = (
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedScale = 1
  ) => {
    const sim = simRef.current;
    for (let i = 0; i < count; i++) {
      const p = sim.particles[sim.particleCursor];
      sim.particleCursor = (sim.particleCursor + 1) % sim.particles.length;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = (110 + Math.random() * 220) * speedScale;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 45;
      p.life = 0;
      p.maxLife = 0.32 + Math.random() * 0.25;
      p.size = 4 + Math.floor(Math.random() * 4);
      p.color = colors[i % colors.length];
    }
  };

  const spawnCallout = (
    x: number,
    y: number,
    text: string,
    color: string,
    subText?: string,
    scale = 1
  ) => {
    const sim = simRef.current;
    const c = sim.callouts[sim.calloutCursor];
    sim.calloutCursor = (sim.calloutCursor + 1) % sim.callouts.length;
    c.active = true;
    c.x = x;
    c.y = y;
    c.vy = -52;
    c.text = text;
    c.subText = subText;
    c.color = color;
    c.life = 0;
    c.maxLife = 1.15;
    c.scale = scale;
  };

  useEffect(() => {
    if (!latestEvent || latestEvent.id === lastHandledEventIdRef.current) return;
    lastHandledEventIdRef.current = latestEvent.id;
    const sim = simRef.current;

    if (latestEvent.type === 'reset') {
      sim.playerPose = 'idle';
      sim.bossPose = 'idle';
      sim.playerPoseTimer = 0;
      sim.bossPoseTimer = 0;
      sim.playerFlash = 0;
      sim.bossFlash = 0;
      sim.trauma = 0;
      sim.hitstop = 0;
      sim.bossXOffset = 0;
      sim.playerXOffset = 0;
      sim.speechBubble.active = false;
      sim.speechBubble.text = '';
      sim.hadouken.active = false;
      for (const p of sim.particles) p.active = false;
      for (const c of sim.callouts) c.active = false;
      return;
    }

    if (latestEvent.type === 'player_hit') {
      sim.speechBubble.active = false;
      const kind = latestEvent.attackKind ?? 'jab';
      sim.playerPose = kind;
      sim.playerPoseTimer = 0;
      sim.playerPoseDuration = kind === 'hadouken' ? 0.65 : kind === 'roundhouse' ? 0.55 : 0.42;

      if (kind === 'hadouken') {
        sim.hadouken.active = true;
        sim.hadouken.x = PLAYER_X + 75;
        sim.hadouken.y = GROUND_Y - 125;
        sim.hadouken.targetX = BOSS_X - 45;
        sim.trauma = Math.min(1, sim.trauma + 0.85);
        sim.hitstop = 0.06;
        spawnCallout(
          BOSS_X - 20,
          GROUND_Y - 220,
          '-10!',
          '#38bdf8',
          'SUPER COMBO!',
          1.25
        );
      } else if (kind === 'roundhouse') {
        sim.bossPose = 'hurt';
        sim.bossPoseTimer = 0;
        sim.bossPoseDuration = 0.52;
        sim.bossFlash = 0.1;
        sim.bossXOffset = 22;
        sim.trauma = Math.min(1, sim.trauma + 0.55);
        sim.hitstop = 0.045;
        spawnBurst(BOSS_X - 40, GROUND_Y - 135, 18, ['#fde047', '#f97316', '#ffffff'], 1.15);
        spawnCallout(
          BOSS_X - 10,
          GROUND_Y - 220,
          '-10!',
          '#fde047',
          '2 HIT COMBO!',
          1.12
        );
      } else {
        sim.bossPose = 'hurt';
        sim.bossPoseTimer = 0;
        sim.bossPoseDuration = 0.45;
        sim.bossFlash = 0.08;
        sim.bossXOffset = 14;
        sim.trauma = Math.min(1, sim.trauma + 0.3);
        sim.hitstop = 0.03;
        spawnBurst(BOSS_X - 40, GROUND_Y - 135, 12, ['#fde047', '#ffffff', '#fb923c'], 0.9);
        spawnCallout(BOSS_X - 10, GROUND_Y - 210, '-10!', '#fde047', undefined, 1);
      }
      return;
    }

    if (latestEvent.type === 'boss_hit') {
      sim.bossPose = 'jab';
      sim.bossPoseTimer = 0;
      sim.bossPoseDuration = 0.52;
      sim.bossXOffset = -32;

      sim.playerPose = 'hurt';
      sim.playerPoseTimer = 0;
      sim.playerPoseDuration = 0.52;
      sim.playerFlash = 0.1;
      sim.playerXOffset = -18;
      sim.trauma = Math.min(1, sim.trauma + 0.55);
      sim.hitstop = 0.045;

      spawnBurst(PLAYER_X + 35, GROUND_Y - 125, 16, ['#ef4444', '#fde047', '#ffffff'], 1.0);
      spawnCallout(
        PLAYER_X,
        GROUND_Y - 220,
        '-10!',
        '#f87171',
        latestEvent.timedOut ? 'TIME EXPIRED!' : 'COUNTER STRIKE!',
        1.05
      );
      if (latestEvent.tauntText) {
        sim.speechBubble.active = true;
        sim.speechBubble.text = latestEvent.tauntText;
        sim.speechBubble.timer = 0;
      }
      return;
    }

    if (latestEvent.type === 'phase_up') {
      sim.bossPose = 'powerup';
      sim.bossPoseTimer = 0;
      sim.bossPoseDuration = 1.25;
      sim.trauma = Math.min(1, sim.trauma + 0.65);
      spawnBurst(BOSS_X, GROUND_Y - 110, 26, ['#fde047', '#f472b6', '#ffffff'], 1.25);
      spawnCallout(
        BOSS_X - 20,
        GROUND_Y - 235,
        'POWER UP!',
        '#f472b6',
        latestEvent.bannerText,
        1.1
      );
      return;
    }

    if (latestEvent.type === 'victory_ko') {
      sim.bossPose = 'ko';
      sim.bossPoseTimer = 0;
      sim.bossPoseDuration = 99;
      sim.bossFlash = 0.15;
      sim.trauma = 0.9;
      sim.hitstop = 0.08;
      spawnBurst(BOSS_X, GROUND_Y - 90, 32, ['#fde047', '#38bdf8', '#ffffff'], 1.4);
      spawnCallout(BOSS_X, GROUND_Y - 210, 'K.O.!', '#fde047', 'PAK SLADEK DEFEATED!', 1.3);
      return;
    }

    if (latestEvent.type === 'defeat_ko') {
      sim.playerPose = 'ko';
      sim.playerPoseTimer = 0;
      sim.playerPoseDuration = 99;
      sim.bossPose = 'powerup';
      sim.bossPoseTimer = 0;
      sim.bossPoseDuration = 99;
      sim.playerFlash = 0.15;
      sim.trauma = 0.85;
      sim.hitstop = 0.08;
      spawnBurst(PLAYER_X, GROUND_Y - 70, 28, ['#ef4444', '#f97316', '#ffffff'], 1.3);
      spawnCallout(PLAYER_X, GROUND_Y - 200, 'K.O.!', '#ef4444', 'BACK TO CLASS!', 1.25);
      if (latestEvent.tauntText) {
        sim.speechBubble.active = true;
        sim.speechBubble.text = latestEvent.tauntText;
        sim.speechBubble.timer = 0;
      }
    }
  }, [latestEvent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const sim = simRef.current;

      if (!pausedRef.current) {
        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          sim.timeSec += dt;

          // Update poses back to idle after animation completes (unless KO)
          if (sim.playerPose !== 'idle' && sim.playerPose !== 'ko') {
            sim.playerPoseTimer += dt;
            if (sim.playerPoseTimer >= sim.playerPoseDuration) {
              sim.playerPose = 'idle';
              sim.playerPoseTimer = 0;
            }
          }
          if (sim.bossPose !== 'idle' && sim.bossPose !== 'ko') {
            sim.bossPoseTimer += dt;
            if (sim.bossPoseTimer >= sim.bossPoseDuration) {
              sim.bossPose = 'idle';
              sim.bossPoseTimer = 0;
            }
          }

          // Hadouken flight
          if (sim.hadouken.active) {
            sim.hadouken.x += 1250 * dt;
            if (sim.hadouken.x >= sim.hadouken.targetX) {
              sim.hadouken.active = false;
              sim.bossPose = 'hurt';
              sim.bossPoseTimer = 0;
              sim.bossPoseDuration = 0.6;
              sim.bossFlash = 0.14;
              sim.bossXOffset = 28;
              sim.trauma = Math.min(1, sim.trauma + 0.75);
              sim.hitstop = 0.05;
              spawnBurst(
                BOSS_X - 25,
                GROUND_Y - 125,
                28,
                ['#38bdf8', '#bae6fd', '#fde047', '#ffffff'],
                1.4
              );
            }
          }

          // Smooth spring-back on knockback offsets
          sim.bossXOffset *= Math.exp(-9 * dt);
          sim.playerXOffset *= Math.exp(-9 * dt);

          // Update particles in-place
          for (const p of sim.particles) {
            if (!p.active) continue;
            p.life += dt;
            if (p.life >= p.maxLife) {
              p.active = false;
              continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
          }

          // Update speech bubble timer
          if (sim.speechBubble.active) {
            sim.speechBubble.timer += dt;
            if (sim.speechBubble.timer >= sim.speechBubble.duration) {
              sim.speechBubble.active = false;
            }
          }

          // Update floating callouts in-place
          for (const c of sim.callouts) {
            if (!c.active) continue;
            c.life += dt;
            if (c.life >= c.maxLife) {
              c.active = false;
              continue;
            }
            c.y += c.vy * dt;
            c.vy *= Math.exp(-2.2 * dt);
          }
        }

        sim.playerFlash = Math.max(0, sim.playerFlash - dt);
        sim.bossFlash = Math.max(0, sim.bossFlash - dt);
        sim.trauma = Math.max(0, sim.trauma - dt * 1.9);
      }

      // --- RENDER ---
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      const shakePower = sim.trauma * sim.trauma;
      const shakeX = shakePower > 0.001 ? (Math.random() * 2 - 1) * 14 * shakePower : 0;
      const shakeY = shakePower > 0.001 ? (Math.random() * 2 - 1) * 10 * shakePower : 0;

      ctx.save();
      ctx.translate(Math.round(shakeX), Math.round(shakeY));

      drawBackdrop(ctx, sim.timeSec);

      // Draw Player Fighter (Left Side)
      const pProgress =
        sim.playerPoseDuration > 0 ? sim.playerPoseTimer / sim.playerPoseDuration : 0;
      const activePlayerSheet = playerSpritesRef.current?.[playerAvatarRef.current.id];
      if (activePlayerSheet) {
        const idleCanvas = activePlayerSheet.poses.idle;
        const pCanvas = activePlayerSheet.poses[sim.playerPose] || idleCanvas;
        const baseScale = 220 / idleCanvas.height;
        const drawW = Math.round(pCanvas.width * baseScale);
        const drawH = Math.round(pCanvas.height * baseScale);

        const idleBobY =
          sim.playerPose === 'idle' ? Math.round(Math.sin(sim.timeSec * 6.5) * 3) : 0;
        const lungeX =
          sim.playerPose === 'jab'
            ? Math.sin(Math.min(1, pProgress) * Math.PI) * 32 + 28
            : sim.playerPose === 'roundhouse'
              ? Math.sin(Math.min(1, pProgress) * Math.PI) * 44
              : sim.playerPose === 'hadouken'
                ? 18
                : sim.playerPose === 'hurt'
                  ? -Math.sin(Math.min(1, pProgress) * Math.PI) * 20
                  : 0;
        const liftY =
          sim.playerPose === 'roundhouse'
            ? Math.round(Math.sin(Math.min(1, pProgress) * Math.PI) * 38) + 12
            : 0;

        const centerX = PLAYER_X + sim.playerXOffset + lungeX;
        const drawX = Math.round(centerX - drawW / 2);
        const drawY = Math.round(GROUND_Y - drawH + idleBobY - liftY);

        // Contact shadow on wooden dojo floor
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(
          centerX,
          GROUND_Y + 4,
          sim.playerPose === 'ko' || sim.playerPose === 'hurt'
            ? 78
            : sim.playerPose === 'roundhouse'
              ? 64
              : 54,
          11,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        if (sim.playerFlash > 0) {
          if (!flashScratchRef.current) {
            flashScratchRef.current = document.createElement('canvas');
          }
          const scratch = flashScratchRef.current;
          if (scratch.width !== pCanvas.width || scratch.height !== pCanvas.height) {
            scratch.width = pCanvas.width;
            scratch.height = pCanvas.height;
          }
          const sctx = scratch.getContext('2d');
          if (sctx) {
            sctx.clearRect(0, 0, scratch.width, scratch.height);
            sctx.globalCompositeOperation = 'source-over';
            sctx.drawImage(pCanvas, 0, 0);
            sctx.globalCompositeOperation = 'source-atop';
            sctx.fillStyle = '#ffffff';
            sctx.fillRect(0, 0, scratch.width, scratch.height);
            ctx.drawImage(scratch, drawX, drawY, drawW, drawH);
          } else {
            ctx.drawImage(pCanvas, drawX, drawY, drawW, drawH);
          }
        } else {
          ctx.drawImage(pCanvas, drawX, drawY, drawW, drawH);
        }
      } else {
        drawPlayerFighter(
          ctx,
          PLAYER_X + sim.playerXOffset,
          GROUND_Y,
          sim.playerPose,
          sim.timeSec,
          pProgress,
          sim.playerFlash > 0,
          playerAvatarRef.current
        );
      }

      // Draw Pak Sladek Boss (Right Side)
      const sprites = bossSpritesRef.current;
      if (sprites) {
        const spriteCanvas = sprites.poses[sim.bossPose] || sprites.poses.idle;
        // Normalize visual height (~222px for upright poses, ~135px for ko)
        const targetH = sim.bossPose === 'ko' ? 132 : sim.bossPose === 'powerup' ? 236 : 222;
        const scale = targetH / spriteCanvas.height;
        const drawW = Math.round(spriteCanvas.width * scale);
        const drawH = Math.round(spriteCanvas.height * scale);

        const idleBobY =
          sim.bossPose === 'idle' ? Math.round(Math.sin(sim.timeSec * 5.2) * 3) : 0;
        const drawX = Math.round(BOSS_X + sim.bossXOffset - drawW / 2);
        const drawY = Math.round(GROUND_Y - drawH + idleBobY);

        // Shadow under Pak Sladek
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.ellipse(
          BOSS_X + sim.bossXOffset,
          GROUND_Y + 4,
          sim.bossPose === 'ko' ? 80 : 54,
          11,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Power-up glow behind Pak Sladek
        if (sim.bossPose === 'powerup') {
          ctx.save();
          ctx.fillStyle = `rgba(253, 224, 71, ${0.18 + Math.sin(sim.timeSec * 18) * 0.08})`;
          ctx.beginPath();
          ctx.ellipse(BOSS_X, GROUND_Y - 110, 88, 122, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (sim.bossFlash > 0) {
          if (!flashScratchRef.current) {
            flashScratchRef.current = document.createElement('canvas');
          }
          const scratch = flashScratchRef.current;
          if (scratch.width !== spriteCanvas.width || scratch.height !== spriteCanvas.height) {
            scratch.width = spriteCanvas.width;
            scratch.height = spriteCanvas.height;
          }
          const sctx = scratch.getContext('2d');
          if (sctx) {
            sctx.clearRect(0, 0, scratch.width, scratch.height);
            sctx.globalCompositeOperation = 'source-over';
            sctx.drawImage(spriteCanvas, 0, 0);
            sctx.globalCompositeOperation = 'source-atop';
            sctx.fillStyle = '#ffffff';
            sctx.fillRect(0, 0, scratch.width, scratch.height);
            ctx.drawImage(scratch, drawX, drawY, drawW, drawH);
          } else {
            ctx.drawImage(spriteCanvas, drawX, drawY, drawW, drawH);
          }
        } else {
          ctx.drawImage(spriteCanvas, drawX, drawY, drawW, drawH);
        }
      }

      // Draw Hadouken projectile if active
      if (sim.hadouken.active) {
        drawHadoukenProjectile(ctx, sim.hadouken.x, sim.hadouken.y, sim.timeSec);
      }

      // Draw pooled particles
      for (const p of sim.particles) {
        if (!p.active) continue;
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Draw floating pixel damage / combo callouts
      for (const c of sim.callouts) {
        if (!c.active) continue;
        const alpha = Math.min(1, (1 - c.life / c.maxLife) * 1.6);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.textAlign = 'center';

        const fontSize = Math.round(24 * c.scale);
        ctx.font = `900 ${fontSize}px "Press Start 2P", monospace`;
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#090c12';
        ctx.strokeText(c.text, Math.round(c.x), Math.round(c.y));
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));

        if (c.subText) {
          ctx.font = '900 13px "Press Start 2P", monospace';
          ctx.lineWidth = 5;
          ctx.strokeText(c.subText, Math.round(c.x), Math.round(c.y - 30));
          ctx.fillStyle = '#ffffff';
          ctx.fillText(c.subText, Math.round(c.x), Math.round(c.y - 30));
        }
        ctx.restore();
      }

      // Draw Pak Sladek's corny math pun speech bubble if active
      if (sim.speechBubble.active && sim.speechBubble.text) {
        const remaining = sim.speechBubble.duration - sim.speechBubble.timer;
        const alpha = Math.min(1, remaining * 3);
        drawBossSpeechBubble(ctx, sim.speechBubble.text, Math.max(0, alpha));
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full bg-[#090d14] border-y-4 border-amber-500/80 shadow-[inset_0_0_32px_rgba(0,0,0,0.45)]">
      <div className="w-full max-w-[1105px] mx-auto">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          data-testid="arena-canvas"
          className="block w-full aspect-[1040/320] pixelated"
        />
      </div>
    </div>
  );
};
