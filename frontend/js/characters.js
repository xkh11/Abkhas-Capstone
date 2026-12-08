/* ABKHAS — original falcon characters (vector, screen-print style). Shaheen = peregrine (شاهين), Hurr = saker (حُرّ).
   Inspired by the approved reference photographs (frontal pose, species markings); drawn from scratch, no photo is used.
   falconSVG(kind, {crop:'portrait'|'avatar'|'icon', state:'idle'|'thinking'|'welcome', id}) -> SVG markup string. */
const FALCON = {
  shaheen: {
    hood: '#3B4753', hoodHi: '#56636F', face: '#F6F1E6', malar: '#2C353E', ring: '#F2C230', eye: '#14191E',
    cere: '#F2C230', beak: '#8EA0B2', beakTip: '#3E4C5A', wing: '#5D6B78', wingEdge: '#8C9AA6', chest: '#F3EBDD',
    mark: '#56606B', ghost: '#A8C6C8', bg: '#A8C6C8',
  },
  hurr: {
    hood: '#C9AE8A', hoodHi: '#E6D6BC', face: '#F1E7D4', malar: '#8C6A4B', ring: '#9AA6AE', eye: '#1E1712',
    cere: '#A9B3BA', beak: '#8F9AA3', beakTip: '#3A3F45', wing: '#805033', wingEdge: '#D8C3A2', chest: '#F2E6CF',
    mark: '#6E4A30', ghost: '#E4B34F', bg: '#E8D3AE',
  },
};

function falconVectorSVG(kind, opts = {}) {
  const c = FALCON[kind];
  const crop = opts.crop || 'portrait';
  const state = opts.state || 'idle';
  const u = opts.id || `${kind}${Math.random().toString(36).slice(2, 7)}`;
  const vb = { portrait: '20 30 360 470', avatar: '78 52 244 244', icon: '96 92 208 208' }[crop];
  const head = 'M200,62 C250,60 292,84 306,130 C316,166 306,214 284,250 C262,284 232,300 200,304 C168,300 138,284 116,250 C94,214 84,166 94,130 C108,84 150,60 200,62 Z';
  const isS = kind === 'shaheen';
  // markings
  const crownStreaks = isS ? '' : Array.from({ length: 22 }, (_, i) => {
    const x = 128 + (i % 11) * 14 + (i > 10 ? 7 : 0), y = 86 + Math.floor(i / 11) * 22 + (i % 3) * 4;
    return `<path d="M${x},${y} q2,6 0,12" stroke="${c.mark}" stroke-width="3.2" stroke-linecap="round" fill="none" opacity=".75"/>`;
  }).join('');
  const chestMarks = Array.from({ length: 16 }, (_, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    const x = 160 + col * 27 + (row % 2) * 13, y = 352 + row * 30;
    return isS ? `<path d="M${x - 9},${y} q9,7 18,0" stroke="${c.mark}" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".7"/>`
      : `<path d="M${x},${y - 9} c5,6 5,13 0,16 c-5,-3 -5,-10 0,-16z" fill="${c.mark}" opacity=".8"/>`;
  }).join('');
  const scales = Array.from({ length: 26 }, (_, i) => {
    const side = i < 13 ? -1 : 1, k = i % 13, row = Math.floor(k / 4), col = k % 4;
    const x = 200 + side * (68 + col * 24 + row * 6), y = 352 + row * 34 + col * 10;
    return `<path d="M${x - 14},${y} a14,11 0 0,0 28,0" stroke="${c.wingEdge}" stroke-width="3" fill="none" opacity=".85"/>`;
  }).join('');
  const eye = (x) => `<g class="f-eye">
      <circle cx="${x}" cy="164" r="${isS ? 19 : 17}" fill="${c.ring}"/>
      <circle cx="${x}" cy="164" r="${isS ? 13.5 : 13.5}" fill="${c.eye}"/>
      <circle class="f-glint" cx="${x - 4}" cy="159" r="3.6" fill="#FFFFFF" opacity=".9"/>
      <path d="M${x - 24},150 C${x - 10},138 ${x + 12},138 ${x + 26},152 C${x + 12},148 ${x - 10},148 ${x - 24},156 Z" fill="${isS ? c.hood : c.mark}"/></g>`;
  const brow = (s) => `<path d="M${200 + s * 18},144 C${200 + s * 38},128 ${200 + s * 64},128 ${200 + s * 82},146" stroke="${isS ? c.malar : c.mark}" stroke-width="7" fill="none" stroke-linecap="round" opacity="${isS ? .55 : .5}"/>`;
  const malar = (s) => isS
    ? `<path d="M${200 + s * 36},178 C${200 + s * 58},196 ${200 + s * 62},236 ${200 + s * 52},278 C${200 + s * 74},258 ${200 + s * 92},228 ${200 + s * 104},196 C${200 + s * 84},196 ${200 + s * 60},186 ${200 + s * 36},178 Z" fill="${c.malar}"/>`
    : `<path d="M${200 + s * 40},186 C${200 + s * 52},208 ${200 + s * 56},232 ${200 + s * 54},258" stroke="${c.malar}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>`;
  const face = isS
    ? `<path d="M118,214 C150,200 250,200 282,214 C272,268 240,298 200,304 C160,298 128,268 118,214 Z" fill="${c.face}"/>`
    : `<path d="M104,178 C118,128 282,128 296,178 C298,246 254,298 200,304 C146,298 102,246 104,178 Z" fill="${c.face}"/>`;
  const thinking = state === 'thinking' ? `<g class="f-orbit" style="transform-origin:200px 176px">${Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2; return `<circle cx="${200 + Math.cos(a) * 128}" cy="${176 + Math.sin(a) * 128}" r="${3 + (i % 3)}" fill="${isS ? '#00652D' : '#E4B34F'}" opacity="${0.25 + (i / 12) * 0.75}"/>`;
  }).join('')}</g>` : '';
  return `<svg class="falcon falcon-${kind} falcon-${state}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${kind === 'shaheen' ? 'شاهين' : 'حُرّ'}">
  <defs>
    <pattern id="ht-${u}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3.5" cy="3.5" r="1.5" fill="#19251F"/></pattern>
    <radialGradient id="sh-${u}" cx="50%" cy="38%" r="62%"><stop offset="55%" stop-color="#fff"/><stop offset="100%" stop-color="#000"/></radialGradient>
    <mask id="m-${u}"><rect x="0" y="0" width="400" height="520" fill="url(#sh-${u})"/></mask>
    <clipPath id="b-${u}"><path d="M58,520 C66,410 112,330 156,298 L244,298 C288,330 334,410 342,520 Z"/></clipPath>
    <clipPath id="c-${u}"><path d="${head}"/><path d="M58,520 C66,410 112,330 156,298 L244,298 C288,330 334,410 342,520 Z"/></clipPath>
  </defs>
  ${crop !== 'portrait' ? `<circle cx="200" cy="${crop === 'avatar' ? 174 : 196}" r="${crop === 'avatar' ? 122 : 104}" fill="${c.bg}"/>` : ''}
  ${thinking}
  <g class="f-ghost" transform="translate(7,6)" opacity=".55"><path d="${head}" fill="${c.ghost}"/><path d="M58,520 C66,410 112,330 156,298 L244,298 C288,330 334,410 342,520 Z" fill="${c.ghost}"/></g>
  <path d="M58,520 C66,410 112,330 156,298 L244,298 C288,330 334,410 342,520 Z" fill="${c.wing}"/>
  <g clip-path="url(#b-${u})">${scales}</g>
  <path d="M150,292 C138,372 162,452 200,488 C238,452 262,372 250,292 Z" fill="${c.chest}"/>
  ${chestMarks}
  <path d="${head}" fill="${c.hood}"/>
  <path d="M200,64 C252,66 286,96 296,140 C270,104 236,90 200,90 C164,90 130,104 104,140 C114,96 148,66 200,64 Z" fill="${c.hoodHi}" opacity=".55"/>
  ${face}${crownStreaks}${malar(-1)}${malar(1)}${brow(-1)}${brow(1)}${eye(158)}${eye(242)}
  <path d="M178,188 C186,176 214,176 222,188 C218,198 182,198 178,188 Z" fill="${c.cere}"/>
  <circle cx="191" cy="188" r="2.4" fill="${c.beakTip}"/><circle cx="209" cy="188" r="2.4" fill="${c.beakTip}"/>
  <path d="M178,194 C176,214 184,232 196,248 C199,252 201,252 204,248 C216,232 224,214 222,194 C208,201 192,201 178,194 Z" fill="${c.beak}"/>
  <path d="M189,226 C192,238 196,246 200,252 C204,246 208,238 211,226 C205,230 195,230 189,226 Z" fill="${c.beakTip}"/>
  <path d="M186,214 C194,220 206,220 214,214" stroke="${c.beakTip}" stroke-width="2" fill="none" opacity=".5"/>
  <g clip-path="url(#c-${u})" mask="url(#m-${u})" opacity=".42"><rect x="0" y="0" width="400" height="520" fill="url(#ht-${u})"/></g>
</svg>`;
}
/* Character artwork (Dec 2026): the original Shaheen / Hurr photographs, hand-processed into a painted,
   vintage-print style (brush strokes + subtle halftone) — see design/characters/README.md.
   Same signature as before so every page keeps working: portrait -> painted artwork, avatar/icon -> round painted avatar. */
function falconSVG(kind, opts = {}) {
  const crop = opts.crop || 'portrait';
  const state = opts.state || 'idle';
  const name = kind === 'shaheen' ? 'شاهين' : 'حُرّ';
  const cls = `falcon falcon-${kind} falcon-${state}`;
  if (crop === 'portrait') return `<img class="${cls} falcon-art" src="assets/characters/${kind}-art.jpg" width="840" height="1068" alt="${name}" decoding="async">`;
  return `<span class="${cls} falcon-av falcon-${crop}" role="img" aria-label="${name}"><img src="assets/characters/${kind}-avatar.png" width="256" height="256" alt="" decoding="async"></span>`;
}

if (typeof module !== 'undefined') module.exports = { falconSVG, falconVectorSVG, FALCON };
