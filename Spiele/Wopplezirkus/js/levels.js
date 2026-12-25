'use strict';
/* Wopplezirkus: the tour. Five towns with ten shows each. Goals in GOALS are measured with simulated players (test/calibrate.js). */
const KINDS = {
  wopp:     { name: 'Wopp', v: 1,     w: 56, h: 47, m: 1,   laugh: 1, tall: 1, note: 'der Verlässliche' },
  kicher:   { name: 'Kicher', v: 1.1,   w: 50, h: 42, m: .7,  laugh: 2, tall: 1, note: 'fällt doppelt lustig' },
  brumm:    { name: 'Brumm', v: 0.8,    w: 78, h: 54, m: 1.7, laugh: 1, tall: 1, note: 'breit, gut ganz unten' },
  stelz:    { name: 'Stelz', v: 1,    w: 46, h: 80, m: 1,   laugh: 1, tall: 2, note: 'zählt doppelt, wackelt mehr' },
  klebi:    { name: 'Klebi', v: 0.5,    w: 56, h: 44, m: 1,   laugh: 1, tall: 1, note: 'klebt fest', grip: 1 },
  schnarch: { name: 'Schnarch', v: 1.5, w: 58, h: 47, m: 1,   laugh: 2, tall: 1, note: 'schläft ein, stups ihn wach', sleepy: 1 },
  // the hard ones: each is wobbly in a way of its own, and star makes the crowd wonder more
  flutsch:  { name: 'Flutsch', v: 1.8,  w: 54, h: 45, m: .9,  laugh: 1.5, tall: 1, note: 'glitschig, rutscht weg', slip: .74, soft: .6, star: .8, hard: 1 },
  bibber:   { name: 'Bibber', v: 1.8,   w: 54, h: 47, m: 1,   laugh: 1, tall: 1, note: 'Höhenangst, nach unten!', fear: .34, star: .8, hard: 1 },
  kuller:   { name: 'Kuller', v: 2,   w: 62, h: 54, m: 1.1, laugh: 1, tall: 1, note: 'kugelrund, nach oben!', round: .7, star: .9, hard: 1 },
  zappel:   { name: 'Zappel', v: 2.2,   w: 52, h: 48, m: 1,   laugh: 1, tall: 1, note: 'zappelt, bis du ihn stupst', kick: 2.700, star: 1, hard: 1 },
  berta:    { name: 'Berta', v: 0.6,    w: 98, h: 70, m: 2.3, laugh: 5, tall: 2, note: 'Stargast! Fällt fünffach lustig' },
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
const WHO = { w: 'wopp', k: 'kicher', b: 'brumm', s: 'stelz', c: 'klebi', z: 'schnarch', f: 'flutsch', i: 'bibber', u: 'kuller', y: 'zappel' };
const PLAN = [[
  { n: 'Erste Probe', k: 'w', f: .25, sw: 1.3, do: ['high', 4] },
  { n: 'Frühschoppen', k: 'w', f: .25, sw: 1.35, do: ['big', 3] },
  { n: 'Kicher kommt', k: 'wwk', f: .2, sw: 1.4, do: ['perfect', 2], h: 'Neu: Kicher! Fällt er um, lacht das Dorf doppelt.' },
  { n: 'Stammtisch', k: 'wk', f: .1, sw: 1.4, do: ['exact', 4], h: 'Der Stammtisch will nur eines: lachen.' },
  { n: 'Schiefer Start', k: 'wwk', f: .4, sw: 1.4, start: 'www', do: ['high', 6], h: 'Der Turm steht schon, aber schief. Rette ihn!' },
  { n: 'Brumm hilft', k: 'wwb', f: .45, sw: 1.45, do: ['big', 5], h: 'Neu: Brumm gehört nach unten. Tippe auf «danach», um zu tauschen.' },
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
  { n: 'Nachtisch', k: 'wwff', f: .5, sw: 1.55, pie: 5.500, do: ['pies', 3], h: 'Neu: Flutsch ist glitschig. Schwierig, aber das Publikum staunt mehr!' },
  { n: 'Kerzen und Stelzen', k: 'wssf', f: .7, sw: 1.45, dark: 1, do: ['high', 9] },
  { n: 'Kurgala', k: 'wbsf', f: .8, sw: 1.55, gala: 1, bird: 8, do: ['stand', 6], h: 'Berta auf Kur: Baue auf ihr auf!' },
], [
  { n: 'Erste Böe', k: 'wwb', f: .5, sw: 1.55, wind: 1, do: ['high', 6], h: 'Achtung, Windstösse! Halte mit Stupsen dagegen.' },
  { n: 'Klebi klebt', k: 'wcc', f: .7, sw: 1.55, wind: 1, do: ['high', 9], h: 'Neu: Klebi klebt am Wopple unter ihm fest.' },
  { n: 'Rückenwind', k: 'wwii', f: .4, sw: 1.6, wind: 1, pie: 6, do: ['pies', 3], h: 'Neu: Bibber hat Höhenangst. Hol ihn früh, dann steht er unten.' },
  { n: 'Wandergruppe', k: 'wksf', f: .2, sw: 1.6, do: ['exact', 5], h: 'Die Wandergruppe hat Pause und will lachen.' },
  { n: 'Hüttenlicht', k: 'wbci', f: .6, sw: 1.55, wind: 1, dark: 1, do: ['perfect', 3] },
  { n: 'Schmaler Grat', k: 'wcf', f: .5, sw: 1.6, wind: 1, base: 'barrel', do: ['clean', 0] },
  { n: 'Die Dohlen', k: 'wbki', f: .5, sw: 1.65, wind: 1, bird: 5, do: ['birds', 4], h: 'Dohlen und Wind: Behalte die Mitte im Auge.' },
  { n: 'Klebeturm', k: 'wccsi', f: .9, sw: 1.6, do: ['high', 11], h: 'Kein Wind heute. Wie hoch kommst du?' },
  { n: 'Föhnsturm', k: 'wkcf', f: .3, sw: 1.65, wind: 1.6, do: ['finale', 5], h: 'Der Föhn bläst stärker. Wenigstens lachen alle.' },
  { n: 'Gipfelgala', k: 'wbcsif', f: .55, sw: 1.65, wind: 1.2, gala: 1, do: ['berta', 1] },
], [
  { n: 'Leinen los', k: 'wbkf', f: .35, sw: 1.65, sea: 1, do: ['big', 5], h: 'Das Podest schwankt mit dem Schiff.' },
  { n: 'Schnarch an Bord', k: 'wwz', f: .45, sw: 1.6, sea: 1, do: ['high', 7], h: 'Neu: Schnarch schläft ein und kippt. Stups ihn wach!' },
  { n: 'Möwenalarm', k: 'wbci', f: .5, sw: 1.65, sea: 1, bird: 5, do: ['birds', 4] },
  { n: 'Tortenschlacht', k: 'wkkf', f: .15, sw: 1.65, sea: 1, pie: 3.500, do: ['pies', 5], h: 'Die Kombüse wirft mit Torten. Fang so viele ab, wie du kannst!' },
  { n: 'Nachtfahrt', k: 'wczi', f: .6, sw: 1.6, sea: 1, dark: 1, do: ['perfect', 4] },
  { n: 'Enge Kajüte', k: 'wcf', f: .5, sw: 1.65, sea: 1, base: 'barrel', do: ['clean', 0] },
  { n: 'Matrosenball', k: 'wkuu', f: .1, sw: 1.7, base: 'ball', do: ['big', 6], h: 'Neu: Kuller ist kugelrund. Auf ihm steht keiner gut, hol ihn spät!' },
  { n: 'Steife Brise', k: 'wbcsu', f: .6, sw: 1.7, sea: 1, wind: 1, do: ['high', 9] },
  { n: 'Kapitänsdinner', k: 'wbcu', f: 1, sw: 1.65, sea: 1, strict: 1, do: ['stand', 7], h: 'Am Kapitänstisch wird nicht gelacht.' },
  { n: 'Hafengala', k: 'wkbzuf', f: .3, sw: 1.7, sea: 1, pie: 7, gala: 1, do: ['berta', 1] },
], [
  { n: 'Premiere', k: 'wbsi', f: 1, sw: 1.7, strict: 1, do: ['stand', 8], h: 'Grosswoppel will Perfektion. Jede Panne kostet Staunen!' },
  { n: 'Kritikerabend', k: 'wbcu', f: 1, sw: 1.7, strict: 1, dark: 1, do: ['perfect', 4] },
  { n: 'Volkstheater', k: 'wkyy', f: .1, sw: 1.75, pie: 6, do: ['big', 7], h: 'Neu: Zappel zappelt den ganzen Turm durch. Ein Stups beruhigt ihn.' },
  { n: 'Dachterrasse', k: 'wbcsy', f: .7, sw: 1.75, wind: 1.200, base: 'barrel', do: ['high', 9] },
  { n: 'Taubenplage', k: 'wbcy', f: 1, sw: 1.75, strict: 1, bird: 3.800, do: ['birds', 6] },
  { n: 'Tortenkrieg', k: 'wkcyu', f: .25, sw: 1.8, base: 'ball', pie: 3.200, do: ['pies', 6] },
  { n: 'Turmrekord', k: 'bccsy', f: 1, sw: 1.75, t: 60, do: ['high', 13], h: 'Heute zählt nur die Höhe. Du hast eine Minute.' },
  { n: 'Stromausfall', k: 'wczyf', f: .6, sw: 1.75, dark: 1, bird: 6, do: ['clean', 0] },
  { n: 'Generalprobe', k: 'wkbsczfiuy', f: .5, sw: 1.8, wind: 1, bird: 8, pie: 8, do: ['finale', 7], h: 'Alles auf einmal. Viel Glück!' },
  { n: 'Die grosse Gala', k: 'wkbsczfiuy', f: .55, sw: 1.8, wind: 1, pie: 9, gala: 1, do: ['berta', 1], h: 'Das letzte Zelt der Tournee. Berta zählt auf dich!' },
]];
const GOALS = [[20,35],[20,40],[30,65],[10,75],[60,85],[55,55],[55,80],[55,55],[25,95],[100,160],[85,40],[100,50],[80,70],[40,0],[85,80],[80,65],[50,0],[95,95],[115,45],[170,65],[90,90],[120,60],[100,100],[35,100],[105,75],[110,105],[120,120],[165,25],[90,135],[230,225],[120,150],[100,115],[130,105],[55,200],[140,120],[130,110],[15,100],[170,120],[100,0],[205,320],[145,0],[100,0],[25,150],[200,130],[125,0],[90,185],[400,0],[230,150],[220,190],[345,295]];
const LEVELS = PLAN.flatMap((list, r) => list.map((l, i) => ({ ...TOWNS[r], ...l, r, i, kinds: [...l.k].map(c => WHO[c]), swing: l.sw, gS: (GOALS[r * 10 + i] || [50])[0], gL: (GOALS[r * 10 + i] || [0, 50])[1], time: l.t || (l.gala ? 60 : 45) })));
const UPS = [
  { id: 'tent', name: 'Grösseres Zelt', note: 'mehr Zuschauer, mehr Eintritt', cost: [30, 80, 170, 330, 650, 1200] },
  { id: 'calm', name: 'Ruhige Musik', note: 'der Turm steht ruhiger', cost: [40, 100, 210, 390, 720, 1300] },
  { id: 'glit', name: 'Glitzerkostüme', note: 'mehr Staunen', cost: [35, 90, 190, 360, 690, 1250] },
  { id: 'nana', name: 'Bananenschalen', note: 'mehr Lacher beim Umfallen', cost: [35, 90, 190, 360, 690, 1250] },
];
// lessons for a single artist: he wobbles less and shows more
const LESSON = [40, 90, 190, 360, 680];
// after the five lessons comes the master class: it has no end, and every step makes the artist worth a tenth more on the free stage
const lessonCost = n => n < LESSON.length ? LESSON[n] : 700 + 150 * (n - LESSON.length), master = n => Math.max(0, (n | 0) - LESSON.length), worth = (kind, n) => KINDS[kind].v * (1 + .1 * master(n));
const SEATS = [20, 30, 44, 62, 84, 110, 140];
// reputation: who fills the tent at the first try is asked for more in the next show (and paid better); after a failed show the crowd asks for less.
// It only counts for a show that has no star yet, so hunting for the third star is always done with the plain goals.
const FAME = { min: -4, top: [1, 3, 5, 6, 7], step: .08 };
const asked = (l, rep) => { rep = Math.max(FAME.min, Math.min(FAME.top[l.r], rep)); const g = v => v ? Math.max(5, Math.round(v * (1 + FAME.step * rep) / 5) * 5) : 0; return { ...l, rep, gS: g(l.gS), gL: g(l.gL), price: l.price * (1 + .05 * Math.max(0, rep)) }; };
const fame = (l, rep, stars) => Math.max(FAME.min, Math.min(FAME.top[l.r], Math.min(FAME.top[l.r], rep) + (stars > 1 ? 1 : stars ? 0 : -2)));
// the record tent, open once the last gala is done
const MODES = {
  endless: { mode: 'endless', reg: 'rekord', name: 'Endlos-Gala', r: 5, i: 0, price: 2.5, hue: [348, 56, 56], gala: 1, k: '', kinds: ['wopp', 'wopp', 'kicher', 'brumm', 'stelz', 'klebi', 'schnarch', 'flutsch', 'bibber', 'kuller', 'zappel'], swing: 1.55, time: 45, f: .5, gS: 1, gL: 1, do: ['high', 99] },
  free: { mode: 'free', reg: 'rekord', name: 'Freie Manege', r: 5, i: 1, price: 2.5, hue: [348, 56, 56], gala: 1, k: '', kinds: ['wopp'], swing: 1.45, time: 45, f: .5, gS: 1, gL: 1, do: ['high', 99] },
};
if (typeof module !== 'undefined') module.exports = { KINDS, TOWNS, LEVELS, UPS, SEATS, LESSON, lessonCost, master, worth, GOALS, MODES, FAME, asked, fame };
