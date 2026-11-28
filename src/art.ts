export type AvatarLook = {
  skin: string;
  hair: string;
  shirt: string;
  style: number;
  accessory: string;
};

const SAFE = /^#[0-9a-f]{6}$/i;
const colour = (value: unknown, fallback: string) =>
  typeof value === "string" && SAFE.test(value) ? value : fallback;

const esc = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

// Deterministic per-look namespace keeps fragment references local when several
// avatars are injected into the same document (header, map, NPCs and dialogs).
const fragmentNamespace = (value: string) => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `pv-${(hash >>> 0).toString(36)}`;
};

const svgShell = (viewBox: string, body: string, label: string, size?: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"${size ? ` width="${size}" height="${size}"` : ""} role="img" aria-label="${esc(label)}">${body}</svg>`;

export function avatarSvg(look: Partial<AvatarLook> = {}, size = 220): string {
  const skin = colour(look.skin, "#F6B58C");
  const hair = colour(look.hair, "#55322D");
  const shirt = colour(look.shirt, "#8D79D8");
  const style = Number.isInteger(look.style) ? Math.max(0, Math.min(3, Number(look.style))) : 0;
  const accessory = ["none", "glasses", "headphones"].includes(look.accessory || "") ? look.accessory : "none";
  const ns = fragmentNamespace(`${skin}|${hair}|${shirt}|${style}|${accessory}|${size}`);
  const hairBack = style === 0
    ? `<path d="M48 87Q45 38 100 29q59 3 61 59l-11 38-15-9-7 24H72l-8-24-14 10Z" fill="${hair}"/><path d="m54 91-14 20 18-3m88-17 15 20-19-3" fill="${hair}"/>`
    : style === 1
      ? `<path d="M50 91Q46 38 100 29q61 3 61 63l-7 73H47Z" fill="${hair}"/><path d="M52 121q7 31 23 42m75-42q-7 31-23 42" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="6"/>`
      : style === 2
        ? `<path d="M49 91Q46 38 100 29q61 2 61 64l-6 71H46Z" fill="${hair}"/><circle cx="135" cy="32" r="25" fill="${hair}"/><path d="M121 20q17-14 31 2" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="5" stroke-linecap="round"/>`
        : `<path d="M47 91Q44 40 99 29q58 4 64 62l-7 73H46Z" fill="${hair}"/><g fill="${hair}"><circle cx="48" cy="75" r="15"/><circle cx="157" cy="70" r="16"/><circle cx="57" cy="50" r="13"/><circle cx="144" cy="47" r="14"/></g>`;
  const fringe = style === 2
    ? `<path d="M63 63q15-25 37-24 25 0 43 22-27-12-43 7-17-18-37-5Z" fill="${hair}"/>`
    : style === 3
      ? `<path d="M61 65q8-29 39-28 34 0 45 28-17-12-28-2l-15-18-13 19-13-12Z" fill="${hair}"/>`
      : `<path d="M59 65q10-30 42-28 30 1 43 29-24-14-42-3-20-12-43 2Z" fill="${hair}"/>`;
  const gear = accessory === "glasses"
    ? `<g fill="none" stroke="#523F56" stroke-width="4"><circle cx="78" cy="85" r="14"/><circle cx="124" cy="85" r="14"/><path d="M92 85h18m28-2 14-5M64 83 51 78"/></g>`
    : accessory === "headphones"
      ? `<path d="M53 83q-2-49 48-50 49 1 48 50" fill="none" stroke="#FFF7EA" stroke-width="9"/><rect x="43" y="76" width="19" height="38" rx="9" fill="#FFF7EA" stroke="#66577C" stroke-width="3"/><rect x="140" y="76" width="19" height="38" rx="9" fill="#FFF7EA" stroke="#66577C" stroke-width="3"/><path d="m148 87 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#FFB94E"/>`
      : "";
  return svgShell("0 0 200 285", `
    <defs><filter id="${ns}-shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#473B5A" flood-opacity=".2"/></filter><linearGradient id="${ns}-shirt" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#5b477c" stop-opacity=".18"/></linearGradient></defs>
    <ellipse cx="100" cy="275" rx="48" ry="8" fill="#5A4E68" opacity=".16"/>
    <g filter="url(#${ns}-shadow)">${hairBack}
      <path d="M72 211h27l-3 53H67q-4-25 5-53Zm29 0h27q9 28 5 53h-29Z" fill="#4D536F"/><path d="M98 220v42" stroke="#343A57" stroke-width="4"/>
      <path d="M65 258q14-5 31 1l5 13H61q-4-8 4-14Zm39 1q17-6 31-1 8 6 4 14h-40Z" fill="#FFF3DB" stroke="#66577C" stroke-width="3"/><path d="M67 264h27m12 0h27" stroke="#E9A47E" stroke-width="3"/>
      <path d="M65 164q-18 10-25 43-4 21 11 27 13 2 19-18l14-45Z" fill="${shirt}" stroke="#705D84" stroke-width="2"/><path d="M136 164q18 10 25 43 4 21-11 27-13 2-19-18l-14-45Z" fill="${shirt}" stroke="#705D84" stroke-width="2"/>
      <path d="M54 216q3-69 47-70 45 1 49 70-19 9-49 9t-47-9Z" fill="${shirt}"/><path d="M67 174q34 18 67 0v42q-33 12-67 0Z" fill="url(#${ns}-shirt)"/>
      <path d="M45 222q0 13 11 13 12-1 11-15l-2-8-17 1Z" fill="${skin}" stroke="#9A604F" stroke-width="2"/><path d="M155 222q0 13-11 13-12-1-11-15l2-8 17 1Z" fill="${skin}" stroke="#9A604F" stroke-width="2"/>
      <path d="M80 146q20 14 40 0v24q-20 13-40 0Z" fill="${skin}"/><path d="M54 84q0-42 47-42t47 42q0 52-47 68-47-16-47-68Z" fill="${skin}" stroke="#9A604F" stroke-width="2"/><path d="M55 88q-12-3-12 13 2 17 17 17m88-30q12-3 12 13-2 17-17 17" fill="${skin}" stroke="#9A604F" stroke-width="2"/><path d="M48 72q12-34 49-40" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7" stroke-linecap="round"/>${fringe}
      <ellipse cx="73" cy="105" rx="10" ry="5" fill="#F17B77" opacity=".32"/><ellipse cx="130" cy="105" rx="10" ry="5" fill="#F17B77" opacity=".32"/>
      <path d="M69 80q9-7 18 0M115 80q9-7 18 0" fill="none" stroke="${hair}" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="79" cy="90" rx="7" ry="10" fill="#3D313B"/><ellipse cx="123" cy="90" rx="7" ry="10" fill="#3D313B"/><circle cx="81" cy="87" r="2.5" fill="white"/><circle cx="125" cy="87" r="2.5" fill="white"/><path d="m70 86-6-3m68 3 6-3" stroke="#3D313B" stroke-width="3" stroke-linecap="round"/><path d="m100 93-3 12 7 1" fill="none" stroke="#D47766" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M91 111q11 10 22 0-3 19-12 19-8 0-10-19Z" fill="#8E3C42"/><path d="M95 120q7-5 14 0" stroke="#FF8D8B" stroke-width="4" stroke-linecap="round"/>${gear}
      <path d="M80 163 67 153m55 10 13-10" stroke="#FFF4E5" stroke-width="5" stroke-linecap="round"/><path d="M85 176v22m31-22v22" stroke="#FFF4E5" stroke-width="3" stroke-linecap="round"/><circle cx="85" cy="200" r="4" fill="#FFD065"/><circle cx="116" cy="200" r="4" fill="#FFD065"/>
      <path d="M76 203q25-11 50 0v15q-24 9-50 0Z" fill="none" stroke="#705D84" stroke-width="3"/><path d="M101 205v15" stroke="#705D84" stroke-width="2"/>
    </g>`, "Avatar Până Vineri", Math.max(32, Math.min(800, Number(size) || 220)));
}

const tree = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="29" rx="24" ry="9" fill="#44524B" opacity=".16"/><path d="M-4 23 1-16 7 23Z" fill="#8A604B"/><circle cy="-23" r="22" fill="#61A876"/><circle cx="-14" cy="-17" r="13" fill="#78C58A"/><circle cx="13" cy="-20" r="14" fill="#4E9669"/><circle cx="-7" cy="-34" r="12" fill="#86CF92"/></g>`;
const windowUnit = (x: number, y: number, w = 30, h = 36) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="5" fill="#FFF4C8" stroke="#66577C" stroke-width="4"/><path d="M${w / 2} 2v${h - 4}M2 ${h / 2}h${w - 4}" stroke="#BBDDEA" stroke-width="3"/></g>`;
const flower = (x: number, y: number, c = "#FF756C") => `<g transform="translate(${x} ${y})"><path d="M0 9V22" stroke="#43845D" stroke-width="3"/><circle cy="4" r="5" fill="${c}"/><circle cx="5" cy="8" r="5" fill="${c}"/><circle cx="-5" cy="8" r="5" fill="${c}"/><circle cy="9" r="3" fill="#FFD65C"/></g>`;

export function townSvg(): string {
  return svgShell("0 0 1200 780", `
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#E9DFFF"/><stop offset=".45" stop-color="#CDE8E0"/><stop offset="1" stop-color="#99CF9F"/></linearGradient>
    <pattern id="grass" width="42" height="42" patternUnits="userSpaceOnUse"><rect width="42" height="42" fill="#A8D79B"/><path d="m5 35 4-7m23-11 4-7M18 8l2-5" stroke="#82C086" stroke-width="2" opacity=".45"/></pattern>
    <filter id="shadow" x="-30%" y="-30%" width="170%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#51455F" flood-opacity=".24"/></filter>
    <linearGradient id="road" x2="0" y2="1"><stop stop-color="#E7D8C8"/><stop offset="1" stop-color="#D1BEAE"/></linearGradient>
    <linearGradient id="water" x2="0" y2="1"><stop stop-color="#D7FBFF"/><stop offset="1" stop-color="#75C8D4"/></linearGradient>
  </defs>
  <rect width="1200" height="780" fill="url(#sky)"/><path d="M0 165q110-82 219 0 110-116 230-12 100-104 203 6 108-127 232-8 120-87 316 13v120H0Z" fill="#8AB995" opacity=".45"/><rect y="124" width="1200" height="656" fill="url(#grass)"/>
  <path d="M0 425q220-42 411-14 165 24 314-35 215-85 475-27v113q-221-50-424 32-170 68-359 34Q199 490 0 545Z" fill="url(#road)" stroke="#F7EBDC" stroke-width="13"/>
  <path d="M430 124q-11 109 29 207 48 117 12 241-25 85-5 208h112q-20-127 14-217 45-122-4-251-35-91-24-188Z" fill="url(#road)" stroke="#F7EBDC" stroke-width="13"/>
  <path d="M807 124q-44 104-3 195 37 82 12 181-30 119 10 280h113q-45-164-10-278 31-104-11-198-40-89 7-180Z" fill="url(#road)" stroke="#F7EBDC" stroke-width="13"/>
  <g stroke="#FFF9E9" stroke-width="7" stroke-linecap="round" opacity=".8"><path d="M24 478h50m60-10h50m620-39h52m70-32h52"/><path d="M520 161v43m10 70v43m-14 300v45m11 70v31m348-601-9 43m11 69-4 43m0 319 4 43m5 68 8 31"/></g>
  ${tree(45,190,1.2)}${tree(112,135,.9)}${tree(332,145,1.1)}${tree(710,145,.9)}${tree(1115,163,1.3)}${tree(1156,505,1)}${tree(1075,710,.9)}${tree(392,704,1.1)}${tree(84,684,1.15)}${tree(703,370,.8)}
  <g transform="translate(700 388)" filter="url(#shadow)"><ellipse cy="28" rx="92" ry="34" fill="#EFE4D6"/><ellipse cy="20" rx="72" ry="25" fill="url(#water)" stroke="#FFF8EB" stroke-width="8"/><path d="M0 14V-45" stroke="#E8EFF0" stroke-width="13"/><path d="M-22-26Q0-52 22-26M-13-45Q0-65 13-45" fill="none" stroke="#D9F8FF" stroke-width="6" stroke-linecap="round"/><circle cy="-47" r="9" fill="#FFF9DF"/></g>
  <!-- home: center 210,250 -->
  <g transform="translate(210 250)" filter="url(#shadow)"><path d="M75-31 103-15v88L75 87Z" fill="#D9A681" stroke="#8F695E" stroke-width="6"/><path d="m73-35 25 1 8 20-31-5Z" fill="#695D91"/></g>
  <g transform="translate(210 250)" filter="url(#shadow)"><ellipse cy="92" rx="116" ry="28" fill="#506651" opacity=".18"/><path d="M-93-35 0-104 98-34 75-9H-75Z" fill="#7A6CA7" stroke="#5D527D" stroke-width="7"/><path d="m-77-27 78-57 80 57v112H-77Z" fill="#FFD6AF" stroke="#8F695E" stroke-width="6"/><path d="M-90-30 0-101l99 71-16 20L0-75l-76 65Z" fill="#9C8CC7"/><rect x="-17" y="30" width="42" height="55" rx="7" fill="#B66E62"/>${windowUnit(-61,-6)}${windowUnit(34,-6)}<path d="M-94 77q32-24 63 0" fill="#70A96E"/>${flower(-71,58)}${flower(-45,61,"#AE7FE1")}<path d="M55 74h50" stroke="#F5E7D5" stroke-width="10"/><path d="M64 43v42m25-43v42" stroke="#8E6554" stroke-width="5"/></g>
  <!-- school: center 600,180 -->
  <g transform="translate(600 180)" filter="url(#shadow)"><path d="M101-38 123-24v103l-22 17Z" fill="#D5C6A3" stroke="#8D6F78" stroke-width="6"/><path d="m101-40 19 2 4 15-23-7Z" fill="#8D7DB3"/></g>
  <g transform="translate(600 180)" filter="url(#shadow)"><ellipse cy="100" rx="123" ry="27" fill="#506651" opacity=".18"/><rect x="-104" y="-36" width="208" height="130" rx="10" fill="#FFF0C8" stroke="#8D6F78" stroke-width="6"/><path d="m-119-37 119-61 119 61Z" fill="#B7A8DB" stroke="#62587E" stroke-width="7"/><path d="M-27-65 0-102l27 37v28h-54Z" fill="#9584C4"/><circle cy="-63" r="15" fill="#FFF8DD" stroke="#66577C" stroke-width="4"/><path d="M0-63v-9m0 9 8 4" stroke="#66577C" stroke-width="3" stroke-linecap="round"/>${windowUnit(-82,-15,31,34)}${windowUnit(51,-15,31,34)}${windowUnit(-82,37,31,34)}${windowUnit(51,37,31,34)}<rect x="-25" y="27" width="50" height="67" rx="7" fill="#75AF9F"/><path d="M0 30v61" stroke="#E9F6DC" stroke-width="4"/><path d="M-125 93h250" stroke="#F7ECDD" stroke-width="12"/></g>
  <!-- market: center 980,300 -->
  <g transform="translate(980 300)" filter="url(#shadow)"><path d="M91-45 112-31v101L91 84Z" fill="#DDA184" stroke="#925E68" stroke-width="6"/><path d="m91-48 14 5 8 14-22-5Z" fill="#C45562"/></g>
  <g transform="translate(980 300)" filter="url(#shadow)"><ellipse cy="88" rx="114" ry="27" fill="#506651" opacity=".18"/><rect x="-94" y="-44" width="188" height="126" rx="13" fill="#FFD0B5" stroke="#925E68" stroke-width="6"/><path d="m-103-43 22-54H82l22 54Z" fill="#EF6F72" stroke="#934D5D" stroke-width="7"/><path d="M-93-38h186v34q-15 19-31 0-16 19-31 0-16 19-31 0-16 19-31 0-16 19-31 0-16 19-31 0Z" fill="#FFF0D2"/><path d="M-93-38h31v34q-15 19-31 0Zm62 0H0v34q-15 19-31 0Zm62 0h31v34q-15 19-31 0Z" fill="#F26F70"/><rect x="-70" y="16" width="64" height="44" rx="6" fill="#8FD1D1" stroke="#6C5573" stroke-width="5"/><rect x="25" y="13" width="44" height="69" rx="6" fill="#8A6A78"/><path d="M-74 72h70m-60-56v44m30-44v44" stroke="#EAF9EE" stroke-width="4"/><g transform="translate(58 -71)"><circle r="26" fill="#FFF7E5"/><path d="m-10-7 7 25h22l5-17H-5m2 17 21 0" fill="none" stroke="#F06C69" stroke-width="5"/><circle cx="1" cy="23" r="3" fill="#66577C"/><circle cx="18" cy="23" r="3" fill="#66577C"/></g></g>
  <!-- clothes: center 230,560 -->
  <g transform="translate(230 560)" filter="url(#shadow)"><path d="M91-44 113-30v102L91 87Z" fill="#AB95C3" stroke="#715C83" stroke-width="6"/><path d="m91-47 15 5 8 14-23-5Z" fill="#554F7D"/></g>
  <g transform="translate(230 560)" filter="url(#shadow)"><ellipse cy="91" rx="112" ry="26" fill="#506651" opacity=".18"/><rect x="-94" y="-43" width="188" height="128" rx="12" fill="#D7C4EA" stroke="#715C83" stroke-width="6"/><path d="m-105-42 17-56H88l17 56Z" fill="#6E6A9D" stroke="#554D77" stroke-width="7"/><path d="M-94-37h188v34q-16 20-31 0-16 20-31 0-16 20-31 0-16 20-31 0-16 20-31 0-16 20-31 0Z" fill="#F9E8CD"/><path d="M-63-37h31v34q-16 20-31 0ZM0-37h31v34Q15 17 0-3Zm63 0h31v34Q78 17 63-3Z" fill="#F08B90"/><rect x="-69" y="18" width="62" height="51" rx="5" fill="#C7EEF0" stroke="#66577C" stroke-width="5"/><rect x="28" y="15" width="43" height="70" rx="7" fill="#8D6B87"/><path d="M-54 23q16 14 32 0v39h-32Z" fill="#FF8B78"/><path d="m-54 23-12 15 12 7m32-22 12 15-12 7" fill="#FF8B78"/></g>
  <!-- bank: center 650,580 -->
  <g transform="translate(650 580)" filter="url(#shadow)"><path d="M98-39 121-25v90L98 81Z" fill="#B4C4A9" stroke="#6C7469" stroke-width="6"/><path d="m98-42 17 5 7 14-24-6Z" fill="#718E79"/></g>
  <g transform="translate(650 580)" filter="url(#shadow)"><ellipse cy="90" rx="120" ry="25" fill="#506651" opacity=".18"/><rect x="-101" y="-37" width="202" height="116" rx="7" fill="#E6F0D0" stroke="#6C7469" stroke-width="6"/><path d="m-115-40 115-67 115 67Z" fill="#93B89E" stroke="#5D766C" stroke-width="7"/><rect x="-80" y="-33" width="160" height="17" fill="#FFF5DD"/><g fill="#FFF4D2" stroke="#788374" stroke-width="4"><rect x="-80" y="-15" width="22" height="73"/><rect x="-35" y="-15" width="22" height="73"/><rect x="13" y="-15" width="22" height="73"/><rect x="58" y="-15" width="22" height="73"/></g><path d="M-97 63h194M-111 78h222" stroke="#FFF5DD" stroke-width="12"/><circle cy="-58" r="22" fill="#FFF3C2"/><path d="M0-70v24m-10-18q19-8 20 2-2 8-20 8 1 11 20 4" fill="none" stroke="#6D8F78" stroke-width="4"/></g>
  <!-- cinema: center 990,580 -->
  <g transform="translate(990 580)" filter="url(#shadow)"><path d="M93-49 115-35v107L93 87Z" fill="#C67B84" stroke="#8E5265" stroke-width="6"/><path d="m93-52 15 5 8 14-23-5Z" fill="#A63E55"/></g>
  <g transform="translate(990 580)" filter="url(#shadow)"><ellipse cy="93" rx="115" ry="27" fill="#506651" opacity=".18"/><rect x="-96" y="-48" width="192" height="133" rx="13" fill="#F39A98" stroke="#8E5265" stroke-width="6"/><path d="m-107-47 19-55H88l19 55Z" fill="#CF5268" stroke="#84465C" stroke-width="7"/><rect x="-74" y="7" width="148" height="36" rx="9" fill="#FFF3D9" stroke="#745870" stroke-width="5"/><g fill="#FFD35E"><circle cx="-50" cy="25" r="5"/><circle cx="-30" cy="25" r="5"/><circle cx="-10" cy="25" r="5"/><circle cx="10" cy="25" r="5"/><circle cx="30" cy="25" r="5"/><circle cx="50" cy="25" r="5"/></g><rect x="-52" y="52" width="104" height="33" rx="4" fill="#67546F"/><path d="M0 54v28" stroke="#E6D9E7" stroke-width="4"/><g transform="translate(48 -70)"><path d="M-18-18h36l-5 44h-26Z" fill="#FFF4DB" stroke="#7B586D" stroke-width="4"/><path d="m-13-13 7 7 7-7 7 7 7-7" fill="none" stroke="#ED6D70" stroke-width="5"/><circle cx="-8" cy="5" r="5" fill="#FFD05B"/><circle cx="7" cy="11" r="5" fill="#FFD05B"/></g></g>
  <g fill="none" stroke="#F8EBDD" stroke-width="7" stroke-linecap="round"><path d="M129 378q34 12 68 0m70 0q34 12 68 0M1018 454q35 12 70 0"/></g>
  ${flower(47,570)}${flower(95,590,"#AF7EDD")}${flower(1123,596,"#FFCC62")}${flower(750,710)}${flower(348,318,"#B477D5")}
  `, "Orașul Până Vineri");
}

const interiorBase = (wall: string, floor: string, body: string, label: string) => svgShell("0 0 1200 680", `
  <defs><linearGradient id="iw" x2="0" y2="1"><stop stop-color="${wall}"/><stop offset="1" stop-color="#FFF8EA"/></linearGradient><pattern id="floor" width="70" height="36" patternUnits="userSpaceOnUse"><rect width="70" height="36" fill="${floor}"/><path d="M0 35h70M35 0v35" stroke="#7E6680" stroke-opacity=".12" stroke-width="2"/></pattern><filter id="is" x="-20%" y="-30%" width="150%" height="180%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#51455F" flood-opacity=".2"/></filter></defs><rect width="1200" height="470" fill="url(#iw)"/><rect y="470" width="1200" height="210" fill="url(#floor)"/><path d="M0 470h1200" stroke="#715D76" stroke-opacity=".24" stroke-width="8"/>${body}`, label);

export function interiorSvg(place: string): string {
  switch (place) {
    case "school": return interiorBase("#E4DEF5", "#D9B99A", `<rect x="100" y="75" width="520" height="270" rx="14" fill="#52776B" stroke="#FFF4D8" stroke-width="15" filter="url(#is)"/><g stroke="#E9F1CD" stroke-width="8" stroke-linecap="round"><path d="M155 155h185m-185 54h330m-330 54h240"/></g><circle cx="985" cy="170" r="82" fill="#FFF9E5" stroke="#83718B" stroke-width="9"/><path d="M985 170v-48m0 48 42 25" stroke="#695A76" stroke-width="9" stroke-linecap="round"/><g filter="url(#is)"><path d="M108 560h320l-32-95H140Z" fill="#F6CC8F" stroke="#7E5A62" stroke-width="7"/><path d="M164 560v80m190-80v80" stroke="#78566A" stroke-width="12"/><path d="M660 560h320l-32-95H692Z" fill="#B8D8C2" stroke="#6B6173" stroke-width="7"/><path d="M716 560v80m190-80v80" stroke="#64566D" stroke-width="12"/></g><g transform="translate(1050 398)">${tree(0,0,1.25)}</g>`, "Sală de clasă");
    case "market": return interiorBase("#FFE4CA", "#DAB58C", `<g filter="url(#is)"><rect x="65" y="90" width="360" height="390" rx="16" fill="#8DBA94" stroke="#6F586D" stroke-width="8"/><g fill="#FFF2C8"><rect x="90" y="125" width="310" height="68" rx="9"/><rect x="90" y="220" width="310" height="68" rx="9"/><rect x="90" y="315" width="310" height="68" rx="9"/></g><g fill="#F17170"><circle cx="135" cy="160" r="22"/><circle cx="207" cy="160" r="22"/></g><g fill="#FFD15F"><rect x="275" y="136" width="38" height="44" rx="8"/><rect x="330" y="136" width="38" height="44" rx="8"/></g><g fill="#A37AD5"><rect x="125" y="235" width="52" height="38" rx="9"/><rect x="205" y="235" width="52" height="38" rx="9"/></g><path d="M605 526h445l-42-123H640Z" fill="#EBA277" stroke="#815A65" stroke-width="9"/><rect x="850" y="325" width="154" height="108" rx="14" fill="#FFF7DE" stroke="#765B70" stroke-width="8"/><path d="M883 365h88m-88 29h57" stroke="#8FC9B7" stroke-width="12" stroke-linecap="round"/></g><path d="M520 128h460" stroke="#FFF7E9" stroke-width="18"/><g transform="translate(1070 400)">${flower(0,0)}${flower(32,4,"#A97BDD")}</g>`, "Supermarket luminos");
    case "clothes": return interiorBase("#E9DBF2", "#D9B5A2", `<g filter="url(#is)"><rect x="70" y="85" width="430" height="355" rx="18" fill="#FFF6E7" stroke="#745D7A" stroke-width="8"/><path d="M115 150h340" stroke="#725D76" stroke-width="10"/><g stroke="#8D7189" stroke-width="5" fill="none"><path d="m165 150-20 28h40Zm95 0-20 28h40Zm95 0-20 28h40Z"/></g><path d="M125 178h80v180h-80Z" fill="#F47E79"/><path d="M220 178h80v180h-80Z" fill="#8FC4B4"/><path d="M315 178h80v180h-80Z" fill="#B28BD6"/><ellipse cx="805" cy="350" rx="120" ry="42" fill="#DFA7A6"/><rect x="745" y="250" width="120" height="115" rx="52" fill="#FFF2E0" stroke="#785E78" stroke-width="7"/><circle cx="805" cy="167" r="48" fill="#F5B48E"/><path d="M760 165q5-63 48-58 47 4 43 61-23-20-46-20-20 0-45 17Z" fill="#5B3939"/><path d="M735 575h140l-20-170H755Z" fill="#B18CD8" stroke="#715B78" stroke-width="8"/></g><rect x="1010" y="82" width="125" height="305" rx="62" fill="#C8E1DB" stroke="#FFF7EA" stroke-width="12"/>`, "Boutique de haine");
    case "bank": return interiorBase("#DDE9D1", "#CCAD8D", `<g filter="url(#is)"><path d="M100 145h1000" stroke="#FFF5D8" stroke-width="24"/><path d="M190 145V430m205-285V430m410-285V430m205-285V430" stroke="#EFF3D8" stroke-width="54"/><rect x="90" y="380" width="1020" height="92" rx="20" fill="#77A18B" stroke="#5D6E68" stroke-width="9"/><rect x="160" y="303" width="166" height="96" rx="13" fill="#FFF9E8" stroke="#6B6570" stroke-width="8"/><path d="M199 340h89m-89 25h60" stroke="#F2BA61" stroke-width="11" stroke-linecap="round"/><circle cx="603" cy="246" r="94" fill="#FFF5CC" stroke="#72927E" stroke-width="12"/><path d="M603 186v120m-39-82q75-32 78 11-6 34-77 33 4 44 78 17" fill="none" stroke="#71937E" stroke-width="15"/></g><g transform="translate(90 560)"><path d="M0 0h310l-35-76H35Z" fill="#B59683"/><path d="M45 0v80m220-80v80" stroke="#755D67" stroke-width="12"/></g>`, "Interior bancă");
    case "cinema": return interiorBase("#2F294A", "#4E3657", `<path d="M0 0h1200v470H0Z" fill="#2F294A"/><g fill="#FFD069" opacity=".75">${Array.from({length: 14}, (_,i)=>`<circle cx="${50+i*85}" cy="55" r="6"/>`).join("")}</g><rect x="170" y="80" width="860" height="300" rx="18" fill="#FFF1D8" stroke="#DB7890" stroke-width="16" filter="url(#is)"/><path d="M235 315 430 145l120 104 112-82 300 148Z" fill="#B6D8CD"/><circle cx="820" cy="160" r="58" fill="#FFD06B"/><g fill="#8F668A" stroke="#D89BAA" stroke-width="7">${Array.from({length: 5},(_,i)=>`<path d="M${120+i*205} 660v-88q0-32 32-32h105q32 0 32 32v88Z"/>`).join("")}</g><path d="M90 470h1020" stroke="#F2B75E" stroke-width="10"/>`, "Sală de cinema");
    case "home":
    default: return interiorBase("#F5E2D2", "#D2AC8C", `<g filter="url(#is)"><rect x="90" y="80" width="390" height="260" rx="16" fill="#C8E7E2" stroke="#FFF8E9" stroke-width="14"/><path d="M285 87v246M97 210h376" stroke="#FFF8E9" stroke-width="12"/><path d="M102 320q85-120 168 0 90-155 194 0" fill="#8EC291"/><path d="M120 520q10-95 112-95h250q105 0 116 95v95H120Z" fill="#B39ADC" stroke="#725E7A" stroke-width="9"/><path d="M158 451h394v100H158Z" fill="#FFF1DA"/><ellipse cx="260" cy="462" rx="72" ry="34" fill="#FFF9EA"/><ellipse cx="453" cy="462" rx="72" ry="34" fill="#FFF9EA"/><rect x="760" y="390" width="305" height="185" rx="16" fill="#F5BC87" stroke="#7C5E69" stroke-width="9"/><rect x="807" y="334" width="210" height="80" rx="15" fill="#FFF7E3" stroke="#776170" stroke-width="8"/><path d="M840 368h144" stroke="#86B8A5" stroke-width="15" stroke-linecap="round"/><path d="M815 575v70m198-70v70" stroke="#725B69" stroke-width="14"/></g><g transform="translate(1080 430)">${tree(0,0,1.2)}</g><path d="M620 120h360" stroke="#A77B87" stroke-width="10"/><g fill="#FFF5D7">${Array.from({length:6},(_,i)=>`<path d="M${650+i*58} 120q25 30 50 0v92h-50Z"/>`).join("")}</g>`, "Cameră confortabilă");
  }
}

export function iconSvg(name: string): string {
  const paths: Record<string, string> = {
    wallet: `<rect x="15" y="24" width="70" height="51" rx="12" fill="#8EC6AD"/><path d="M20 30V20h52v14" fill="#FFE9BD" stroke="#66577C" stroke-width="6"/><rect x="56" y="40" width="36" height="24" rx="8" fill="#FF7A70"/><circle cx="68" cy="52" r="4" fill="#FFF4D6"/>`,
    book: `<path d="M13 22q20-10 37 3v59Q33 72 13 81Zm74 0Q67 12 50 25v59q17-12 37-3Z" fill="#B49BDD" stroke="#66577C" stroke-width="6"/><path d="M24 37h16m-16 13h16m20-13h16m-16 13h16" stroke="#FFF4DA" stroke-width="5" stroke-linecap="round"/>`,
    bag: `<path d="M18 35h64l-6 52H24Z" fill="#FF8577" stroke="#66577C" stroke-width="6"/><path d="M35 36q0-22 15-22t15 22" fill="none" stroke="#66577C" stroke-width="6"/>`,
    map: `<path d="m10 22 26-10 28 10 26-10v66L64 88 36 78 10 88Z" fill="#9BCDAF" stroke="#66577C" stroke-width="6"/><path d="M36 13v65m28-55v65" stroke="#FFF3D8" stroke-width="5"/><path d="M49 40q0-12 12-12t12 12q0 12-12 26-12-14-12-26Z" fill="#FF736D"/>`,
    home: `<path d="m9 46 41-35 41 35-9 10-7-6v38H25V50l-7 6Z" fill="#FFD09C" stroke="#66577C" stroke-width="6"/><rect x="42" y="57" width="18" height="31" rx="4" fill="#A37E9F"/>`,
    settings: `<path d="M43 10h14l4 12 11 6 12-3 7 12-9 9v12l9 9-7 12-12-3-11 6-4 12H43l-4-12-11-6-12 3-7-12 9-9V46l-9-9 7-12 12 3 11-6Z" fill="#B9A4DC"/><circle cx="50" cy="52" r="15" fill="#FFF3D8" stroke="#66577C" stroke-width="6"/>`,
    star: `<path d="m50 8 12 27 30 3-23 20 7 30-26-16-26 16 7-30L8 38l30-3Z" fill="#FFD05D" stroke="#66577C" stroke-width="6"/>`,
    calendar: `<rect x="12" y="19" width="76" height="70" rx="12" fill="#FFF3D8" stroke="#66577C" stroke-width="6"/><path d="M14 41h72" stroke="#FF776F" stroke-width="15"/><path d="M31 10v20m38-20v20" stroke="#66577C" stroke-width="7" stroke-linecap="round"/><path d="m36 65 9 9 21-24" fill="none" stroke="#70AC83" stroke-width="7" stroke-linecap="round"/>`,
    music: `<path d="M39 20v52q0 13-16 13-14 0-14-10 0-12 17-12 4 0 7 1V28l54-12v45q0 14-16 14-14 0-14-11 0-11 17-11 4 0 7 1V8Z" fill="#A687D5" stroke="#66577C" stroke-width="6"/>`
  };
  return svgShell("0 0 100 100", paths[name] || paths.star, `${esc(name)} icon`);
}
