export type PaintedAvatarProfile = {
  style: number;
  shirt: string;
  accessory: string;
};

export const PAINTED_AVATAR_STYLES = [
  { id: 0, col: 0, row: 0, shiftX: -14, worldCrop: [120, 8, 269, 597] },
  { id: 1, col: 1, row: 0, shiftX: 0, worldCrop: [494, 12, 267, 593] },
  { id: 2, col: 2, row: 0, shiftX: 12, worldCrop: [888, 18, 269, 583] },
  { id: 3, col: 0, row: 1, shiftX: -14, worldCrop: [112, 629, 275, 609] },
  { id: 4, col: 1, row: 1, shiftX: 0, worldCrop: [496, 639, 269, 601] },
  { id: 5, col: 2, row: 1, shiftX: 12, worldCrop: [892, 635, 261, 603] },
] as const;

const SAFE_COLOUR = /^#[0-9a-f]{6}$/i;
const DEFAULT_SHIRT = "#9b7bd4";
const ACCESSORIES = new Set(["none", "glasses", "headphones"]);
const WALK_ASSETS = [
  "./painted/walk-0.png",
  "./painted/walk-1.png",
  "./painted/walk-2.png",
  "./painted/walk-3.png",
  "./painted/walk-4.png",
  "./painted/walk-5.png",
] as const;
let avatarInstance = 0;

const clampStyle = (value: unknown) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(5, Math.trunc(numeric))) : 0;
};

const safeColour = (value: unknown) => {
  if (value === "original") return null;
  return typeof value === "string" && SAFE_COLOUR.test(value) ? value : DEFAULT_SHIRT;
};

const safeAccessory = (value: unknown) =>
  typeof value === "string" && ACCESSORIES.has(value) ? value : "none";

const safeClasses = (value = "") => value
  .split(/\s+/)
  .filter((token) => /^[a-zA-Z][\w-]*$/.test(token))
  .join(" ");

// Shared pose garment: hood/shoulders, sleeves and torso only. The curved shape
// deliberately stops above the trousers and below the hair/face so the base's
// skin, hair and shoes never receive the chosen hoodie colour.
const outerGarmentPath = "M78 65 C84 71 91 74 100 74 C109 74 116 71 122 65 C136 69 144 78 148 92 L156 132 C158 143 153 150 143 153 L134 133 L132 160 L68 160 L66 133 L57 153 C47 150 42 143 44 132 L52 92 C56 78 64 69 78 65 Z M50 137 C50 131 55 127 62 128 C68 130 70 136 67 142 C64 147 56 148 52 144 C51 142 50 140 50 137 Z M150 137 C150 131 145 127 138 128 C132 130 130 136 133 142 C136 147 144 148 148 144 C149 142 150 140 150 137 Z";
const openJacketCutout = " M85 72 C90 76 95 78 100 78 C105 78 110 76 115 72 L119 154 L81 154 Z";
const garmentPathFor = (style: number) =>
  style === 3 || style === 5 ? `${outerGarmentPath}${openJacketCutout}` : outerGarmentPath;

function accessorySvg(accessory: string) {
  if (accessory === "glasses") {
    return `<g class="painted-avatar__accessory-stroke painted-avatar__glasses"><rect x="80" y="41" width="18" height="13" rx="5"/><rect x="102" y="41" width="18" height="13" rx="5"/><path d="M98 47q2-2 4 0M80 45l-6-2m46 2 6-2"/></g>`;
  }
  if (accessory === "headphones") {
    return `<g class="painted-avatar__headphones"><path class="painted-avatar__accessory-band" d="M72 51Q72 23 100 23t28 28"/><rect x="67" y="41" width="12" height="26" rx="6"/><rect x="121" y="41" width="12" height="26" rx="6"/><path class="painted-avatar__accessory-detail" d="m127 47 2 4 4 1-3 3 1 5-4-2-4 2 1-5-3-3 4-1Z"/></g>`;
  }
  return "";
}

function renderAvatar(profile: PaintedAvatarProfile, className: string, portrait: boolean) {
  const style = clampStyle(profile.style);
  const shirt = safeColour(profile.shirt);
  const accessory = safeAccessory(profile.accessory);
  const styleShape = PAINTED_AVATAR_STYLES[style];
  const { col, row, shiftX } = styleShape;
  const extraClass = safeClasses(className);
  const classes = ["painted-avatar", portrait ? "painted-avatar--portrait" : "", shirt ? "" : "painted-avatar--original", extraClass]
    .filter(Boolean)
    .join(" ");
  const colourStyle = shirt ? `;--avatar-shirt:${shirt}` : "";
  const instance = avatarInstance += 1;
  const clipId = `pv-garment-${instance}`;
  const alphaId = `pv-alpha-${instance}`;
  const atlasX = -col * 200 + shiftX * 2;
  const atlasY = -row * 300;
  const colourLayer = shirt ? `<svg class="painted-avatar__colour" viewBox="0 0 200 300" preserveAspectRatio="none"><defs><clipPath id="${clipId}"><path d="${garmentPathFor(style)}" fill-rule="evenodd"/></clipPath><mask id="${alphaId}" x="0" y="0" width="200" height="300" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image href="./painted/avatars.png" x="${atlasX}" y="${atlasY}" width="600" height="600"/></mask></defs><rect width="200" height="300" fill="${shirt}" clip-path="url(#${clipId})" mask="url(#${alphaId})"/></svg>` : "";
  // Each town character owns a real six-pose 3×2 cycle. The controller changes
  // this viewBox while moving; frame 0 remains the crisp idle pose.
  const worldAvatar = `<svg class="painted-avatar__world" data-world-style="${style}" data-walk-frame="0" viewBox="0 0 418 627" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image class="painted-avatar__world-image" href="${WALK_ASSETS[style]}" width="1254" height="1254"/></svg>`;

  return `<span class="${classes}" role="img" aria-label="Avatar personalizat" style="--avatar-col:${col};--avatar-row:${row};--avatar-shift-x:${shiftX}%;--avatar-world-aspect:2/3${colourStyle}"><span class="painted-avatar__canvas" aria-hidden="true"><span class="painted-avatar__base"></span>${colourLayer}<svg class="painted-avatar__accessory" viewBox="0 0 200 300" preserveAspectRatio="none">${accessorySvg(accessory)}</svg></span>${worldAvatar}</span>`;
}

export function avatarMarkup(profile: PaintedAvatarProfile, className = ""): string {
  return renderAvatar(profile, className, false);
}

export function avatarPortrait(profile: PaintedAvatarProfile, className = ""): string {
  return renderAvatar(profile, className, true);
}
