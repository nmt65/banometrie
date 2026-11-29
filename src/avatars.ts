export const AVATAR_NAMES = ['Irina','Luca','Amira','Radu','Ilinca','Tudor'] as const;
export const avatarName = (style: number) => AVATAR_NAMES[Math.max(0,Math.min(5,Math.trunc(Number(style)||0)))];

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
  "./painted/walk-0.webp",
  "./painted/walk-1.webp",
  "./painted/walk-2.webp",
  "./painted/walk-3.webp",
  "./painted/walk-4.webp",
  "./painted/walk-5.webp",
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

// Local 418×627 garment silhouettes for the three walking poses. The second
// row repeats the same poses with tiny artwork variations, so each silhouette
// is placed once per atlas cell. Deliberately conservative edges stop before
// hands, face, trousers and shoes; the source alpha mask then preserves every
// painted fold within the selected jacket/hoodie area.
const WORLD_GARMENT_POSES = [
  "M142 142 C173 137 231 137 260 155 C270 177 272 210 282 235 C291 251 304 261 315 269 L292 300 C267 287 246 266 235 244 L236 326 C209 342 162 344 132 326 L124 257 C116 278 107 300 91 314 L69 285 C91 261 103 232 109 190 C115 166 126 151 142 142 Z",
  "M143 143 C175 138 232 138 260 157 C268 181 270 213 282 235 C295 254 311 263 323 270 L300 300 C273 289 248 268 236 244 L237 326 C208 342 161 343 132 325 L124 255 C116 277 106 297 91 310 L70 282 C91 260 102 230 109 190 C115 166 127 151 143 143 Z",
  "M145 143 C177 138 233 139 260 159 C269 183 270 212 282 231 C294 248 308 255 320 261 L300 292 C272 282 250 263 237 241 L238 326 C209 342 163 343 133 325 L125 252 C116 273 105 292 91 303 L72 276 C92 254 103 225 111 188 C117 166 129 151 145 143 Z",
] as const;

function walkingGarmentClip(style: number) {
  const open = style === 3 || style === 5;
  return [0, 1].flatMap((row) => WORLD_GARMENT_POSES.map((pose, col) => {
    const cutout = open ? " M166 162 C184 154 214 154 232 163 L230 319 C211 326 188 326 169 319 Z" : "";
    return `<path d="${pose}${cutout}" fill-rule="evenodd" transform="translate(${col * 418} ${row * 627})"/>`;
  })).join("");
}

function accessorySvg(accessory: string, style: number, instance: number) {
  if (accessory === "glasses") {
    return `<g class="painted-avatar__accessory-stroke painted-avatar__glasses"><rect x="80" y="41" width="18" height="13" rx="5"/><rect x="102" y="41" width="18" height="13" rx="5"/><path d="M98 47q2-2 4 0M80 45l-6-2m46 2 6-2"/></g>`;
  }
  if (accessory === "headphones") {
    const sourceId = `pv-headphones-art-${instance}`;
    const shiftY = [0, -1, 0, 1, 2, -1][style];
    // Fit the band and slim front-facing cups independently. The original
    // object art has wide inward-facing cushions, which would cover the face.
    return `<defs><image id="${sourceId}" href="./painted/headphones-v2.webp" width="1254" height="1254"/></defs><g class="painted-avatar__headphones-art" transform="translate(0 ${shiftY})"><svg x="70" y="17" width="60" height="29" viewBox="66 68 1120 552" preserveAspectRatio="none" overflow="hidden"><use href="#${sourceId}"/></svg><svg x="68" y="41" width="13" height="22" viewBox="66 600 480 603" preserveAspectRatio="none" overflow="hidden"><use href="#${sourceId}"/></svg><svg x="119" y="41" width="13" height="22" viewBox="726 600 460 603" preserveAspectRatio="none" overflow="hidden"><use href="#${sourceId}"/></svg></g>`;
  }
  return "";
}

function garmentTintFilter(id: string, colour: string, style: number) {
  const baseLuminance = [0.48,0.78,0.48,0.32,0.48,0.24][style];
  const channels = [1,3,5].map(index=>parseInt(colour.slice(index,index+2),16)/255/baseLuminance);
  const values = channels.map(gain=>`${(.2126*gain).toFixed(4)} ${(.7152*gain).toFixed(4)} ${(.0722*gain).toFixed(4)} 0 0`).join(' ')+' 0 0 0 1 0';
  return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${values}"/></filter>`;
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
  const worldClipId = `pv-world-garment-${instance}`;
  const worldAlphaId = `pv-world-alpha-${instance}`;
  const atlasX = -col * 200 + shiftX * 2;
  const atlasY = -row * 300;
  const colourLayer = shirt ? `<svg class="painted-avatar__colour" viewBox="0 0 200 300" preserveAspectRatio="none"><defs><clipPath id="${clipId}"><path d="${garmentPathFor(style)}" fill-rule="evenodd"/></clipPath>${garmentTintFilter(alphaId,shirt,style)}</defs><image href="./painted/avatars.webp" x="${atlasX}" y="${atlasY}" width="600" height="600" filter="url(#${alphaId})" clip-path="url(#${clipId})"/></svg>` : "";
  // Each town character owns a real six-pose 3×2 cycle. The controller changes
  // this viewBox while moving; frame 0 remains the crisp idle pose.
  const worldColour = shirt ? `<defs><clipPath id="${worldClipId}">${walkingGarmentClip(style)}</clipPath>${garmentTintFilter(worldAlphaId,shirt,style)}</defs><image class="painted-avatar__world-colour" href="${WALK_ASSETS[style]}" width="1254" height="1254" filter="url(#${worldAlphaId})" clip-path="url(#${worldClipId})"/>` : "";
  const worldAvatar = `<svg class="painted-avatar__world" data-world-style="${style}" data-walk-frame="0" viewBox="0 0 418 627" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image class="painted-avatar__world-image" href="${WALK_ASSETS[style]}" width="1254" height="1254"/>${worldColour}</svg>`;

  return `<span class="${classes}" role="img" aria-label="Avatar personalizat" style="--avatar-col:${col};--avatar-row:${row};--avatar-shift-x:${shiftX}%;--avatar-world-aspect:2/3${colourStyle}"><span class="painted-avatar__canvas" aria-hidden="true"><span class="painted-avatar__base"></span>${colourLayer}<svg class="painted-avatar__accessory" viewBox="0 0 200 300" preserveAspectRatio="none">${accessorySvg(accessory, style, instance)}</svg></span>${worldAvatar}</span>`;
}

export function avatarMarkup(profile: PaintedAvatarProfile, className = ""): string {
  return renderAvatar(profile, className, false);
}

export function avatarPortrait(profile: PaintedAvatarProfile, className = ""): string {
  return renderAvatar(profile, className, true);
}
