'use strict';
/* Kritzelritter: everything there is to meet, learn and find. Only data, the rules are in logic.js. */
const World = (() => {
  // Stroke techniques. dmg: damage, pierce: share of armour ignored, crack: extra damage to armour and shield, imp: shakes the stance
  const TECH = {
    stich: { n: 'Stich', shape: 'Gerade Linie', d: 'Geht fast ungebremst durch jede Rüstung', dmg: 1, pierce: .75, path: 'M8 40L40 10' },
    bogen: { n: 'Bogenhieb', shape: 'Runder Bogen', d: 'Kommt um den Schild herum und trifft etwas härter', dmg: 1.18, path: 'M8 38Q12 8 42 14' },
    haken: { n: 'Haken', shape: 'Eine scharfe Ecke', d: 'Alles nach der Ecke trifft viel härter', dmg: 1, after: 1.7, path: 'M10 10L38 16L18 42' },
    blitz: { n: 'Blitzhieb', shape: 'Zwei Ecken, wie ein Z', d: 'Lähmt: Seine Hiebe sind in dieser Runde nur halb so stark', dmg: 1.05, weak: .5, path: 'M10 10H38L12 40H42' },
    saege: { n: 'Säge', shape: 'Zickzack', d: 'Reisst Rüstung und Schild in Stücke', dmg: .9, crack: 3, path: 'M6 34L14 14L22 34L30 14L38 34L45 16' },
    wirbel: { n: 'Wirbel', shape: 'Ein Kreis', d: 'Bringt ihn schwer ins Wanken, er fällt leichter um', dmg: 1, imp: 2.6, path: 'M36 14A16 16 0 1 0 41 26' },
    schlange: { n: 'Schlange', shape: 'S-Kurve', d: 'Schlüpft einmal pro Strich an Schild oder Klinge vorbei', dmg: 1, slip: 1, path: 'M34 6C6 8 10 22 25 25S44 42 14 45' },
    acht: { n: 'Achter', shape: 'Eine liegende oder stehende 8', d: 'Macht schwindlig: Nächste Runde steht er ohne Deckung da', dmg: .95, dizzy: 1, path: 'M25 25C8 8 8 42 25 25S42 8 25 25' },
    kreisel: { n: 'Kreisel', shape: 'Spirale mit zwei Umdrehungen', d: 'Jede Umdrehung schneidet nochmals', dmg: 1.6, imp: 1.5, path: 'M25 25c3-4 8 0 6 5s-12 6-14-2 4-17 14-16 16 12 11 22-16 13-24 10' },
    herz: { n: 'Herzhieb', shape: 'Ein Herz', d: 'Er ist verzaubert: greift diese Runde nicht an, und du erholst dich etwas', dmg: .5, charm: 1, path: 'M25 42C2 26 9 9 18 9q5 0 7 6 2-6 7-6c9 0 16 17-7 33z' },
    stern: { n: 'Sternschlag', shape: 'Ein Stern in einem Zug', d: 'Jeder getroffene Körperteil zählt wie eine Lücke', dmg: 1.05, all: 1, path: 'M25 5L36 42L6 18H44L14 42Z' },
  };
  const LEARN = ['haken', 'blitz', 'saege', 'wirbel', 'schlange', 'acht', 'kreisel', 'herz', 'stern'];

  const TYPES = {
    rauf: { n: 'Raufbold', tip: 'Schau auf seine Deckung und triff die goldenen Lücken.', lp: 1, dmg: 1, ap: 1 },
    huene: { n: 'Hüne', tip: 'Gross und zäh. Er fällt nur schwer um.', lp: 1.3, dmg: 1.1, ap: .9, k: 1.13, stand: 1.6 },
    waechter: { n: 'Wächter', tip: 'Sein Schild ist riesig. Zeichne weit aussen herum.', lp: .95, dmg: .9, ap: 1, big: 1.25 },
    panzer: { n: 'Panzer', tip: 'Viel Rüstung. Ein Stich geht durch, eine Säge reisst sie ab.', lp: .8, dmg: 1, ap: 2.3 },
    fechter: { n: 'Fechter', tip: 'Schlägt öfter zu. Kreuze mehrere rote Linien.', lp: .9, dmg: 1.05, ap: .8, more: 1 },
    flink: { n: 'Flinker', tip: 'Wechselt seine Deckung mitten im Zug. Warte kurz ab.', lp: .72, dmg: .95, ap: .8, swap: 1 },
  };

  // Each land brings one new idea. guards: the new ones, gaps: golden gaps per round, news: shown on arrival
  const LANDS = [
    { n: 'Heuhofen', theme: 'hof', guards: ['hoch', 'tief'], gaps: [1, 2], types: ['rauf', 'rauf', 'huene'], folk: ['vom Stall', 'Heugabel', 'Kuhglocke', 'Mistkäfer', 'Strohkopf', 'vom Hof', 'Melkstuhl', 'Dreschflegel'], news: 'Hier lernst du das Handwerk: Achte auf die Deckung.' },
    { n: 'Pfannental', theme: 'mill', guards: ['mitte', 'zurueck'], gaps: [1, 2], types: ['rauf', 'waechter', 'huene'], folk: ['Suppenkelle', 'Käsebart', 'Mehlsack', 'Rührlöffel', 'Bratwurst', 'vom Herd', 'Pfefferkorn', 'Zwiebelhaupt'], news: 'Neu: Der Schild steht vorn in der Mitte. Zeichne aussen herum.' },
    { n: 'Rostwald', theme: 'wood', guards: ['quer', 'dach'], gaps: [2, 2], types: ['rauf', 'panzer', 'waechter'], folk: ['Rostnagel', 'Quietschknie', 'der Schiefe', 'Holzbein', 'Eichelmann', 'Moosbart', 'Schraubenlos', 'Astloch'], news: 'Neu: Klingen über dem Kopf. Auch eine Klinge stoppt deinen Strich.' },
    { n: 'Klirrstadt', theme: 'dorf', guards: ['lot', 'kreuz'], gaps: [2, 2], types: ['rauf', 'panzer', 'fechter', 'waechter'], folk: ['Klirrhemd', 'Blechdose', 'vom Markt', 'Taschenloch', 'Schellenklang', 'Glockenschlag', 'Hinkebein', 'Kupferkopf'], news: 'Neu: Manche Gegner schlagen zweimal pro Runde zu.' },
    { n: 'Wackelmoor', theme: 'moor', guards: ['ducken'], gaps: [2, 3], drift: 1, types: ['rauf', 'flink', 'huene', 'fechter'], folk: ['Wackelzahn', 'Schlammfuss', 'Froschkönig', 'Sumpfnase', 'vom Schilf', 'Krötenbein', 'Gummistiefel', 'Nebelhorn'], news: 'Neu: Die Lücken wandern. Triff sie im richtigen Moment.' },
    { n: 'Donnerpass', theme: 'peaks', guards: ['sprung'], gaps: [2, 3], feint: 1, types: ['rauf', 'fechter', 'flink', 'panzer'], folk: ['Donnerfaust', 'Blitzklinge', 'vom Pass', 'Steinschlag', 'Echo', 'Gipfelstürmer', 'Lawine', 'Geissbock'], news: 'Neu: Finten. Die rote Linie kann sich einmal ändern.' },
    { n: 'Eisenzahn', theme: 'iron', guards: ['igel'], gaps: [2, 3], swap: 1, types: ['panzer', 'waechter', 'fechter', 'huene'], folk: ['Eisenlocke', 'Hammerzeh', 'Ambosskopf', 'Funkenflug', 'Russnase', 'Zangengriff', 'Glühwein', 'Nagelprobe'], news: 'Neu: Hier wechseln alle einmal die Deckung.' },
    { n: 'Nebelfurt', theme: 'fog', guards: [], gaps: [3, 3], fog: 1, types: ['flink', 'waechter', 'fechter', 'rauf'], folk: ['Grauzahn', 'der Blasse', 'Halbschatten', 'Flüsterer', 'Buhu', 'Kerzenstumpf', 'Schleier', 'der Vergessene'], news: 'Neu: Nebel. Merk dir die Lücken, sie verschwinden rasch.' },
    { n: 'Dornenburg', theme: 'thorn', guards: [], gaps: [3, 3], spikes: 1, types: ['panzer', 'huene', 'fechter', 'waechter'], folk: ['Stachelbart', 'Rosenkohl', 'Distelkopf', 'Igelhaut', 'Dornenreich', 'Kratzbürste', 'Nesselhemd', 'Brombeer'], news: 'Neu: Stachelkugeln. Berührst du sie, tut es dir weh.' },
    { n: 'Frostkamm', theme: 'frost', guards: [], gaps: [3, 3], swap: 1, cold: 1, types: ['huene', 'waechter', 'panzer', 'flink'], folk: ['Eiszapfen', 'Schneeschuh', 'Zitterzahn', 'Pelzkragen', 'Frostbeule', 'Schlittenhund', 'Wollmütze', 'Gletscherzunge'], news: 'Neu: Kalte Finger. Du hast hier eine halbe Sekunde weniger.' },
    { n: 'Drachenfels', theme: 'dragon', guards: [], gaps: [3, 4], spikes: 1, feint: 1, types: ['fechter', 'panzer', 'huene', 'flink'], folk: ['Drachenzahn', 'Feuerspucke', 'Schuppenkleid', 'Brandblase', 'Glutauge', 'Funkenbart', 'Lavakuchen', 'Rauchzeichen'], news: 'Neu: Bis zu vier Lücken, dazu Stachelkugeln und Finten.' },
    { n: 'Königsstadt', theme: 'koenig', guards: [], gaps: [3, 4], drift: 1, feint: 1, swap: 1, types: ['fechter', 'panzer', 'waechter', 'huene', 'flink'], folk: ['von Goldstein', 'der Edle', 'Thronfolger', 'von und zu', 'Samtkragen', 'Hofnarr', 'Kronjuwel', 'der Feine'], news: 'Hier kommt alles zusammen. Am Ende wartet der König.' },
  ];
  const MEN = ['Hugo', 'Ottokar', 'Walter', 'Fridolin', 'Lothar', 'Balduin', 'Beat', 'Urs', 'Reto', 'Gallus', 'Leopold', 'Kaspar', 'Melchior', 'Ruedi', 'Sepp', 'Anselm'], WOMEN = ['Brunhild', 'Adelheid', 'Gisela', 'Mechthild', 'Hilda', 'Rosalinde', 'Vreni', 'Kunigunde', 'Ursina', 'Trudi', 'Walburga', 'Edeltraut'];
  const QUIPS = ['Ich hab extra gefrühstückt!', 'Mein Schild ist frisch poliert.', 'Zeichnest du immer so krumm?', 'Pass auf meine Frisur auf!', 'Ich übe seit gestern.', 'Meine Mutter schaut zu.', 'Das kitzelt höchstens.', 'Heute lieber nicht ins Gesicht.', 'Wer verliert, putzt den Stall.', 'Ich seh dich doppelt. Egal.', 'Schnell, mein Eintopf wird kalt.', 'Mein Schwert hat auch einen Namen: Bernd.', 'Hast du ein Pflaster dabei?', 'Ich bin nur wegen der Musik hier.', 'Das ist mein letzter sauberer Kittel!', 'Links antäuschen, rechts umfallen.'];

  // Hand-made opponents. stage: [name, quip, type, weapon, look, extra]
  const L = (coat, hair, o) => ({ coat, hair, ...o });
  const HAND = {
    0: ['Beat vom Stall', 'Ich hab noch nie gekämpft. Du?', 'rauf', 'gabel', L([84, 34, 46], [40, 62, 54], { style: 'wild', brow: 0 }), { bare: 1 }],
    1: ['Trudi Kuhglocke', 'Bimmel, bimmel, bumm!', 'rauf', 'keule', L([22, 60, 54], [44, 66, 58], { style: 'braid', brow: 0, emblem: 'herz' })],
    5: ['Meister Reto', 'Mach mal eine Ecke in deinen Strich.', 'rauf', 1, L([0, 52, 50], [28, 60, 34], { style: 'short', brow: 2, emblem: 'stern' })],
    11: ['Grossbauer Gustav', 'Runter von meinem Acker!', 'huene', 'gabel', L([120, 40, 34], [20, 60, 34], { beard: 'full', brow: 2, emblem: 'herz' })],
    12: ['Koch Ueli', 'Heute gibt es Knappe am Spiess!', 'rauf', 'pfanne', L([38, 24, 88], [20, 46, 28], { beard: 'stache', brow: 1, emblem: 'herz' }), { helm: 1 }],
    17: ['Meisterin Hilda', 'Ich zähl bis drei. Eins, drei!', 'rauf', 'keule', L([286, 30, 46], [44, 70, 60], { style: 'braid', brow: 2, emblem: 'stern' })],
    23: ['Küchenchefin Berta', 'Wer hat von der Suppe genascht?', 'waechter', 'pfanne', L([0, 0, 92], [12, 60, 36], { style: 'long', brow: 2, emblem: 'krone' }), { helm: 1 }],
    24: ['Rosti der Rostige', 'Quietsch! Das ist nur das Knie.', 'panzer', 1, L([22, 58, 52], [16, 66, 44], { beard: 'full', brow: 1, emblem: 'blitz' })],
    29: ['Meister Gerold', 'Mein Bart war schon Ritter.', 'rauf', 'axt', L([146, 34, 34], [30, 8, 72], { beard: 'long', brow: 2, emblem: 'krone' })],
    35: ['Der Rostige Riese', 'Knarz.', 'huene', 'axt', L([18, 62, 40], [16, 40, 30], { beard: 'full', brow: 2, emblem: 'blitz' }), { ap: 1.6, lp: .85 }],
    36: ['Benno Blech', 'Alles echtes Blech, gäll!', 'panzer', 2, L([200, 46, 48], [24, 50, 26], { beard: 'stache', brow: 0, emblem: 'herz' })],
    41: ['Meister Kuno', 'Klirr, klirr. Hörst du das?', 'fechter', 2, L([48, 66, 50], [22, 40, 22], { beard: 'full', brow: 2, emblem: 'stern' })],
    47: ['Bürgermeister Klotz', 'Das kostet eine Busse!', 'huene', 'keule', L([350, 48, 38], [18, 60, 32], { beard: 'stache', brow: 2, emblem: 'krone' })],
    48: ['Wendel Wackelzahn', 'Den Fahn hab ich felbft verloren.', 'rauf', 'keule', L([170, 42, 38], [34, 12, 82], { style: 'wild', brow: 1, emblem: 'herz', tooth: true })],
    53: ['Fräulein Flinkfuss', 'Schlängel dich mal vorbei!', 'flink', 2, L([330, 46, 56], [14, 70, 42], { style: 'long', brow: 1, emblem: 'blitz' })],
    59: ['Die Moorhexe Magda', 'Hihi, du steckst schon fest.', 'flink', 'keule', L([272, 34, 34], [96, 40, 44], { style: 'wild', brow: 2, emblem: 'stern', tooth: true }), { lp: 1.5 }],
    65: ['Meisterin Agnes', 'Komm nur. Ich hab Zeit.', 'fechter', 3, L([226, 40, 46], [24, 46, 24], { style: 'braid', brow: 2, emblem: 'herz' })],
    71: ['Donnergraf Dietrich', 'Hört ihr den Donner? Das bin ich.', 'huene', 'keule', L([220, 52, 40], [46, 60, 60], { beard: 'long', brow: 2, emblem: 'blitz' })],
    77: ['Meister Siegbert', 'Dreh dich, aber richtig.', 'panzer', 3, L([206, 30, 34], [30, 30, 30], { style: 'short', brow: 2, emblem: 'blitz' })],
    83: ['Baron von Beulen', 'Ich sammle Beulen. Eigene!', 'panzer', 'axt', L([350, 48, 38], [18, 60, 32], { beard: 'stache', brow: 2, emblem: 'krone' }), { lp: 1.5 }],
    89: ['Graf Granit', 'Ein Herz aus Stein? Zeichne mir eins.', 'rauf', 3, L([28, 20, 42], [30, 6, 56], { beard: 'full', brow: 2, emblem: 'herz' })],
    95: ['Die Schwarze Berta', 'Buh. Ich mach jetzt das Licht aus.', 'huene', 4, L([268, 18, 26], [0, 0, 18], { style: 'long', brow: 2, emblem: 'stern' })],
    101: ['Kunigunde Klinge', 'Greif nach den Sternen.', 'fechter', 4, L([190, 48, 34], [46, 60, 68], { style: 'long', brow: 1, emblem: 'stern' })],
    107: ['Dornenfürstin Rosa', 'Aua sagst du, ich sage Autsch.', 'fechter', 4, L([338, 56, 42], [130, 40, 30], { style: 'long', brow: 2, emblem: 'herz' }), { lp: 1.4 }],
    119: ['Der Eiskönig', 'Mir ist nie kalt. Hatschi.', 'waechter', 'axt', L([196, 46, 56], [200, 20, 90], { beard: 'long', brow: 2, emblem: 'krone' }), { lp: 1.3 }],
    125: ['Drachenritter Draco', 'Mein Drache hat heute frei. Noch.', 'panzer', 4, L([6, 70, 40], [18, 70, 44], { beard: 'full', brow: 2, emblem: 'blitz' })],
    131: ['Feuerdrache Fauch', 'Fauch.', 'huene', 0, L([8, 66, 44], [44, 70, 58], { brow: 2, dragon: true }), { lp: .95 }],
    143: ['König Kasimir', 'Wer mich besiegt, kriegt meinen Stuhl.', 'huene', 5, L([354, 58, 42], [40, 10, 86], { beard: 'long', brow: 1, emblem: 'krone' }), { helm: 5, more: 1 }],
  };

  /* Every boss plays by a rule of his own. n: name of the rule, d: what to do, time: extra seconds.
     The king borrows a rule from another boss every round. */
  // special fights on the journey: every land has some, so that no two evenings of duelling are alike
  const EVENTS = {
    bande: { n: 'Dreierbande', d: 'Drei Gegner nacheinander. Deine LP bleiben, wie sie sind.', lp: .5, dmg: .85, foes: 3 },
    eile: { n: 'Sanduhr', d: 'Besieg ihn in höchstens 6 Runden, sonst gewinnt er.', lp: .8, dmg: 1, rounds: 6 },
    glas: { n: 'Glasduell', d: 'Er hält wenig aus, aber jeder Treffer von ihm tut richtig weh. Pariere alles!', lp: .45, dmg: 2.1 },
    wucht: { n: 'Kraftprotz', d: 'Er schlägt wuchtig zu. Deine Parade hält nur am grünen Punkt ganz.', lp: .9, dmg: 1.15, heavy: .5 },
    trick: { n: 'Geborgter Trick', d: '', lp: .9, dmg: 1 },
  };
  const BOSS = {
    heu: { n: 'Heuballen', d: 'Heuballen stehen im Weg und stoppen deinen Strich. Einmal getroffen, sind sie weg.' },
    suppe: { n: 'Suppenpfützen', d: 'In der Suppe klebt dein Strich und braucht dreimal so viel Länge.' },
    riese: { n: 'Viel zu gross', d: 'Du kommst nur an die Beine. Triff sie, bis er kniet, dann ist der Kopf dran!' },
    verbot: { n: 'Verboten!', d: 'Jede Runde ist eine Strichform verboten. Wer sie zeichnet, zahlt Busse.' },
    spiegel: { n: 'Verhext', d: 'Jede zweite Runde sind links und rechts vertauscht.', time: .6 },
    blitz: { n: 'Gewitter', d: 'Wo es flackert, schlägt gleich der Blitz ein. Warte ab oder weich aus.', time: .4 },
    naht: { n: 'Dreifach gepanzert', d: 'Seine Rüstung hat eine glühende Naht. Fahr sie nach, dann platzt sie auf!', time: .5 },
    dunkel: { n: 'Finsternis', d: 'Merk dir alles gut. Danach leuchtet nur noch dein Finger.', time: .5 },
    ranken: { n: 'Dornenranken', d: 'Jede Runde wächst eine Ranke. Kreuzt du sie, sticht es, aber sie ist weg.' },
    eis: { n: 'Eisblöcke', d: 'Durch Eis kannst du nicht zeichnen. Zwei Striche zertrümmern einen Block.' },
    drache: { n: 'Der Drache', d: 'Flügel und Schwanz schützen ihn, sein Feuer folgt der roten Linie.', time: .3 },
    koenig: { n: 'Alles auf einmal', d: 'Jede Runde leiht er sich die Regel eines anderen Bosses.', time: .3 },
  };
  const BOSS_OF = ['heu', 'suppe', 'riese', 'verbot', 'spiegel', 'blitz', 'naht', 'dunkel', 'ranken', 'eis', 'drache', 'koenig'];

  // Two shapes in a row, also from one round to the next. dmg: factor for the second stroke
  const COMBO = {
    'bogen>stich': { n: 'Skorpion', d: 'Der Stich trifft 60% härter', dmg: 1.6 },
    'stich>bogen': { n: 'Fähnchen', d: 'Der Bogen trifft 35% härter und bringt Applaus', dmg: 1.35, cheer: 18 },
    'haken>wirbel': { n: 'Windmühle', d: 'Haut fast jeden um', dmg: 1.2, imp: 3 },
    'saege>stich': { n: 'Dosenöffner', d: 'Der Stich ignoriert die Rüstung', dmg: 1.45, pierce: 1 },
    'blitz>haken': { n: 'Donnerhaken', d: 'Trifft hart und lähmt weiter', dmg: 1.55, weak: .4 },
    'schlange>bogen': { n: 'Natternbiss', d: 'Trifft härter und heilt dich', dmg: 1.4, heal: .05 },
    'wirbel>acht': { n: 'Karussell', d: 'Er torkelt zwei Runden ohne Deckung', dmg: 1.2, dizzy: 3 },
    'kreisel>stich': { n: 'Korkenzieher', d: 'Bohrt sich tief hinein', dmg: 1.9, pierce: .9 },
    'herz>stern': { n: 'Sternstunde', d: 'Der Applaus ist sofort voll', dmg: 1.3, cheer: 100 },
    'stern>herz': { n: 'Feuerwerk', d: 'Jeder Treffer zählt doppelt', dmg: 2.4 },
  };

  /* Kinds of weapons: they share the forge level, but every one draws differently. */
  const ARMS = {
    schwert: { n: 'Schwert', at: 0, d: 'Ausgewogen, für jede Form gut', ink: 1, dmg: 1, imp: 1, sw: 33 },
    speer: { n: 'Speer', at: 18, d: 'Lange Striche. Gerade Stiche treffen 45% härter, runde etwas schwächer', ink: 1.3, dmg: .95, imp: .9, sw: 45, line: 1.45, bend: .85, t: ['Spitzer Stock', 'Rostspiess', 'Speer', 'Partisane', 'Flammenspeer', 'Königsspeer'] },
    axt: { n: 'Axt', at: 30, d: 'Kurze, wuchtige Striche. Zerlegt Schilde und haut Gegner um', ink: .74, dmg: 1.34, imp: 1.8, sw: 33, crack: 2.4, t: ['Holzbeil', 'Rostbeil', 'Streitaxt', 'Breitaxt', 'Flammenaxt', 'Königsaxt'] },
    stern: { n: 'Morgenstern', at: 42, d: 'Schwingt am Ende des Strichs von selbst noch ein Stück weiter', ink: .92, dmg: 1.08, imp: 1.35, sw: 33, swing: 34, t: ['Kastanie', 'Rostkugel', 'Morgenstern', 'Doppelstachel', 'Feuerkugel', 'Königsstern'] },
  };

  // The castle. v: gain per step
  const BURG = {
    kueche: { n: 'Küche', d: 'Mehr Lebenspunkte', c: 1, v: 3, u: '%' }, waffen: { n: 'Waffenkammer', d: 'Mehr Schaden', c: 1.15, v: 3, u: '%' }, hof: { n: 'Übungshof', d: 'Techniken wachsen schneller', c: .7, v: 15, u: '%' },
    schatz: { n: 'Schatzkammer', d: 'Zoll von Reisenden, bis zu 8 Stunden gesammelt', c: .9, v: 1, u: '' }, kapelle: { n: 'Kapelle', d: 'Einmal pro Kampf stehst du nach einem K. o. wieder auf', c: 1.3, v: 4, u: '% LP', base: 8 }, stall: { n: 'Stall', d: 'Ein schnelleres Pferd: mehr Zeit und Preisgeld beim Lanzenstechen', c: .6, v: 6, u: '%' },
  };
  /* Wild creatures. What you cut off is yours: parts maps the places on the body to materials. */
  /* at: from which fight on, power: life and strength against a normal rival, guard: his postures and the part each one needs */
  const BEASTS = {
    keiler: { n: 'Riesenkeiler', land: 0, at: 9, home: 46, lp: 1.5, dmg: 1.2, coat: [24, 36, 34], scrap: '#7a5232', snd: 'grunt', d: 'Er wühlt jede Nacht die Felder um. Triff eine Stelle mehrmals, dann fällt das Teil ab und gehört dir.', news: ['Etwas wühlt die Felder um!', 'Ein Riesenkeiler treibt sich in Heuhofen herum. Du findest die Jagd unter «Reise».'], tips: ['Triff eine Stelle mehrmals, dann fällt das Teil ab. Es gehört dir!', 'Hauer, Schwarte, Borsten, Hufe: alles lässt sich schmieden.'], guard: { senken: 'head', borsten: 'armF', baeumen: 'legB', bocken: '' }, parts: { head: 'hauer', torso: 'schwarte', armF: 'borsten', legF: 'huf', legB: 'huf' }, share: { head: .25, torso: .36, armF: .22, legF: .19, legB: .19 }, fresh: 'Frische Spuren im Feld!', bye: 'Beleidigt trottet er davon.', gone: 'schnaubt zufrieden und wühlt weiter' },
    greif: { n: 'Greif', land: 1, at: 21, home: 41, lp: 1.35, dmg: 1.15, coat: [40, 54, 62], scrap: '#d8b27a', snd: 'screech', fly: 1, d: 'Er nistet auf der Windmühle und klaut jede Nacht eine Pfanne. Achtung, er fliegt: Dann wandern die Lücken.', news: ['Wer klaut hier die Pfannen?', 'Auf der Windmühle von Pfannental nistet ein Greif. Du findest die Jagd unter «Reise».'], tips: ['Fliegt er hoch, wandern die goldenen Lücken. Ziele dorthin, wo sie gerade sind!', 'Schnabel, Flaum, Federn, Krallen: daraus wird das Greifen-Set.'], guard: { schirm: 'armF', haube: 'armF', flug: 'armF', hacken: 'head', krallen: 'legB' }, parts: { head: 'schnabel', torso: 'flaum', armF: 'feder', legF: 'kralle', legB: 'kralle' }, share: { head: .25, torso: .36, armF: .24, legF: .19, legB: .19 }, fresh: 'Schon wieder fehlt eine Pfanne!', bye: 'Beleidigt flattert er davon.', gone: 'kreischt zufrieden und klaut die nächste Pfanne' },
  };
  const MATS = { hauer: { n: 'Hauer', off: 'Hauer ab!' }, schwarte: { n: 'Schwarte', pl: 'Schwarten', off: 'Schwarte ab!' }, borsten: { n: 'Borstenbüschel', off: 'Borsten ab!' }, huf: { n: 'Huf', pl: 'Hufe', off: 'Huf ab!' },
    schnabel: { n: 'Schnabel', pl: 'Schnäbel', off: 'Schnabel ab!' }, flaum: { n: 'Flaumbüschel', off: 'Gerupft!' }, feder: { n: 'Feder', pl: 'Federn', off: 'Federn ab!' }, kralle: { n: 'Kralle', pl: 'Krallen', off: 'Kralle ab!' } };
  // Armour made from their parts. It is worn over the normal gear: more protection, an ability, and a rune drawn by hand.
  const TROPHY = {
    keiler: { n: 'Keiler-Set', two: '+10% Lebenspunkte', four: 'Sturmangriff: Du rennst deinen Gegner zu Beginn über den Haufen, Bosse wanken', p: { helm: { n: 'Hauerhelm', a: 'den Hauerhelm', m: 'hauer' }, brust: { n: 'Schwartenpanzer', a: 'den Schwartenpanzer', m: 'schwarte' }, arme: { n: 'Borstenstulpen', a: 'die Borstenstulpen', m: 'borsten' }, beine: { n: 'Huftreter', a: 'die Huftreter', m: 'huf' } } },
    greif: { n: 'Greifen-Set', two: '+15% Applaus', four: 'Rückenwind: Dein erster Strich jeder Runde gleitet einmal an Schild oder Klinge vorbei', p: { helm: { n: 'Schnabelhelm', a: 'den Schnabelhelm', m: 'schnabel' }, brust: { n: 'Daunenpanzer', a: 'den Daunenpanzer', m: 'flaum' }, arme: { n: 'Flügelstulpen', a: 'die Flügelstulpen', m: 'feder' }, beine: { n: 'Krallentreter', a: 'die Krallentreter', m: 'kralle' } } },
  };

  // riders at the joust, one for each land
  const RIDERS = ['Heiri auf Heu', 'Frieda Fondue', 'Tannenzapfen-Toni', 'Sir Scheppert', 'Molch von Moor', 'Gewitter-Gritli', 'Ritter Rauch', 'Der Neblige', 'Rosenritter Ralf', 'Schneeritterin Selma', 'Funken-Fritz', 'Prinz Protz'];

  // the goals behind the second and third star
  const TASKS = {
    heil: ['Kein Körperteil lahm', 0], halb: ['Behalte die Hälfte deiner LP', 0], schnell: ['Gewinne in höchstens {n} Runden', 0], sauber: ['Höchstens {n}-mal geblockt', 0],
    parade: ['{n} Paraden', 1], luecke: ['{n} Lücken treffen', 1], perfekt: ['{n} perfekte Runden', 1], umwerfen: ['Wirf ihn einmal um', 1], vielfalt: ['{n} verschiedene Techniken', 1], tech: ['{n}-mal mit {t} treffen', 1],
  };
  const GEMS = {
    rubin: { n: 'Rubin', c: '#cf3f4a', d: 'Schaden', u: '%', v: [6, 10, 16, 25, 40] }, smaragd: { n: 'Smaragd', c: '#3f9a5b', d: 'Lebenspunkte', u: '%', v: [7, 12, 19, 29, 45] }, saphir: { n: 'Saphir', c: '#3d66ad', d: 'Strichlänge', u: '', v: [6, 10, 15, 22, 32] },
    diamant: { n: 'Diamant', c: '#bfe3ee', d: 'Schaden in Lücken', u: '%', v: [10, 17, 27, 40, 60] }, bernstein: { n: 'Bernstein', c: '#e09a2b', d: 'mehr Zeit', u: ' s', v: [.1, .2, .3, .45, .7] }, topas: { n: 'Topas', c: '#f0cf4a', d: 'Preisgeld', u: '%', v: [8, 14, 22, 34, 50] },
    granat: { n: 'Granat', c: '#8f2f4e', d: 'Haken und Blitzhieb', u: '%', v: [14, 24, 38, 58, 90], t: ['haken', 'blitz'] }, jade: { n: 'Jade', c: '#6fb58d', d: 'Bogenhieb und Schlange', u: '%', v: [14, 24, 38, 58, 90], t: ['bogen', 'schlange'] }, onyx: { n: 'Onyx', c: '#4b4658', d: 'Stich und Säge', u: '%', v: [14, 24, 38, 58, 90], t: ['stich', 'saege'] }, quarz: { n: 'Rosenquarz', c: '#e79ab4', d: 'Wirbel, Kreisel, Achter', u: '%', v: [14, 24, 38, 58, 90], t: ['wirbel', 'kreisel', 'acht'] },
    perle: { n: 'Perle', c: '#efe6ee', d: 'der LP pro Parade geheilt', u: '%', v: [1, 1.7, 2.6, 4, 6] }, opal: { n: 'Opal', c: '#9a7fd0', d: 'Applaus', u: '%', v: [12, 20, 32, 50, 75] },
  };
  const RARE = ['gewöhnlich', 'selten', 'episch', 'legendär', 'königlich'], RARE_C = ['#9a8a7c', '#3d7fc0', '#8a4fb8', '#d9822b', '#c0392f'];

  // blessings in the tower: one of three after every floor
  const BOONS = {
    kraft: ['Bärentee', '+25% Schaden'], strich: ['Langer Pinsel', '+22 Strichlänge'], heilen: ['Hühnersuppe', 'Heilt 45% deiner LP'], zeit: ['Sanduhr', '+0,5 Sekunden'], luecke: ['Adlerauge', 'Lücken treffen 35% härter'], konter: ['Spiegelschild', 'Jede Parade macht ihm Schaden'], slip: ['Ölkännchen', 'Der erste Block pro Runde gleitet ab'], mehr: ['Guckloch', 'Eine Lücke mehr pro Runde'], applaus: ['Fanclub', 'Applaus füllt sich doppelt so schnell'], mark: ['Rostwasser', 'Rüstung und Schild halten nur halb so viel'], saug: ['Blutwurst', '6% deines Schadens heilen dich'], stand: ['Bleischuhe', 'Du fällst viel seltener um'], ecke: ['Winkelmass', 'Haken und Blitzhieb +60%'], rund: ['Zirkel', 'Bogen, Wirbel und Kreisel +50%'], schutz: ['Dicker Mantel', 'Du nimmst 18% weniger Schaden'], gold: ['Klingelbeutel', '+50% Gold in diesem Lauf'],
  };
  const QUESTS = { luecke: ['Triff {n} Lücken', 24], parade: ['Schaffe {n} Paraden', 12], perfekt: ['Schaffe {n} perfekte Runden', 8], umwerfen: ['Wirf {n} Gegner um', 5], sieg: ['Gewinne {n} Kämpfe', 5], teile: ['Mach {n} Körperteile lahm', 8], jubel: ['Löse {n}-mal Jubel aus', 3], tech: ['Triff {n}-mal mit {t}', 10] };
  const RANKS = ['Kleiner Knappe', 'Knappe', 'Oberknappe', 'Knappenmeister', 'Junker', 'Ritter', 'Turnierritter', 'Bannerritter', 'Burgritter', 'Goldritter', 'Kronritter', 'Drachenritter', 'König'];
  return { EVENTS, BEASTS, MATS, TROPHY, BOSS, BOSS_OF, COMBO, ARMS, BURG, RIDERS, TECH, LEARN, TYPES, LANDS, MEN, WOMEN, QUIPS, HAND, TASKS, GEMS, RARE, RARE_C, BOONS, QUESTS, RANKS };
})();
if (typeof module !== 'undefined') module.exports = World;
