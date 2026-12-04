import {
  O, SKIN, SKIN2, SKIN3, BLACKHAIR, GRAYHAIR, BLUE, SKY, NAVY, RED, GREEN, LIME, YEL, ORANGE, PURPLE, PINK, TEAL, GRAY, DARK, LIGHT,
  WHITE, BROWN, WOOD, CREAM, WATER, svg, shrink, circle, ellipse, dot, rect, path, fillPath, line, dashed, limb, text, g, flip, arrow, curvedArrow,
  heart, star, ball, sun, clockFace, calendar, bubble, badge, qmark, person, face, book, groundLine, openHand, tinyPerson, at,
} from './draw';

const sheet = (inner: string) => rect(18, 6, 64, 88, 4, WHITE) + inner;
const rows = (ys: number[], x1 = 28, x2 = 72, color = GRAY) => line(ys.map((y) => `M ${x1} ${y} L ${x2} ${y}`).join(' '), color, 3);
const tile = (fill: string, inner: string) => rect(10, 10, 80, 80, 16, fill, 4) + inner;
const bar = (d: string) => line(d, WHITE, 11);
const coin = (label: string, r: number, fill: string, rim: string) =>
  circle(50, 50, r, fill, 4) + `<circle cx="50" cy="50" r="${r - 7}" fill="none" stroke="${rim}" stroke-width="2.5"/>` + text(50, 50 + r * 0.26, label, r * 0.74, O, 900);
const kid = (x: number, shirt: string, extra: Parameters<typeof tinyPerson>[5] = {}, hair: Parameters<typeof tinyPerson>[4] = 'short') =>
  tinyPerson(x, 58, 0.72, shirt, hair, extra);
const note = (x: number, y: number, c: string) => line(`M ${x} ${y} L ${x} ${y - 26} L ${x + 18} ${y - 31} L ${x + 18} ${y - 5}`, O, 4) + ellipse(x - 5, y, 6.5, 5, c, 2.5) + ellipse(x + 13, y - 5, 6.5, 5, c, 2.5);
const board = (inner: string) => rect(8, 10, 84, 58, 4, GREEN, 4) + inner + rect(22, 68, 56, 6, 2, WOOD, 2.5);
const doorway = (fill: string) => rect(26, 8, 48, 84, 3, fill) + dot(65, 52, 3.6);
const trophyCup = (cx = 50, cy = 0) =>
  g(
    `translate(${cx - 50} ${cy})`,
    path('M 30 16 Q 12 14 14 28 Q 16 42 34 42 M 70 16 Q 88 14 86 28 Q 84 42 66 42', 'none', 5) +
      path('M 28 10 L 72 10 L 69 38 Q 65 56 50 56 Q 35 56 31 38 Z', YEL) + rect(45, 56, 10, 14, 1, YEL) + rect(30, 70, 40, 18, 4, BROWN) + rect(40, 75, 20, 8, 2, CREAM, 2),
  );

const numberLine = () => {
  let s = line('M 6 54 L 94 54', O, 4) + line('M 12 48 L 6 54 L 12 60 M 88 48 L 94 54 L 88 60', O, 4);
  [0, 1, 2, 3, 4].forEach((n, i) => {
    const x = 18 + i * 16;
    s += line(`M ${x} 47 L ${x} 61`, O, 3) + text(x, 80, String(n), 15, NAVY);
  });
  return s + curvedArrow('M 34 44 Q 42 24 49 37', 50, 43, 1.3, RED, 4);
};

export const CLASSROOM: Record<string, () => string> = {
  scissors: () => svg(limb('M 58 60 L 32 10', GRAY, 7) + limb('M 42 60 L 68 10', GRAY, 7) + circle(32, 76, 15, RED) + circle(32, 76, 7, WHITE, 2.5) + circle(68, 76, 15, RED) + circle(68, 76, 7, WHITE, 2.5) + dot(50, 46, 3.5)),
  pen: () => svg(g('rotate(40 50 50)', rect(42, 8, 16, 62, 5, BLUE) + rect(42, 8, 16, 20, 5, NAVY) + line('M 60 14 L 60 34', O, 4) + path('M 42 70 L 58 70 L 50 90 Z', LIGHT) + dot(50, 89, 2.5))),
  highlighter: () => svg(line('M 14 84 L 70 84', '#fde047', 14) + g('rotate(35 56 46)', rect(44, 6, 24, 50, 5, YEL) + rect(47, 56, 18, 10, 2, DARK) + path('M 50 66 L 62 66 L 62 74 L 50 80 Z', '#fef08a'))),
  stapler: () => svg(path('M 10 64 L 88 64 Q 92 64 92 70 L 92 76 L 10 76 Z', DARK) + path('M 14 54 Q 14 34 34 34 L 82 46 Q 92 49 90 58 L 14 58 Z', RED) + line('M 30 44 L 70 52', '#fda4af', 4)),
  tape: () => svg(path('M 8 84 L 12 58 Q 16 38 40 38 L 62 38 L 92 72 L 92 84 Z', TEAL) + circle(42, 50, 26, '#fde68a') + circle(42, 50, 13, WHITE) + path('M 62 34 L 88 62 L 94 60 L 92 70', '#fde68a', 2.5)),
  folder: () => svg(path('M 8 22 Q 8 16 14 16 L 38 16 L 46 26 L 86 26 Q 92 26 92 32 L 92 82 Q 92 86 86 86 L 14 86 Q 8 86 8 82 Z', '#f59e0b') + rect(20, 22, 58, 40, 2, WHITE, 2.5) + path('M 8 42 L 92 42 L 88 86 L 12 86 Z', YEL)),
  binder: () => svg(rect(20, 8, 64, 84, 5, BLUE) + rect(20, 8, 16, 84, 5, NAVY) + [24, 50, 76].map((y) => line(`M 14 ${y} L 28 ${y}`, GRAY, 5)).join('') + rect(46, 24, 28, 18, 3, WHITE, 2.5)),
  clipboard: () => svg(rect(18, 14, 64, 80, 6, WOOD) + rect(25, 24, 50, 63, 2, WHITE, 2.5) + rect(36, 8, 28, 16, 5, GRAY) + [40, 55, 70].map((y) => line(`M 32 ${y} L 36 ${y + 4} L 42 ${y - 5}`, GREEN, 3.5) + line(`M 48 ${y} L 68 ${y}`, GRAY, 3)).join('')),
  calculator: () => svg(rect(22, 6, 56, 88, 8, DARK) + rect(30, 14, 40, 18, 3, '#bbf7d0', 2.5) + text(63, 29, '8', 15, O) + [0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => rect(30 + c * 14.5, 40 + r * 12.5, 11, 9, 2, c === 2 ? ORANGE : WHITE, 2)).join('')).join('')),
  whiteboard: () => svg(rect(6, 12, 88, 60, 4, WHITE, 4) + line('M 18 30 Q 28 20 36 32 T 54 30', BLUE, 4) + line('M 18 48 L 50 48 M 18 59 L 40 59', RED, 4) + circle(72, 42, 12, 'none', 0) + `<circle cx="72" cy="42" r="12" fill="none" stroke="${GREEN}" stroke-width="4"/>` + rect(24, 72, 52, 6, 2, GRAY, 2.5) + rect(34, 67, 16, 5, 2, RED, 2)),
  chalkboard: () => svg(board(text(50, 48, 'abc', 30, WHITE, 700)) + line('M 22 74 L 14 94 M 78 74 L 86 94', BROWN, 5)),
  laptop: () => svg(rect(18, 18, 64, 46, 5, DARK) + rect(24, 24, 52, 34, 2, SKY, 2.5) + path('M 6 76 L 18 64 L 82 64 L 94 76 Q 94 82 88 82 L 12 82 Q 6 82 6 76 Z', LIGHT) + line('M 40 74 L 60 74', GRAY, 4)),
  headphones: () => svg(line('M 18 60 L 18 50 Q 18 14 50 14 Q 82 14 82 50 L 82 60', O, 12) + line('M 18 60 L 18 50 Q 18 14 50 14 Q 82 14 82 50 L 82 60', BLUE, 6) + rect(10, 52, 20, 36, 8, NAVY) + rect(70, 52, 20, 36, 8, NAVY)),
  printer: () => svg(rect(28, 8, 44, 34, 2, WHITE) + rect(8, 36, 84, 36, 6, LIGHT) + circle(80, 47, 3.5, LIME, 2) + rect(24, 58, 52, 34, 2, WHITE) + rows([68, 76, 84], 32, 66)),
  projector: () => svg(path('M 64 40 L 98 18 L 98 82 L 64 62 Z', '#fef9c3', 0) + rect(8, 34, 58, 36, 8, DARK) + circle(54, 52, 12, SKY) + circle(54, 52, 5, WHITE, 2) + line('M 16 46 L 30 46 M 16 54 L 30 54', GRAY, 3) + line('M 18 70 L 18 78 M 52 70 L 52 78', O, 5)),
  locker: () => svg(rect(22, 4, 56, 92, 3, BLUE) + line('M 34 16 L 66 16 M 34 24 L 66 24 M 34 32 L 66 32', NAVY, 4) + circle(66, 56, 7, GRAY) + dot(66, 56, 2) + rect(36, 72, 28, 12, 2, WHITE, 2.5)),
  cubby: () => svg(rect(6, 10, 88, 80, 4, WOOD) + [0, 1].map((r) => [0, 1].map((c) => rect(13 + c * 40, 17 + r * 37, 34, 30, 2, '#78350f', 2.5)).join('')).join('') + path('M 19 47 L 19 34 Q 19 26 30 26 Q 41 26 41 34 L 41 47 Z', RED, 2.5) + rect(57, 30, 26, 17, 2, BLUE, 2.5) + ball(30, 74, 9, LIME) + path('M 58 84 L 58 72 L 68 72 L 70 78 L 82 80 L 82 84 Z', ORANGE, 2.5)),
  cafeteria: () => svg(rect(4, 34, 92, 52, 12, '#94a3b8') + rect(12, 42, 34, 36, 6, WHITE, 2.5) + rect(54, 42, 34, 16, 5, WHITE, 2.5) + rect(54, 63, 34, 15, 5, WHITE, 2.5) + path('M 18 70 L 30 48 L 41 70 Z', YEL, 2.5) + circle(29, 64, 3, RED, 1.5) + circle(64, 50, 5, RED, 2) + circle(76, 50, 5, LIME, 2) + rect(60, 66, 22, 9, 2, SKY, 2) + line('M 30 26 Q 25 20 30 14 Q 35 8 30 2', GRAY, 3)),
  hallway: () => svg(path('M 2 4 L 34 30 L 34 64 L 2 96 Z', BLUE) + path('M 98 4 L 66 30 L 66 64 L 98 96 Z', BLUE) + path('M 34 64 L 66 64 L 98 96 L 2 96 Z', '#e7e5e4') + rect(34, 30, 32, 34, 1, SKY) + line('M 13 13 L 13 85 M 24 22 L 24 74 M 87 13 L 87 85 M 76 22 L 76 74', NAVY, 3) + line('M 50 70 L 50 94', GRAY, 3)),
  office: () => svg(rect(8, 56, 84, 12, 3, WOOD) + rect(12, 68, 24, 26, 2, '#fbbf24') + line('M 84 68 L 84 94', BROWN, 6) + rect(50, 24, 34, 26, 3, DARK) + rect(55, 29, 24, 16, 1, SKY, 2) + line('M 67 50 L 67 56', O, 5) + rect(16, 46, 26, 10, 1, WHITE, 2.5) + line('M 18 80 L 30 80', O, 2.5)),
  principal: () => svg(person({ x: 50, shirt: NAVY, pants: DARK, hair: 'short', hairColor: GRAYHAIR, skin: SKIN2, pose: 'hips', extra: path('M -4 -15 L 4 -15 L 0 -10 Z', WHITE, 1.5) + path('M 0 -10 L 4 4 L 0 9 L -4 4 Z', RED, 1.5) }) + star(84, 22, 11)),
  counselor: () => svg(person({ x: 30, s: 0.86, y: 56, shirt: TEAL, hair: 'bun', glasses: true, skin: SKIN3, hairColor: BLACKHAIR }) + flip(person({ x: 24, s: 0.68, y: 64, shirt: ORANGE, face: 'neutral' })) + at(50, 2, 0.36, bubble()) + heart(68, 16, 6)),
  student: () => svg(path('M 30 42 Q 30 34 38 34 L 62 34 Q 70 34 70 42 L 70 68 L 30 68 Z', RED) + person({ x: 50, shirt: YEL, hair: 'curly', skin: SKIN2, hairColor: BLACKHAIR, extra: line('M -9 -14 L -8 6 M 9 -14 L 8 6', '#be123c', 4) })),
  classmate: () => svg(rect(6, 70, 88, 8, 2, WOOD) + person({ x: 30, y: 46, s: 0.8, shirt: BLUE }) + person({ x: 70, y: 46, s: 0.8, shirt: PINK, hair: 'pony', skin: SKIN3, hairColor: BLACKHAIR }) + rect(4, 60, 92, 34, 4, WOOD) + rect(20, 64, 22, 8, 1, WHITE, 2) + rect(58, 64, 22, 8, 1, WHITE, 2)),
  partner: () => svg(person({ x: 28, y: 54, s: 0.9, shirt: LIME, pose: 'give' }) + flip(person({ x: 28, y: 54, s: 0.9, shirt: PURPLE, pose: 'give', hair: 'long', skin: SKIN2 })) + `<ellipse cx="50" cy="52" rx="46" ry="44" fill="none" stroke="${ORANGE}" stroke-width="3" stroke-dasharray="7 6"/>`),
  group: () => svg(kid(50, RED, { y: 42 }, 'curly') + kid(22, BLUE, {}, 'short') + kid(78, YEL, { skin: SKIN3, hairColor: BLACKHAIR }, 'long')),
  test: () => svg(sheet(text(50, 28, 'TEST', 18, NAVY) + [42, 58, 74].map((y) => circle(32, y, 5, WHITE, 2.5) + line(`M 44 ${y} L 72 ${y}`, GRAY, 3)).join('') + dot(32, 58, 3.2, BLUE)) + g('rotate(38 78 62)', rect(73, 36, 10, 38, 2, YEL, 2.5) + path('M 73 74 L 83 74 L 78 86 Z', CREAM, 2))),
  quiz: () => svg(sheet(qmark(50, 44, 42) + rows([62, 73, 84]))),
  worksheet: () => svg(sheet(line('M 28 22 L 72 22', NAVY, 5) + [36, 54, 72].map((y, i) => text(34, y + 5, ['1', '2', '3'][i]!, 13, RED) + line(`M 44 ${y + 4} L 72 ${y + 4}`, GRAY, 3)).join(''))),
  'report card': () => svg(sheet([24, 44, 64].map((y, i) => line(`M 28 ${y} L 52 ${y}`, GRAY, 4) + text(66, y + 7, ['A', 'B', 'A'][i]!, 18, [GREEN, BLUE, GREEN][i]!, 900)).join('') + star(50, 82, 8))),
  'permission slip': () => svg(sheet(rows([22, 34, 46]) + line('M 28 78 L 72 78', O, 2.5) + line('M 32 74 Q 38 58 42 70 T 52 68 T 62 72', BLUE, 3.5)) + badge(82, 24, 13, GREEN, 'check')),
  schedule: () => svg(sheet([[20, YEL], [40, LIME], [60, SKY], [78, PINK]].map(([y, c]) => circle(32, y as number, 6, c as string, 2.5) + line(`M 45 ${y} L 72 ${y}`, GRAY, 4)).join(''))),
  'field trip': () => svg(rect(6, 34, 76, 38, 8, YEL) + [14, 31, 48].map((x) => rect(x, 41, 13, 13, 2, SKY, 2.5)).join('') + path('M 66 41 L 76 41 L 79 54 L 66 54 Z', SKY, 2.5) + line('M 8 61 L 80 61', O, 3) + circle(24, 74, 9, DARK) + circle(64, 74, 9, DARK) + path('M 86 8 Q 98 8 98 20 Q 98 28 87 40 Q 76 28 76 20 Q 76 8 86 8 Z', RED) + circle(87, 20, 4.5, WHITE, 2) + groundLine(86)),
  'fire drill': () => svg(rect(8, 10, 34, 50, 4, RED) + circle(25, 28, 11, WHITE) + text(25, 53, 'FIRE', 10.5, WHITE) + line('M 50 16 Q 58 28 50 40 M 60 10 Q 72 28 60 46', ORANGE, 4) + tinyPerson(62, 72, 0.5, BLUE, 'short', { walk: true }) + tinyPerson(34, 78, 0.5, LIME, 'long', { walk: true }) + arrow(72, 84, 96, 84, GREEN, 6, 12)),
  lockdown: () => svg(doorway(WOOD) + rect(34, 18, 32, 22, 2, SKY, 2.5) + rect(34, 54, 32, 26, 4, YEL) + path('M 40 54 L 40 46 Q 40 38 50 38 Q 60 38 60 46 L 60 54', 'none', 5) + circle(50, 65, 4, O, 0) + line('M 50 66 L 50 73', O, 4)),
  science: () => svg(path('M 40 8 L 60 8 L 60 36 L 86 80 Q 90 92 78 92 L 22 92 Q 10 92 14 80 L 40 36 Z', WHITE) + fillPath('M 30 58 L 70 58 L 83 80 Q 86 89 78 89 L 22 89 Q 14 89 17 80 Z', LIME) + circle(42, 74, 5, '#bbf7d0', 2) + circle(58, 68, 3.5, '#bbf7d0', 2) + circle(60, 82, 4, '#bbf7d0', 2) + line('M 36 8 L 64 8', O, 6)),
  'social studies': () => svg(circle(50, 38, 30, SKY) + fillPath('M 32 22 Q 44 14 50 26 Q 46 38 36 38 Q 28 32 32 22 Z M 56 36 Q 70 30 74 44 Q 66 60 56 54 Z', LIME) + tinyPerson(24, 78, 0.42, RED, 'short') + tinyPerson(50, 80, 0.42, YEL, 'long', { skin: SKIN3, hairColor: BLACKHAIR }) + tinyPerson(76, 78, 0.42, PURPLE, 'curly', { skin: SKIN2 })),
  history: () => svg(path('M 24 14 L 80 14 Q 72 22 76 30 L 76 78 L 20 78 L 20 30 Q 16 14 24 14 Z', CREAM) + path('M 20 78 Q 14 90 26 90 L 82 90 Q 72 86 76 78 Z', '#fde68a') + rows([34, 46, 58], 32, 66, BROWN) + clockFace(74, 70, 18, 9, 0)),
  spelling: () => svg([['c', RED], ['a', BLUE], ['t', GREEN]].map(([c, f], i) => rect(6 + i * 31, 20, 27, 34, 5, WHITE) + text(19.5 + i * 31, 46, c!, 26, f!)).join('') + line('M 32 74 L 46 88 L 70 62', LIME, 9)),
  'music class': () => svg(board(line('M 16 28 L 84 28 M 16 38 L 84 38 M 16 48 L 84 48', '#86efac', 2)) + note(40, 56, YEL) + note(68, 48, PINK)),
  pe: () => svg(person({ x: 34, y: 50, s: 0.95, walk: true, pose: 'run', shirt: RED, pants: BLUE, hat: 'none', skin: SKIN2 }) + ball(76, 74, 15, ORANGE) + line('M 72 12 Q 66 4 60 10', O, 2.5) + path('M 70 12 L 90 12 L 90 20 Q 90 30 80 30 Q 70 30 70 20 Z', GRAY, 2.5) + dot(80, 20, 3)),
  'art class': () => svg(line('M 50 6 L 22 94 M 50 6 L 78 94 M 50 60 L 50 92', BROWN, 5) + rect(18, 18, 64, 48, 2, WHITE) + sun(34, 34, 5) + path('M 20 64 L 40 44 L 56 58 L 66 48 L 80 64 Z', LIME, 2.5) + rect(16, 66, 68, 6, 2, WOOD, 2.5)),
  'computer class': () => svg(rect(12, 10, 76, 50, 5, DARK) + rect(18, 16, 64, 38, 2, SKY, 2.5) + text(50, 44, 'abc', 24, NAVY) + rect(42, 60, 16, 10, 1, GRAY) + rect(10, 76, 62, 16, 4, LIGHT) + line('M 18 84 L 64 84', GRAY, 4) + ellipse(85, 84, 7, 9, LIGHT)),
  'speech therapy': () => svg(person({ x: 26, y: 60, s: 0.76, shirt: TEAL, hair: 'long', skin: SKIN2, hairColor: BLACKHAIR, face: 'open' }) + flip(person({ x: 26, y: 62, s: 0.7, shirt: YEL, face: 'open' })) + at(34, 0, 0.36, bubble(SKY)) + text(52, 20, 'sss', 12, NAVY)),
  ot: () => svg(g('rotate(8 34 50)', openHand(34, 46, 1.05)) + rect(58, 62, 24, 24, 3, RED) + rect(66, 38, 24, 24, 3, BLUE) + circle(78, 22, 10, YEL) + groundLine(90)),
  pt: () => svg(circle(56, 70, 22, SKY) + g('rotate(-22 50 46)', person({ x: 52, y: 40, s: 0.8, shirt: ORANGE, pose: 'up', sit: true, skin: SKIN2 })) + groundLine(94)),
  'raise hand': () => svg(person({ x: 46, y: 54, shirt: BLUE, pose: 'wave', skin: SKIN3, hairColor: BLACKHAIR, hair: 'curly' }) + openHand(72, 18, 0.5, SKIN3) + line('M 88 6 L 94 2 M 92 18 L 98 18', ORANGE, 4)),
  'line up': () => svg(shrink(0.96, [14, 38, 62, 86].map((x, i) => tinyPerson(x, 54, 0.62, [RED, BLUE, LIME, PURPLE][i]!, (['short', 'long', 'curly', 'pony'] as const)[i]!, { skin: [SKIN, SKIN3, SKIN2, SKIN][i]! })).join('') + arrow(20, 90, 84, 90, GREEN, 5, 11))),
  'take turns': () => svg(kid(24, ORANGE) + kid(76, TEAL, { skin: SKIN3, hairColor: BLACKHAIR }, 'long') + curvedArrow('M 34 22 Q 50 6 66 20', 70, 26, 1, GREEN, 5) + curvedArrow('M 66 90 Q 50 98 36 92', 30, 86, -2.4, RED, 5) + ball(50, 56, 8, YEL)),
  project: () => svg(path('M 6 14 L 24 8 L 24 80 L 6 88 Z', SKY) + rect(24, 8, 52, 72, 1, WHITE) + path('M 94 14 L 76 8 L 76 80 L 94 88 Z', SKY) + text(50, 26, 'My Project', 9.5, NAVY) + path('M 36 60 L 50 38 L 64 60 Z', ORANGE, 2.5) + circle(50, 70, 5, RED, 2) + rows([28, 38, 48], 11, 19, NAVY)),
  answer: () => svg(at(0, 2, 1, bubble('#bbf7d0')) + line('M 34 40 L 46 52 L 68 28', GREEN, 8)),
  fidget: () => svg([0, 120, 240].map((a) => g(`rotate(${a} 50 52)`, circle(50, 24, 17, [RED, BLUE, YEL][a / 120]!))).join('') + circle(50, 52, 14, LIGHT) + circle(50, 52, 6, WHITE, 2.5) + [0, 120, 240].map((a) => g(`rotate(${a} 50 52)`, circle(50, 24, 7, WHITE, 2.5))).join('')),
  'wiggle seat': () => svg(ellipse(50, 62, 42, 22, PURPLE) + ellipse(50, 56, 42, 20, '#a78bfa') + [[30, 52], [44, 48], [58, 48], [72, 54], [38, 60], [52, 62], [64, 62]].map(([x, y]) => circle(x!, y!, 3.5, '#ddd6fe', 1.5)).join('') + line('M 6 28 Q 14 20 8 12 M 94 28 Q 86 20 92 12 M 36 24 Q 44 16 52 24 T 68 24', ORANGE, 4)),
  'weighted blanket': () => svg(circle(22, 32, 13, SKIN) + path('M 9 30 Q 9 17 22 17 Q 35 17 35 30 Q 28 24 22 24 Q 16 24 9 30 Z', BLACKHAIR, 2.5) + line('M 16 34 Q 19 37 22 34 M 25 34 Q 28 37 30 34', O, 2) + path('M 8 46 Q 50 36 92 50 L 92 84 Q 50 92 8 84 Z', BLUE) + line('M 30 42 L 30 87 M 52 42 L 52 88 M 74 46 L 74 87 M 8 60 Q 50 54 92 64 M 8 73 Q 50 70 92 76', SKY, 2.5) + arrow(58, 8, 58, 34, RED, 6, 12)),
  timer: () => svg(circle(50, 54, 38, WHITE, 4) + fillPath('M 50 54 L 50 20 A 34 34 0 0 1 84 54 Z', RED) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => g(`rotate(${i * 30} 50 54)`, line('M 50 20 L 50 25', O, 2.5))).join('') + line('M 50 54 L 50 24', O, 4) + dot(50, 54, 5) + rect(42, 6, 16, 10, 3, DARK)),
  'visual schedule': () => svg(rect(26, 3, 48, 94, 5, '#e0f2fe') + [[8, YEL], [31, LIME], [54, PINK], [75, SKY]].map(([y, c]) => rect(34, y as number, 32, 18, 3, c as string, 2.5)).join('') + line('M 42 17 L 48 22 L 58 11', GREEN, 4) + book(44, 34, 12, 13, RED) + ball(50, 63, 6, BLUE) + path('M 42 86 L 50 78 L 58 86 L 58 91 L 42 91 Z', ORANGE, 2)),
  'token board': () => svg(rect(6, 24, 88, 52, 6, '#fef9c3') + [0, 1, 2, 3, 4].map((i) => circle(17 + i * 16.5, 42, 7, WHITE, 2.5)).join('') + [0, 1, 2].map((i) => star(17 + i * 16.5, 42, 6, YEL, 2)).join('') + rect(34, 56, 32, 15, 3, '#bbf7d0', 2.5) + at(43, 56, 0.15, trophyCup())),
  'first then': () => svg(rect(4, 18, 42, 64, 5, '#dbeafe') + rect(54, 18, 42, 64, 5, '#dcfce7') + text(25, 34, 'First', 13, NAVY) + text(75, 34, 'Then', 13, '#166534') + book(15, 44, 20, 26, RED) + ball(75, 58, 13, YEL) + arrow(42, 90, 62, 90, ORANGE, 5, 11)),
  sticker: () => svg(path('M 50 8 A 42 42 0 1 0 92 50 Q 70 50 68 32 Q 66 14 50 8 Z', YEL) + path('M 50 8 Q 66 14 68 32 Q 70 50 92 50 Z', CREAM) + dot(34, 46, 4.5) + dot(54, 46, 4.5) + line('M 28 62 Q 44 78 60 62', O, 4.5)),
  reward: () => svg(rect(16, 44, 68, 48, 4, PURPLE) + rect(10, 32, 80, 16, 4, '#a78bfa') + rect(44, 32, 12, 60, 1, YEL, 2.5) + path('M 50 32 Q 28 32 28 20 Q 30 8 50 30 Q 70 8 72 20 Q 72 32 50 32 Z', YEL) + star(84, 14, 9)),
  'calm corner': () => svg(path('M 4 8 L 50 26 L 50 92 L 4 92 Z', '#bae6fd') + path('M 96 8 L 50 26 L 50 92 L 96 92 Z', '#e0f2fe') + path('M 18 92 Q 14 64 40 62 L 64 62 Q 88 66 84 92 Z', PURPLE) + person({ x: 50, y: 58, s: 0.66, shirt: TEAL, pose: 'hug', sit: false, skin: SKIN2 }) + path('M 24 92 Q 28 74 50 78 Q 74 74 78 92 Z', '#a78bfa') + heart(80, 34, 7, PINK)),
  'sensory room': () => svg(rect(4, 6, 92, 88, 8, '#312e81') + rect(14, 16, 14, 72, 7, '#67e8f9') + [26, 42, 58, 74].map((y, i) => circle(21, y, 3 + (i % 2), WHITE, 1.5)).join('') + star(48, 24, 6, YEL, 2) + star(80, 20, 5, PINK, 2) + star(64, 36, 4, WHITE, 2) + path('M 40 88 Q 38 62 62 60 Q 90 62 88 88 Z', PURPLE) + person({ x: 64, y: 58, s: 0.6, shirt: ORANGE, face: 'smile' }) + path('M 42 88 Q 46 74 64 76 Q 84 74 86 88 Z', '#a78bfa')),
  noise: () => svg(path('M 8 38 L 28 38 L 52 18 L 52 82 L 28 62 L 8 62 Z', DARK) + line('M 62 40 L 70 34 L 70 48 L 80 40 M 62 60 L 70 54 L 72 70 L 82 60', RED, 4) + line('M 84 22 Q 98 50 84 78', ORANGE, 5)),
  globe: () => svg(circle(50, 42, 32, WATER) + fillPath('M 30 28 Q 40 16 50 24 Q 52 36 42 42 Q 34 50 28 42 Z M 56 34 Q 72 28 78 40 Q 74 58 62 60 Q 54 50 56 34 Z M 40 56 Q 48 54 50 62 Q 46 72 40 68 Z', LIME) + `<circle cx="50" cy="42" r="32" fill="none" stroke="${O}" stroke-width="3"/>` + line('M 82 14 Q 100 46 72 76 Q 50 88 26 74', O, 4) + line('M 50 80 L 50 90', O, 6) + rect(28, 88, 44, 8, 4, WOOD)),
  map: () => svg(path('M 6 20 L 34 10 L 64 20 L 94 10 L 94 80 L 64 90 L 34 80 L 6 90 Z', '#dcfce7') + path('M 34 10 L 64 20 L 64 90 L 34 80 Z', '#bbf7d0') + dashed('M 18 74 Q 32 48 50 58 T 78 34', RED, 4, '6 6') + line('M 72 28 L 84 40 M 84 28 L 72 40', RED, 5) + fillPath('M 12 34 Q 22 28 28 36 Q 24 48 14 46 Z', WATER)),
  microscope: () => svg(g('rotate(-24 48 40)', rect(38, 6, 20, 14, 3, DARK) + rect(40, 18, 16, 38, 3, BLUE) + rect(43, 56, 10, 10, 2, GRAY)) + line('M 60 34 Q 92 48 74 82', O, 10) + line('M 60 34 Q 92 48 74 82', BLUE, 5) + rect(28, 70, 40, 7, 2, DARK) + rect(22, 86, 64, 9, 4, NAVY) + line('M 34 77 L 34 86', O, 5)),
  magnet: () => svg(g('rotate(0 50 50)', path('M 14 12 L 34 12 L 34 48 Q 34 66 50 66 Q 66 66 66 48 L 66 12 L 86 12 L 86 48 Q 86 88 50 88 Q 14 88 14 48 Z', RED) + rect(14, 12, 20, 18, 1, LIGHT) + rect(66, 12, 20, 18, 1, LIGHT)) + line('M 24 2 L 24 6 M 76 2 L 76 6 M 46 14 L 54 22 L 46 30 L 54 38', ORANGE, 3.5)),
  experiment: () => svg(rect(16, 8, 16, 60, 8, WHITE) + fillPath('M 18 36 L 30 36 L 30 60 Q 30 66 24 66 Q 18 66 18 60 Z', PINK) + path('M 56 22 L 72 22 L 72 42 L 92 84 Q 92 92 86 92 L 42 92 Q 36 92 36 84 L 56 42 Z', WHITE) + fillPath('M 48 64 L 80 64 L 89 84 Q 89 89 85 89 L 43 89 Q 39 89 39 84 Z', WATER) + circle(64, 14, 4, '#bae6fd', 2) + circle(74, 8, 3, '#bae6fd', 2) + circle(58, 78, 4, WHITE, 2) + circle(72, 74, 3, WHITE, 2)),
  volcano: () => svg(path('M 6 92 L 38 40 L 62 40 L 94 92 Z', '#92400e') + path('M 38 40 L 62 40 L 70 54 L 64 66 L 58 54 L 50 74 L 44 56 L 36 62 L 32 50 Z', ORANGE) + path('M 40 40 Q 30 28 38 18 Q 44 26 46 14 Q 50 4 54 16 Q 58 26 64 16 Q 70 30 60 40 Z', RED) + circle(20, 22, 4, ORANGE, 2) + circle(82, 18, 5, ORANGE, 2) + circle(74, 32, 3, YEL, 2)),
  planet: () => svg(circle(50, 50, 27, '#fbbf24') + line('M 27 42 Q 50 50 74 38 M 25 56 Q 50 64 76 52', '#d97706', 4) + g('rotate(-18 50 50)', `<path d="M 24 44 Q 2 52 12 60 Q 50 76 88 60 Q 98 52 76 44" fill="none" stroke="${O}" stroke-width="10"/><path d="M 24 44 Q 2 52 12 60 Q 50 76 88 60 Q 98 52 76 44" fill="none" stroke="#c4b5fd" stroke-width="5"/>`) + star(16, 16, 5, YEL, 2) + star(86, 84, 4, YEL, 2)),
  earth: () => svg(circle(50, 50, 42, WATER, 4) + fillPath('M 22 26 Q 38 12 50 20 Q 56 34 44 42 Q 40 56 28 52 Q 16 42 22 26 Z M 60 34 Q 78 24 88 42 Q 90 62 76 74 Q 62 72 62 56 Q 54 46 60 34 Z M 36 64 Q 48 60 52 70 Q 48 86 40 86 Q 34 76 36 64 Z', LIME) + `<circle cx="50" cy="50" r="42" fill="none" stroke="${O}" stroke-width="4"/>`),
  'solar system': () => svg(rect(2, 2, 96, 96, 10, '#1e1b4b') + [26, 46, 66].map((r) => `<path d="M 16 ${50 - r * 0.62} A ${r} ${r * 0.62} 0 0 1 16 ${50 + r * 0.62}" fill="none" stroke="#818cf8" stroke-width="2"/>`).join('') + circle(18, 50, 13, YEL) + circle(38, 42, 4.5, '#d6d3d1', 2) + circle(56, 64, 7, WATER, 2) + circle(78, 36, 9, ORANGE, 2) + star(88, 82, 4, WHITE, 1) + star(60, 14, 3, WHITE, 1) + star(90, 12, 3, WHITE, 1)),
  fossil: () => svg(path('M 12 56 Q 6 22 40 12 Q 80 6 90 40 Q 96 78 60 90 Q 22 94 12 56 Z', '#d6d3d1') + line('M 50 50 Q 56 44 60 52 Q 62 64 48 66 Q 32 64 34 48 Q 38 30 56 30 Q 76 32 76 54', '#78716c', 6) + line('M 40 34 L 46 42 M 66 34 L 60 42 M 74 50 L 64 52 M 34 56 L 44 56', '#78716c', 3)),
  minus: () => svg(tile(ORANGE, bar('M 28 50 L 72 50'))),
  equals: () => svg(tile(PURPLE, bar('M 28 39 L 72 39 M 28 61 L 72 61'))),
  times: () => svg(tile(RED, bar('M 32 32 L 68 68 M 68 32 L 32 68'))),
  divide: () => svg(tile(TEAL, bar('M 26 50 L 74 50') + dot(50, 29, 7, WHITE) + dot(50, 71, 7, WHITE))),
  fraction: () => svg(circle(34, 50, 28, WHITE, 3) + fillPath('M 34 22 A 28 28 0 0 1 34 78 Z', ORANGE) + `<circle cx="34" cy="50" r="28" fill="none" stroke="${O}" stroke-width="3"/>` + line('M 34 22 L 34 78', O, 3) + text(82, 44, '1', 26, NAVY) + line('M 70 51 L 94 51', O, 4) + text(82, 78, '2', 26, NAVY)),
  'number line': () => svg(numberLine()),
  graph: () => svg(line('M 14 8 L 14 88 L 94 88', O, 5) + rect(24, 56, 14, 30, 1, RED) + rect(44, 38, 14, 48, 1, YEL) + rect(64, 20, 14, 66, 1, LIME)),
  pentagon: () => svg(path('M 50 8 L 92 40 L 76 90 L 24 90 L 8 40 Z', PINK, 4)),
  hexagon: () => svg(path('M 28 12 L 72 12 L 94 50 L 72 88 L 28 88 L 6 50 Z', TEAL, 4)),
  cube: () => svg(path('M 50 6 L 90 26 L 50 46 L 10 26 Z', '#93c5fd') + path('M 10 26 L 50 46 L 50 94 L 10 72 Z', BLUE) + path('M 90 26 L 50 46 L 50 94 L 90 72 Z', NAVY)),
  sphere: () => svg(circle(50, 50, 42, RED, 4) + `<ellipse cx="50" cy="50" rx="42" ry="13" fill="none" stroke="#881337" stroke-width="2.5" stroke-dasharray="5 5"/>` + `<ellipse cx="36" cy="30" rx="11" ry="7" fill="${WHITE}" opacity="0.6"/>`),
  cone: () => svg(path('M 50 6 L 88 78 Q 88 94 50 94 Q 12 94 12 78 Z', ORANGE, 4) + `<path d="M 12 78 Q 12 66 50 66 Q 88 66 88 78" fill="none" stroke="#9a3412" stroke-width="2.5" stroke-dasharray="5 5"/>`),
  cylinder: () => svg(path('M 18 20 L 18 80 Q 18 94 50 94 Q 82 94 82 80 L 82 20 Z', GREEN, 4) + ellipse(50, 20, 32, 13, LIME, 4)),
  measure: () => svg(rect(6, 60, 88, 24, 3, YEL) + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => line(`M ${14 + i * 9} 60 L ${14 + i * 9} ${i % 2 ? 67 : 73}`, O, 2.5)).join('') + rect(14, 34, 54, 14, 5, PURPLE) + line('M 14 52 L 14 58 M 68 52 L 68 58', RED, 3) + arrow(30, 22, 14, 22, RED, 4, 9) + arrow(52, 22, 68, 22, RED, 4, 9)),
  scale: () => svg(line('M 50 12 L 50 84 M 16 30 L 84 22', O, 5) + path('M 4 52 L 28 52 Q 26 64 16 64 Q 6 64 4 52 Z', YEL) + path('M 72 44 L 96 44 Q 94 56 84 56 Q 74 56 72 44 Z', YEL) + line('M 16 30 L 4 52 M 16 30 L 28 52 M 84 22 L 72 44 M 84 22 L 96 44', O, 2) + rect(28, 84, 44, 10, 4, BROWN) + circle(50, 12, 5, YEL, 2.5) + circle(16, 46, 6, RED, 2)),
  coin: () => svg(coin('¢', 40, YEL, '#ca8a04')),
  penny: () => svg(coin('1¢', 33, '#d97706', '#92400e')),
  nickel: () => svg(coin('5¢', 38, '#cbd5e1', '#64748b')),
  dime: () => svg(coin('10¢', 30, '#e2e8f0', '#64748b')),
  quarter: () => svg(coin('25¢', 42, '#cbd5e1', '#64748b')),
  dollar: () => svg(rect(4, 26, 92, 48, 4, '#86efac') + rect(10, 32, 80, 36, 3, '#bbf7d0', 2) + circle(50, 50, 14, '#86efac', 2.5) + text(50, 58, '$', 22, '#166534') + text(20, 45, '1', 12, '#166534') + text(80, 64, '1', 12, '#166534')),
  flag: () => svg(line('M 20 6 L 20 96', BROWN, 6) + path('M 23 10 Q 42 2 58 12 T 92 12 L 92 56 Q 76 64 58 54 T 23 56 Z', RED) + fillPath('M 25 26 Q 42 18 58 28 T 91 27 L 91 41 Q 74 48 58 40 T 25 41 Z', WHITE)),
  vote: () => svg(rect(12, 46, 76, 46, 4, BLUE) + rect(30, 42, 40, 8, 2, NAVY) + rect(34, 8, 32, 38, 2, WHITE) + line('M 41 26 L 48 34 L 60 18', GREEN, 5) + rect(30, 44, 40, 6, 2, NAVY, 0) + star(50, 72, 10, WHITE, 2.5)),
  award: () => svg(path('M 34 52 L 24 94 L 40 84 L 50 96 L 60 84 L 76 94 L 66 52 Z', RED) + circle(50, 36, 30, YEL) + circle(50, 36, 21, '#fde68a', 2.5) + star(50, 36, 14, ORANGE, 2.5)),
  trophy: () => svg(trophyCup()),
  medal: () => svg(path('M 26 4 L 44 4 L 58 46 L 44 50 Z', BLUE) + path('M 74 4 L 56 4 L 42 46 L 56 50 Z', RED) + circle(50, 68, 25, YEL) + text(50, 79, '1', 30, '#92400e')),
  graduation: () => svg(path('M 50 14 L 96 36 L 50 58 L 4 36 Z', O) + path('M 24 48 L 50 60 L 76 48 L 76 70 Q 50 86 24 70 Z', DARK) + line('M 50 36 L 86 44 L 86 70', YEL, 4) + path('M 82 68 L 90 68 L 93 88 L 79 88 Z', YEL, 2.5)),
  diploma: () => svg(rect(8, 16, 84, 58, 4, CREAM) + rect(14, 22, 72, 46, 2, '#fffbeb', 2) + rows([34, 44, 54], 26, 74, BROWN) + path('M 70 66 L 66 92 L 76 84 L 86 92 L 82 66 Z', RED, 2.5) + circle(76, 66, 11, YEL)),
  january: () => svg(calendar('JAN', SKY)),
  february: () => svg(calendar('FEB', PINK)),
  march: () => svg(calendar('MAR', GREEN)),
  april: () => svg(calendar('APR', PURPLE)),
  june: () => svg(calendar('JUN', YEL)),
  july: () => svg(calendar('JUL', RED)),
  august: () => svg(calendar('AUG', ORANGE)),
  september: () => svg(calendar('SEP', TEAL)),
  october: () => svg(calendar('OCT', ORANGE)),
  november: () => svg(calendar('NOV', BROWN)),
  december: () => svg(calendar('DEC', BLUE)),
  before: () => svg(circle(26, 50, 18, LIME) + circle(74, 50, 18, LIGHT) + line('M 50 14 L 50 86', O, 4) + arrow(44, 88, 14, 88, GREEN, 5, 11) + text(26, 58, '1', 22, WHITE)),
  after: () => svg(circle(26, 50, 18, LIGHT) + circle(74, 50, 18, LIME) + line('M 50 14 L 50 86', O, 4) + arrow(56, 88, 86, 88, GREEN, 5, 11) + text(74, 58, '2', 22, WHITE)),
  early: () => svg(shrink(0.95, clockFace(42, 56, 34, 8, 0) + sun(80, 24, 9) + arrow(86, 88, 62, 88, GREEN, 5, 11))),
  late: () => svg(clockFace(42, 50, 34, 10, 10) + badge(82, 22, 14, RED, '!') + tinyPerson(82, 70, 0.5, BLUE, 'short', { walk: true, pose: 'run', face: 'open' })),
  weekend: () => svg(calendar('S  S', LIME) + face2()),
  alarm: () => svg(circle(24, 18, 12, RED) + circle(76, 18, 12, RED) + clockFace(50, 54, 34, 7, 0) + line('M 26 82 L 18 94 M 74 82 L 82 94', O, 6) + line('M 4 42 L 10 46 M 96 42 L 90 46', ORANGE, 4)),
  calendar: () => svg(calendar('15', RED)),
};

function face2() {
  return at(62, 60, 0.36, face({ eyes: 'happy' }));
}
