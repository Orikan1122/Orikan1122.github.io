'use strict';
/* Wopplezirkus: every word of the game, in German and English. German names and hints of the shows live in levels.js. */
const Text = (() => {
  const de = {
    title: 'Wopplezirkus', tagline: 'Alles wackelt. Und wenn’s umfällt, wird gelacht.', other: 'EN', otherLong: 'Switch to English', load: 'Das Zelt wird aufgebaut …',
    prev: 'Vorige Stadt', next: 'Nächste Stadt', shows: 'Vorstellungen', play: 'Manege frei!', wagon: 'Zirkuswagen', home: 'Zur Tournee', wonder: 'Staunen', laughs: 'Lachen', then: 'danach', hop: 'Hopp!', soundOn: 'Ton an', soundOff: 'Ton aus',
    swap: 'Mit dem Nächsten tauschen', short: 'Wagen', tabUps: 'Zirkus', tabArt: 'Artisten', lesson: 'Training: wackelt weniger, zeigt mehr.', hard: 'schwierig, bringt mehr Staunen', unknown: n => n === 1 ? 'Einen Artisten kennst du noch nicht.' : `${n} Artisten kennst du noch nicht.`, train: n => `${n} trainieren`,
    tent: 'Rekordzelt', endless: 'Endlos-Gala', free: 'Freie Manege', tentShut: 'Spiele zuerst die letzte Gala in Grosswoppel.', endlessWhat: 'Erfülle Wünsche und gewinne Zeit.', freeWhat: 'Wähle deine Artisten und baue so hoch wie möglich.',
    recEndless: (n, p) => n ? `Rekord: Etappe ${n}, ${p} Punkte` : 'Noch kein Rekord', recFree: (h, p) => h ? `Rekord: ${h} hoch, ${p} Punkte` : 'Noch kein Rekord', stageNo: n => n ? `Etappe ${n}` : 'neu', highNo: n => n ? `${n} hoch` : 'neu', toTent: 'Zum Rekordzelt',
    tipEndless: 'Erfülle den Wunsch des Publikums, dann gibt es mehr Zeit.', tipFree: 'Keine Uhr, aber nach drei Abstürzen ist Schluss.', wish: (n, w) => `Etappe ${n}: Das Publikum will ${w === 'S' ? 'staunen' : 'lachen'}`, now: (n, w) => `Etappe ${n}: Jetzt ${w === 'S' ? 'staunen' : 'lachen'}!`, news: { wind: 'Es zieht!', bird: 'Vögel kommen!', pie: 'Torten fliegen!', dark: 'Licht aus!' },
    height: 'Höhe', points: 'Punkte', pts: n => `${n} Punkte`, valueLine: 'Stockwerk × Wert ergibt Punkte', heartsLeft: n => n > 1 ? `Noch ${n} Versuche` : n ? 'Noch ein Versuch!' : 'Schluss!', hearts: n => `${n} Versuche übrig`, record: 'Neuer Rekord!', stages: 'Etappe', oldRec: n => `Rekord ${n}`, solo: n => `Solo-Rekord ${n}`,
    back: 'Zurück', teamH: 'Wer tritt auf?', teamWhy: 'Tippe an, wer mitmachen darf. Der Wert mal das Stockwerk ergibt die Punkte.', allOf: 'Alle', none: 'Keine', build: 'Turm bauen!', others: 'Andere', endRun: 'Aufhören?', endRunWhy: 'Dein Ergebnis bis hier zählt.', finishRun: 'Aufhören',
    noLaughs: 'Lachen verboten', banned: 'verboten', locked: 'Noch gesperrt', lockedHow: town => `Hol zuerst einen Stern in ${town}.`, showLabel: (k, n, s) => `${k}. ${n}, ${s === null ? 'noch gesperrt' : s + ' von 3 Sternen'}`, starsOf: n => `${n} von 3 Sternen`,
    perfect: 'Perfekt!', high: n => n + ' hoch!', missed: p => 'Daneben! +' + p, oops: 'Hoppla!', boo: 'Buuh! Weniger Staunen', crash: (p, fin) => `${fin ? 'Finale! ' : ''}+${p} Lacher`, stale: 'Den Witz kennen sie schon', ha: ['Ha!', 'Hihi!', 'Haha!', 'Hoho!'],
    gustR: 'Windstoss nach rechts!', gustL: 'Windstoss nach links!', shoo: 'Husch!', yum: 'Mampf!', splat: 'Platsch!', huh: 'Hä?!', applause: 'Schlussapplaus!', finStrict: 'Finale! Stehen bleiben!', fin: 'Finale! Lacher zählen doppelt', orderDone: 'Auftrag erfüllt!', order: 'Auftrag: ',
    done: 'Erfüllt', lost: 'Verpasst', taskDone: 'erfüllt', taskOpen: 'offen',
    teach0: 'Tippe auf Hopp!, wenn der Schatten auf dem Podest liegt.', teachTip: 'Er kippt! Tippe auf die Seite, zu der er fällt.', teachGood: 'Gut! Weiter stapeln: Je höher, desto mehr Staunen.', teachPush: 'Schön hoch! Jetzt schubs ihn um: Das Bergdorf will lachen.', teachEnd: 'Gelacht wird mehr, je höher der Turm war. Nochmal!',
    marks: ['Naja …', 'Ganz nett!', 'Grosser Applaus!', 'Zugabe!'], of: (a, b) => `${a} von ${b}`, takings: 'Kasse', moved: town => `Die Tournee geht weiter nach ${town}!`, all: 'Tournee geschafft! Das Rekordzelt ist jetzt offen.', needStar: 'Für die nächste Vorstellung brauchst du einen Stern.', needTask: 'Für den dritten Stern fehlt nur noch der Auftrag.',
    nextShow: 'Nächste Vorstellung', again: 'Nochmal', tour: 'Tournee', level: (n, m) => `Stufe ${n} von ${m}`, buy: n => `${n} kaufen`, full: 'Voll', onward: 'Weiterfahren',
    quit: 'Vorstellung abbrechen?', quitWhy: 'Das Publikum bekommt dann sein Geld zurück.', stay: 'Weiterspielen', leave: 'Abbrechen',
    press: {
      fall: [['Skandal in der Manege', 'Der Turm fiel, und ein Monokel gleich mit. Hier klatscht man nur, wenn alles steht.'], ['Peinliche Stille', 'Man hörte einen Wopple rollen. Sonst nichts. Bitte üben!'], ['Unerhört!', 'Drei Gäste verlangten Riechsalz, einer sein Geld.']],
      calm: [['Kein Wackler zu viel', 'Selbst der Bürgermeister vergass, auf die Uhr zu schauen.'], ['Atemlos', 'Niemand wagte zu husten. Dann brach der Applaus los.'], ['Haltung bewahrt', 'So gerade stand hier zuletzt der Kirchturm.']],
      fun: [['Selten so gelacht', 'Es ging alles schief, und jedes Mal war es besser. Bitte bald wiederkommen!'], ['Bauchweh im ganzen Ort', 'Der Dorfarzt rät: täglich eine Vorstellung.'], ['Tumult auf den Bänken', 'Die Ziege in Reihe drei lacht noch immer.']],
      both: [['Hoch hinaus, tief gelacht', 'Erst offene Münder, dann feuchte Augen. So geht Zirkus!'], ['Ein runder Abend', 'Rund wie die Wopples selbst. Zugabe!'], ['Das Zelt bebte', 'Halb vor Staunen, halb vor Lachen.']],
      dull: [['Hübsch, aber ernst', 'Der Turm war tadellos. Die Kuh in Reihe zwei hat trotzdem gegähnt. Mehr Pannen, bitte!'], ['Wo blieb der Spass?', 'Wir warteten auf den Sturz. Er kam zu selten.']],
      low: [['Viel Gepurzel, wenig Turm', 'Wer staunen soll, muss den Kopf heben. Dazu kam es leider kaum.'], ['Bitte höher!', 'Unsere Hälse wären noch weiter gegangen.']],
    },
    orders: {
      high: n => `Baue ${n} Stockwerke hoch`, perfect: n => `Lande ${n} Mal perfekt`, exact: n => `Wirf genau ${n} auf einmal um`, big: n => `Wirf mindestens ${n} auf einmal um`, clean: () => 'Keiner darf danebenfallen', stand: n => `Am Schluss stehen ${n} Stockwerke`,
      once: () => 'Höchstens ein Absturz', pies: n => `Fang ${n} Torten ab`, birds: n => `Verscheuche ${n} Vögel`, finale: n => `Wirf im Finale ${n} auf einmal um`, berta: () => 'Wirf Berta um',
    },
  };
  const en = {
    title: 'Wopple Circus', tagline: 'It all wobbles. And when it falls, they laugh.', other: 'DE', otherLong: 'Auf Deutsch umstellen', load: 'Putting up the tent …',
    prev: 'Previous town', next: 'Next town', shows: 'Shows', play: 'Showtime!', wagon: 'Circus wagon', home: 'Back to the tour', wonder: 'Wonder', laughs: 'Laughs', then: 'next', hop: 'Hop!', soundOn: 'Sound on', soundOff: 'Sound off',
    swap: 'Swap with the next one', short: 'Wagon', tabUps: 'Circus', tabArt: 'Artists', lesson: 'Training: less wobble, more show.', hard: 'tricky, brings more wonder', unknown: n => n === 1 ? 'There is one artist you haven’t met yet.' : `There are ${n} artists you haven’t met yet.`, train: n => `Train ${n}`,
    tent: 'Record Tent', endless: 'Endless Gala', free: 'Open Ring', tentShut: 'Play the last gala in Great Wopple first.', endlessWhat: 'Grant wishes and win time.', freeWhat: 'Pick your artists and build as high as you can.',
    recEndless: (n, p) => n ? `Record: stage ${n}, ${p} points` : 'No record yet', recFree: (h, p) => h ? `Record: ${h} high, ${p} points` : 'No record yet', stageNo: n => n ? `Stage ${n}` : 'new', highNo: n => n ? `${n} high` : 'new', toTent: 'To the Record Tent',
    tipEndless: 'Grant the crowd its wish and you win more time.', tipFree: 'No clock, but three crashes and it’s over.', wish: (n, w) => `Stage ${n}: the crowd wants ${w === 'S' ? 'wonder' : 'laughs'}`, now: (n, w) => `Stage ${n}: now ${w === 'S' ? 'wonder' : 'laughs'}!`, news: { wind: 'It’s windy!', bird: 'Birds are coming!', pie: 'Cakes are flying!', dark: 'Lights out!' },
    height: 'Height', points: 'Points', pts: n => `${n} points`, valueLine: 'Floor × value makes points', heartsLeft: n => n > 1 ? `${n} tries left` : n ? 'One try left!' : 'That’s it!', hearts: n => `${n} tries left`, record: 'New record!', stages: 'Stage', oldRec: n => `Record ${n}`, solo: n => `Solo record ${n}`,
    back: 'Back', teamH: 'Who’s performing?', teamWhy: 'Tap who may join in. Value times floor makes the points.', allOf: 'All', none: 'None', build: 'Build the tower!', others: 'Others', endRun: 'Stop here?', endRunWhy: 'Your result so far counts.', finishRun: 'Stop',
    noLaughs: 'No laughing', banned: 'banned', locked: 'Still locked', lockedHow: town => `Earn a star in ${town} first.`, showLabel: (k, n, s) => `${k}. ${n}, ${s === null ? 'still locked' : s + ' of 3 stars'}`, starsOf: n => `${n} of 3 stars`,
    perfect: 'Perfect!', high: n => n + ' high!', missed: p => 'Missed! +' + p, oops: 'Oops!', boo: 'Boo! Less wonder', crash: (p, fin) => `${fin ? 'Finale! ' : ''}+${p} laughs`, stale: 'They know that joke', ha: ['Ha!', 'Heehee!', 'Haha!', 'Hoho!'],
    gustR: 'Gust to the right!', gustL: 'Gust to the left!', shoo: 'Shoo!', yum: 'Yum!', splat: 'Splat!', huh: 'Huh?!', applause: 'Final applause!', finStrict: 'Finale! Keep standing!', fin: 'Finale! Laughs count double', orderDone: 'Challenge done!', order: 'Challenge: ',
    done: 'Done', lost: 'Missed', taskDone: 'done', taskOpen: 'open',
    teach0: 'Tap Hop! when the shadow is on the podium.', teachTip: 'He’s tipping! Tap the side he is falling towards.', teachGood: 'Good! Keep stacking: the higher, the more wonder.', teachPush: 'Nice and high! Now push it over: this village wants to laugh.', teachEnd: 'The higher the tower, the louder the laughs. Again!',
    marks: ['Oh well …', 'Not bad!', 'Big applause!', 'Encore!'], of: (a, b) => `${a} of ${b}`, takings: 'Takings', moved: town => `The tour moves on to ${town}!`, all: 'Tour complete! The Record Tent is now open.', needStar: 'You need one star to reach the next show.', needTask: 'Only the challenge is missing for the third star.',
    nextShow: 'Next show', again: 'Again', tour: 'Tour', level: (n, m) => `Level ${n} of ${m}`, buy: n => `Buy ${n}`, full: 'Full', onward: 'Drive on',
    quit: 'Stop the show?', quitWhy: 'The audience will get its money back.', stay: 'Keep playing', leave: 'Stop',
    press: {
      fall: [['Scandal in the ring', 'The tower fell, and a monocle fell with it. Here we clap only when things stay up.'], ['Awkward silence', 'You could hear a Wopple roll. Nothing else. Please practice!'], ['Outrageous!', 'Three guests asked for smelling salts, one for his money.']],
      calm: [['Not one wobble too many', 'Even the mayor forgot to look at his watch.'], ['Breathless', 'Nobody dared to cough. Then the applause broke out.'], ['Perfect posture', 'Only the church tower has ever stood this straight.']],
      fun: [['We haven’t laughed like this in years', 'Everything went wrong, and each time was better. Come back soon!'], ['Bellyaches all over town', 'The doctor’s advice: one show a day.'], ['Uproar on the benches', 'The goat in row three is still laughing.']],
      both: [['High tower, big laughs', 'First open mouths, then wet eyes. That is circus!'], ['A well-rounded evening', 'As round as the Wopples themselves. Encore!'], ['The tent shook', 'Half from wonder, half from laughter.']],
      dull: [['Pretty, but serious', 'The tower was flawless. The cow in row two yawned anyway. More mishaps, please!'], ['Where was the fun?', 'We waited for the crash. It came too rarely.']],
      low: [['Lots of tumbling, little tower', 'To feel wonder, you have to look up. We hardly had to.'], ['Higher, please!', 'Our necks could have stretched further.']],
    },
    orders: {
      high: n => `Build ${n} floors high`, perfect: n => `Land ${n} perfect drops`, exact: n => `Topple exactly ${n} at once`, big: n => `Topple at least ${n} at once`, clean: () => 'Nobody may miss the tower', stand: n => `Finish with ${n} floors standing`,
      once: () => 'One crash at most', pies: n => `Catch ${n} cakes`, birds: n => `Scare off ${n} birds`, finale: n => `Topple ${n} at once in the finale`, berta: () => 'Topple Bertha',
    },
  };
  // English names that belong to the lists in levels.js, in the same order
  const WHO = { wopp: ['Wopp', 'the reliable one'], kicher: ['Giggle', 'twice as funny when he falls'], brumm: ['Bruno', 'wide, best at the bottom'], stelz: ['Stilts', 'counts double, wobbles more'], klebi: ['Sticky', 'sticks tight'], schnarch: ['Snoozy', 'nods off, nudge him awake'], flutsch: ['Slippy', 'slips away easily'], bibber: ['Shivers', 'fears heights, best low'], kuller: ['Roly', 'round as a ball, best on top'], zappel: ['Fidget', 'fidgets until you nudge him'], berta: ['Bertha', 'special guest, 5× the laughs'] };
  const TOWN = [['Upper Wopple', 'Upper Wopple Herald'], ['Mossy Springs', 'Mossy Springs Gazette'], ['Windy Pass', 'Windy Pass Weathercock'], ['Rocking Harbor', 'Rocking Harbor Seagull'], ['Great Wopple', 'Great Wopple Daily']];
  const UP = { tent: ['Bigger tent', 'more people, more takings'], calm: ['Calm music', 'the tower stands calmer'], glit: ['Glitter costumes', 'more wonder'], nana: ['Banana skins', 'more laughs per crash'] };
  const SHOW = [
    ['First Rehearsal'], ['Village Brunch'], ['Giggle Arrives', 'New: Giggle! When he falls, the village laughs twice as hard.'], ['The Regulars', 'The regulars want only one thing: a good laugh.'], ['A Crooked Start', 'The tower is already up, but it leans. Save it!'], ['Bruno Lends a Hand', 'New: Bruno belongs at the bottom. Tap “next” to swap.'], ['Cake Buffet', 'Incoming cake! Tap it before it hits.'], ['On the Barrel', 'The barrel is narrow. Aim well!'], ['Village Fair', 'Laughs count double in the finale. Save your tower for it!'], ['Gala with Bertha', 'Special guest Bertha! Heavy, wide and a real knockout.'],
    ['Spa Concert', 'Spa guests want wonder. Build high and keep it standing!'], ['Meet Stilts', 'New: Stilts counts as two floors.'], ['Pigeon Park', 'Pigeons tug at the tower. Tap the Wopple and they fly off.'], ['Quiet Hour', 'Shh! No laughing here. Nothing may fall.'], ['Candlelight', 'Saving power tonight: only one spotlight is on.'], ['On the Ball', 'The ball rolls back and forth. Aim along with it!'], ['The Spa Director', 'The director likes neither noise nor pigeons.'], ['Dessert', 'New: Slippy is slippery. Tricky, but the crowd wonders more!'], ['Candles and Stilts'], ['Spa Gala', 'Bertha is taking the waters: build on top of her!'],
    ['First Gust', 'Watch out for gusts! Nudge against the wind.'], ['Sticky Sticks', 'New: Sticky clings to the Wopple below him.'], ['Tailwind', 'New: Shivers is scared of heights. Bring him early, so he stands low.'], ['Hiking Group', 'The hikers are taking a break and want to laugh.'], ['Cabin Light'], ['Narrow Ridge'], ['The Jackdaws', 'Jackdaws and wind: keep an eye on the middle.'], ['Sticky Tower', 'No wind today. How high can you go?'], ['Mountain Storm', 'The wind blows harder today. At least everyone is laughing.'], ['Summit Gala'],
    ['Cast Off', 'The podium sways with the ship.'], ['Snoozy on Board', 'New: Snoozy nods off and tips over. Nudge him awake!'], ['Seagull Alert'], ['Cake Fight', 'The galley is throwing cakes. Catch as many as you can!'], ['Night Voyage'], ['Tight Cabin'], ['Sailors’ Ball', 'New: Roly is round as a ball. Nobody stands well on him, bring him late!'], ['Stiff Breeze'], ['Captain’s Dinner', 'No laughing at the captain’s table.'], ['Harbor Gala'],
    ['Opening Night', 'Great Wopple wants perfection. Every mishap costs wonder!'], ['Critics’ Night'], ['Comedy Theater', 'New: Fidget shakes the whole tower. A nudge calms him down.'], ['Roof Terrace'], ['Pigeon Plague'], ['Cake War'], ['Tower Record', 'Only height counts today. You have one minute.'], ['Power Cut'], ['Dress Rehearsal', 'Everything at once. Good luck!'], ['The Grand Gala', 'The last tent of the tour. Bertha is counting on you!'],
  ];
  const ALL = { de, en }; let lang = /^de/i.test(navigator.language || '') ? 'de' : 'en'; const G = () => lang === 'de';
  const t = (k, ...a) => { const v = ALL[lang][k]; return typeof v === 'function' ? v(...a) : v; };
  // writes the fixed words of the page: data-t is the text of an element, data-al its spoken name
  function page() { document.documentElement.lang = lang; document.title = t('title'); for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-al]')) e.setAttribute('aria-label', t(e.dataset.al)); }
  // a link that ends in ?lang=en or ?lang=de opens the game in that language
  const asked = () => { const m = /[?&]lang=(de|en)\b/i.exec(location.search); return m ? m[1].toLowerCase() : null; };
  return {
    ALL, SHOW, WHO, TOWN, UP, t, page, asked, get lang() { return lang; }, set(l) { if (ALL[l]) lang = l; page(); },
    order: ([o, n]) => ALL[lang].orders[o](n), show: l => G() ? l.n : SHOW[l.r * 10 + l.i][0], tip: l => (G() ? l.h : SHOW[l.r * 10 + l.i][1]) || '', town: r => G() ? TOWNS[r].name : TOWN[r][0], paper: r => G() ? TOWNS[r].paper : TOWN[r][1],
    who: k => G() ? [KINDS[k].name, KINDS[k].note] : WHO[k], up: u => G() ? [u.name, u.note] : UP[u.id],
  };
})();
Text.set(Text.asked() || Text.lang);
