// House & Hammer — sheet geometry and tuning, in logical pixels (1280x720 stage).
export const W = 1280, H = 720;
export const SHEET = { x: 56, y: 104, w: 1168, h: 512 };
export const CY = SHEET.y + SHEET.h / 2;            // centre line
export const HOUSE = { x: 1028, y: CY, r12: 152, r8: 102, r4: 52, button: 17 };
export const HACK = { x: 168, y: CY };
export const NEAR_HOG = 316, FAR_HOG = 724;         // hog lines
export const BACK_LINE = HOUSE.x + HOUSE.r12;       // stones fully past it are out
export const TEE_LINE = HOUSE.x;
export const STONE_R = 17;
export const FRICTION = 54;                          // px/s^2, unswept ice
export const SWEPT_FRICTION = 41;                    // sweeping polishes the path (~+90px carried)
export const CURL_ACCEL = 15;                        // lateral px/s^2 at full handle
export const TEAMS = [
  { id: 0, name: 'YOU', color: '#e33b3b', dark: '#8f1d1d', light: '#ff8a7a' },
  { id: 1, name: 'RIVALS', color: '#f5b921', dark: '#9a6d05', light: '#ffe08a' },
];
export const STONES_PER_END = 6;
export const powerToSpeed = (p) => 130 + (p / 100) * 350;   // power 0..100 -> px/s
export const speedToPower = (v) => ((v - 130) / 350) * 100;
// Speed whose stone, unswept and straight, stops after travelling `dist` px.
export const speedForDistance = (dist) => Math.sqrt(2 * FRICTION * Math.max(0, dist));
