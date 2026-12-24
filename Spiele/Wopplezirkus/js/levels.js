'use strict';
/* Wopplezirkus: the tour. Five towns with ten shows each. Goals in GOALS are measured with simulated players (test/calibrate.js). */
const KINDS = {
  wopp:     { name: 'Wopp',     w: 56, h: 47, m: 1,   laugh: 1, tall: 1, note: 'der Verlässliche' },
  kicher:   { name: 'Kicher',   w: 50, h: 42, m: .7,  laugh: 2, tall: 1, note: 'fällt doppelt lustig' },
  brumm:    { name: 'Brumm',    w: 78, h: 54, m: 1.7, laugh: 1, tall: 1, note: 'breit, gut ganz unten' },
  stelz:    { name: 'Stelz',    w: 46, h: 80, m: 1,   laugh: 1, tall: 2, note: 'zählt doppelt, wackelt mehr' },
  klebi:    { name: 'Klebi',    w: 56, h: 44, m: 1,   laugh: 1, tall: 1, note: 'klebt fest', grip: 1 },
  schnarch: { name: 'Schnarch', w: 58, h: 47, m: 1,   laugh: 2, tall: 1, note: 'schläft ein, stups ihn wach', sleepy: 1 },
  berta:    { name: 'Berta',    w: 98, h: 70, m: 2.3, laugh: 5, tall: 2, note: 'Stargast! Fällt fünffach lustig' },
};
const TOWNS = [
  { reg: 'hinter', name: 'Hinterwoppel', kind: 'Bergdorf', price: 1, hue: [8, 62, 62], paper: 'Hinterwoppler Bote' },
  { reg: 'moos', name: 'Moosbad', kind: 'Kurort', price: 1.3, hue: [162, 34, 56], paper: 'Moosbader Kurblatt' },
  { reg: 'wind', name: 'Windegg', kind: 'Passhöhe', price: 1.6, hue: [212, 46, 62], paper: 'Windegger Wetterhahn' },
  { reg: 'hafen', name: 'Schaukelhafen', kind: 'Zirkusschiff', price: 2, hue: [32, 72, 62], paper: 'Schaukelhafener Möwe' },
  { reg: 'gross', name: 'Grosswoppel', kind: 'Grossstadt', price: 2.5, hue: [286, 34, 58], paper: 'Grosswoppler Tagblatt' },
];
/* n name, k who is on the trapeze (letters below), f taste: 0 only laughter, 1 only wonder, do the order for the third star, h hint.
   Twists: wind, sea, dark, strict, pie and bird (seconds between two), base barrel or ball, start (a tower that already stands), gala. */
const WHO = { w: 'wopp', k: 'kicher', b: 'brumm', s: 'stelz', c: 'klebi', z: 'schnarch' };
const PLAN = [[
  { n: 'Erste Probe', k: 'w', f: .25, sw: 1.3, do: ['high', 4] },
  { n: 'Frühschoppen', k: 'w', f: .25, sw: 1.35, do: ['big', 3] },
  { n: 'Kicher kommt', k: 'wwk', f: .2, sw: 1.4, do: ['perfect', 2], h: 'Neu: Kicher! Fällt er um, lacht das Dorf doppelt.' },
  { n: 'Stammtisch', k: 'wk', f: .1, sw: 1.4, do: ['exact', 4], h: 'Der Stammtisch will nur eines: lachen.' },
  { n: 'Schiefer Start', k: 'wwk', f: .4, sw: 1.4, start: 'www', do: ['high', 6], h: 'Der Turm steht schon, aber schief. Rette ihn!' },
  { n: 'Brumm hilft', k: 'wwb', f: .45, sw: 1.45, do: ['big', 5], h: 'Neu: Brumm ist breit. Ganz unten steht er am besten.' },
  { n: 'Kuchenbuffet', k: 'wwk', f: .3, sw: 1.45, pie: 7, do: ['pies', 2], h: 'Torte im Anflug! Tippe sie an, bevor sie trifft.' },
  { n: 'Auf dem Fass', k: 'wwb', f: .4, sw: 1.45, base: 'barrel', do: ['clean', 0], h: 'Das Fass ist schmal. Ziel genau!' },
  { n: 'Dorfchilbi', k: 'wkk', f: .15, sw: 1.5, pie: 6, do: ['finale', 4], h: 'Im Finale zählen Lacher doppelt. Heb dir den Turm auf!' },
  { n: 'Gala mit Berta', k: 'wwkb', f: .3, sw: 1.5, gala: 1, do: ['berta', 1], h: 'Stargast Berta! Schwer, breit und umwerfend.' },
], [
  { n: 'Kurkonzert', k: 'wwb', f: .75, sw: 1.45, do: ['once', 1], h: 'Kurgäste wollen staunen. Hoch bauen und stehen lassen!' },
  { n: 'Stelz stellt sich vor', k: 'wws', f: .75, sw: 1.45, do: ['high', 8], h: 'Neu: Stelz zählt für zwei Stockwerke.' },
  { n: 'Taubenpark', k: 'wwb', f: .6, sw: 1.5, bird: 6, do: ['birds', 3], h: 'Tauben ziehen am Turm. Tippe auf den Wopple, dann fliegen sie weg.' },
  { n: 'Mittagsruhe', k: 'wwb', f: 1, sw: 1.45, strict: 1, do: ['stand', 5], h: 'Psst! Hier ist Lachen verboten. Nichts darf umfallen.' },
  { n: 'Kerzenlicht', k: 'wwk', f: .55, sw: 1.4, dark: 1, do: ['perfect', 3], h: 'Sparabend: Nur ein Scheinwerfer brennt.' },
  { n: 'Auf dem Ball', k: 'wwb', f: .6, sw: 1.45, base: 'ball', do: ['high', 6], h: 'Der Ball rollt hin und her. Ziel mit!' },
  { n: 'Der Kurdirektor', k: 'wwbs', f: 1, sw: 1.5, strict: 1, bird: 7, do: ['stand', 7], h: 'Der Direktor mag weder Lärm noch Tauben.' },
  { n: 'Nachtisch', k: 'wwks', f: .5, sw: 1.55, pie: 5.500, do: ['pies', 3] },
  { n: 'Kerzen und Stelzen', k: 'wss', f: .7, sw: 1.45, dark: 1, do: ['high', 9] },
  { n: 'Kurgala', k: 'wwbs', f: .8, sw: 1.55, gala: 1, bird: 8, do: ['stand', 6], h: 'Berta auf Kur: Baue auf ihr auf!' },
], [
  { n: 'Erste Böe', k: 'wwb', f: .5, sw: 1.55, wind: 1, do: ['high', 6], h: 'Achtung, Windstösse! Halte mit Stupsen dagegen.' },
  { n: 'Klebi klebt', k: 'wcc', f: .7, sw: 1.55, wind: 1, do: ['high', 9], h: 'Neu: Klebi klebt am Wopple unter ihm fest.' },
  { n: 'Rückenwind', k: 'wwkc', f: .4, sw: 1.6, wind: 1, pie: 6, do: ['pies', 3] },
  { n: 'Wandergruppe', k: 'wks', f: .2, sw: 1.6, do: ['exact', 5], h: 'Die Wandergruppe hat Pause und will lachen.' },
  { n: 'Hüttenlicht', k: 'wwbc', f: .6, sw: 1.55, wind: 1, dark: 1, do: ['perfect', 3] },
  { n: 'Schmaler Grat', k: 'wwc', f: .5, sw: 1.6, wind: 1, base: 'barrel', do: ['clean', 0] },
  { n: 'Die Dohlen', k: 'wwbk', f: .5, sw: 1.65, wind: 1, bird: 5, do: ['birds', 4], h: 'Dohlen und Wind: Behalte die Mitte im Auge.' },
  { n: 'Klebeturm', k: 'wccs', f: .9, sw: 1.6, do: ['high', 11], h: 'Kein Wind heute. Wie hoch kommst du?' },
  { n: 'Föhnsturm', k: 'wwkc', f: .3, sw: 1.65, wind: 1.6, do: ['finale', 5], h: 'Der Föhn bläst stärker. Wenigstens lachen alle.' },
  { n: 'Gipfelgala', k: 'wbcs', f: .55, sw: 1.65, wind: 1.2, gala: 1, do: ['berta', 1] },
], [
  { n: 'Leinen los', k: 'wwbk', f: .35, sw: 1.65, sea: 1, do: ['big', 5], h: 'Das Podest schwankt mit dem Schiff.' },
  { n: 'Schnarch an Bord', k: 'wwz', f: .45, sw: 1.6, sea: 1, do: ['high', 7], h: 'Neu: Schnarch schläft ein und kippt. Stups ihn wach!' },
  { n: 'Möwenalarm', k: 'wwbc', f: .5, sw: 1.65, sea: 1, bird: 5, do: ['birds', 4] },
  { n: 'Tortenschlacht', k: 'wkk', f: .15, sw: 1.65, sea: 1, pie: 3.500, do: ['pies', 5], h: 'Die Kombüse wirft mit Torten. Fang so viele ab, wie du kannst!' },
  { n: 'Nachtfahrt', k: 'wwcz', f: .6, sw: 1.6, sea: 1, dark: 1, do: ['perfect', 4] },
  { n: 'Enge Kajüte', k: 'wwc', f: .5, sw: 1.65, sea: 1, base: 'barrel', do: ['clean', 0] },
  { n: 'Matrosenball', k: 'wkkz', f: .1, sw: 1.7, base: 'ball', do: ['big', 6], h: 'Matrosen lachen laut. Je mehr fallen, desto besser.' },
  { n: 'Steife Brise', k: 'wbcs', f: .6, sw: 1.7, sea: 1, wind: 1, do: ['high', 9] },
  { n: 'Kapitänsdinner', k: 'wwbc', f: 1, sw: 1.65, sea: 1, strict: 1, do: ['stand', 7], h: 'Am Kapitänstisch wird nicht gelacht.' },
  { n: 'Hafengala', k: 'wkbz', f: .3, sw: 1.7, sea: 1, pie: 7, gala: 1, do: ['berta', 1] },
], [
  { n: 'Premiere', k: 'wwbs', f: 1, sw: 1.7, strict: 1, do: ['stand', 8], h: 'Grosswoppel will Perfektion. Jede Panne kostet Staunen!' },
  { n: 'Kritikerabend', k: 'wwbc', f: 1, sw: 1.7, strict: 1, dark: 1, do: ['perfect', 4] },
  { n: 'Volkstheater', k: 'wkkz', f: .1, sw: 1.75, pie: 6, do: ['big', 7], h: 'Im Volkstheater darf endlich gelacht werden.' },
  { n: 'Dachterrasse', k: 'wbcs', f: .7, sw: 1.75, wind: 1.200, base: 'barrel', do: ['high', 9] },
  { n: 'Taubenplage', k: 'wwbc', f: 1, sw: 1.75, strict: 1, bird: 3.800, do: ['birds', 6] },
  { n: 'Tortenkrieg', k: 'wkkc', f: .25, sw: 1.8, base: 'ball', pie: 3.200, do: ['pies', 6] },
  { n: 'Turmrekord', k: 'bccs', f: 1, sw: 1.75, t: 60, do: ['high', 13], h: 'Heute zählt nur die Höhe. Du hast eine Minute.' },
  { n: 'Stromausfall', k: 'wwcz', f: .6, sw: 1.75, dark: 1, bird: 6, do: ['clean', 0] },
  { n: 'Generalprobe', k: 'wkbscz', f: .5, sw: 1.8, wind: 1, bird: 8, pie: 8, do: ['finale', 7], h: 'Alles auf einmal. Viel Glück!' },
  { n: 'Die grosse Gala', k: 'wkbscz', f: .55, sw: 1.8, wind: 1, pie: 9, gala: 1, do: ['berta', 1], h: 'Das letzte Zelt der Tournee. Berta zählt auf dich!' },
]];
const GOALS = [[20,35],[20,40],[20,60],[10,70],[60,80],[45,50],[50,80],[55,55],[30,115],[85,150],[65,30],[115,55],[65,50],[40,0],[85,80],[75,65],[65,0],[125,145],[160,100],[145,55],[80,80],[135,60],[100,125],[55,145],[100,65],[95,100],[95,100],[190,30],[80,130],[205,165],[90,115],[105,140],[105,100],[40,145],[130,95],[115,95],[30,170],[185,125],[105,0],[180,315],[130,0],[100,0],[35,215],[175,110],[115,0],[95,190],[310,0],[185,165],[185,170],[285,310]];
const LEVELS = PLAN.flatMap((list, r) => list.map((l, i) => ({ ...TOWNS[r], ...l, r, i, kinds: [...l.k].map(c => WHO[c]), swing: l.sw, gS: (GOALS[r * 10 + i] || [50])[0], gL: (GOALS[r * 10 + i] || [0, 50])[1], time: l.t || (l.gala ? 60 : 45) })));
const UPS = [
  { id: 'tent', name: 'Grösseres Zelt', note: 'mehr Zuschauer, mehr Eintritt', cost: [30, 80, 170, 320, 560, 900] },
  { id: 'calm', name: 'Training', note: 'der Turm steht ruhiger', cost: [40, 100, 200, 360, 600, 950] },
  { id: 'glit', name: 'Glitzerkostüme', note: 'mehr Staunen', cost: [35, 90, 180, 340, 580, 920] },
  { id: 'nana', name: 'Bananenschalen', note: 'mehr Lacher beim Umfallen', cost: [35, 90, 180, 340, 580, 920] },
];
const SEATS = [20, 30, 44, 62, 84, 110, 140];
if (typeof module !== 'undefined') module.exports = { KINDS, TOWNS, LEVELS, UPS, SEATS, GOALS };
