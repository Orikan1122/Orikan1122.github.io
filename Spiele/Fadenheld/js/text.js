'use strict';
/* Fadenheld: every word the player reads, in German and English. The German level names and hints stand in levels.js, the English ones at the end of this file. */
const Text = (() => {
  const de = {
    title: 'Fadenheld', tagline: 'Schiess die Nadel. Zieh am Faden. Sieben auf einen Streich!', other: 'EN', otherLong: 'Switch to English',
    prev: 'Voriges Kapitel', next: 'Nächstes Kapitel', levels: 'Levels', go: 'Los geht’s', on: 'Weiter', home: 'Zur Übersicht', sound: 'Ton', restart: 'Level neu starten', snip: 'Schnipp', pull: 'Ziehen', hold: 'gedrückt halten', load: 'Der Faden wird eingefädelt …',
    levelLabel: (n, name, s) => `Level ${n}: ${name}, ${s} von 3 Sternen`, needlesLabel: (a, n) => `${a} von ${n} Nadeln`,
    two: 'Zwei Nadeln an einem Faden. Zieh!', empty: 'Keine Nadeln mehr.', emptyPull: 'Keine Nadeln mehr. Zieh oder schneid den Faden!', hopp: 'Hoppla! Das hat dich eine Nadel gekostet.',
    goal: { einhorn: 'Zähme das Einhorn!', eber: 'Fang das Wildschwein!', wanderer: 'Dieser Riese ist wach. Wirf ihn um!', drache: 'Hol den Drachen vom Himmel!', korb: 'Die Riesen fliehen! Halte sie auf.', koenigin: 'Besiege die Königin der Fliegen!' },
    boss: { eber: ['Gefangen!', 'Das Wildschwein ist gefangen'], wanderer: ['Umgehauen!', 'Der Riese liegt flach'], drache: ['Abgestürzt!', 'Der Drache ist gelandet'], korb: ['Bruchlandung!', 'Alle sieben Ballons geplatzt'], koenigin: ['Schachmatt!', 'Die Königin ist besiegt'] },
    tAll: 'Alle Fliegen erwischt', tPar: n => `Höchstens ${n} Nadeln`, tOne: 'Mit einer einzigen Nadel', tSec: n => `In ${n} Sekunden`, tStreak: 'Alle auf einen Streich', tUni: 'Das Einhorn ist gezähmt', tUniStar: 'Nie umgerannt worden', tGiants: 'Beide Riesen erledigt', tGiantsStar: 'Beide immer abwechselnd geärgert',
    wUni: 'Gezähmt!', wGiants: 'Riesenstreich!', wDone: 'Geschafft!', wStreak: n => `${['', '', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben'][n]} auf einen Streich!`,
    allDone: (n, s, m) => `Alle ${n} Levels gespielt! Du hast ${s} von ${m} Sternen.`, chapterDone: (n, name) => `Kapitel ${n} geschafft. Weiter geht es: ${name}!`, nextLevel: 'Nächstes Level', again: 'Nochmal', replay: 'Nochmal', overview: 'Übersicht',
    lost: 'Faden verloren', lBoss: 'Keine Nadeln mehr. Gleich nochmal?', lUni: 'Das Einhorn schnaubt zufrieden.', lGiants: 'Die Riesen schnarchen weiter.', lFlies: 'Keine Nadeln mehr, und die Fliegen kichern.', tipNext: 'Beim nächsten Versuch bekommst du einen Tipp.',
    sRing: 'Durch die Öse!', sKlonk: 'Klonk!', sSnip: 'Schnipp!', sTangle: 'Verheddert!', sStreak: n => `${n} auf einen Streich!`, sOf: (a, n) => `${a} von ${n}`, sBrawl: 'Riesenkrach!', sPaws: 'Es scharrt!',
    c1: 'Zieh irgendwo auf dem Bild nach hinten und lass los. Triff den roten Kreis!', cAim: 'Die Punkte zeigen den Flug. Ziel in den Kreis …', cLet: 'Genau so. Loslassen!', cPull: 'Getroffen! Halte jetzt «Ziehen» gedrückt.', cHold: 'Gut so, weiter halten …', cMiss: 'Daneben! Nochmal, ziel auf den roten Kreis.', cMore: 'Noch nicht alle erwischt. Schiess nochmal!',
    c2: 'An Fingerhüten prallt die Nadel ab. Triff die Kiste oben!', c2wait: 'Noch nicht ziehen! Warte, bis alle Fliegen zur roten Fläche laufen …', c2now: 'Jetzt! Halte «Ziehen» gedrückt!',
    c3a: 'Neu: Zwei Nadeln teilen sich einen Faden. Nadel 1 kommt in die Spule.', c3b: 'Noch nicht ziehen! Schiess Nadel 2 in den Baum.', c3c: 'Noch nicht ziehen! Schiess Nadel 2 in die Spule.', c3d: 'Der Faden verbindet jetzt beide. Halte «Ziehen», dann rollt die Spule zum Baum!', c3high: 'Zu hoch am Baum. Ziel tiefer, in den Kreis!', lock: 'zuerst Nadel 2',
    c4miss: 'Daneben! Erst durch Kreis 1, dann in Kreis 2.', c4: 'Neu: die Öse. Schiess steil nach oben, durch die Öse in den Mehlsack!', c4ring: 'Der Faden muss zuerst durch die Öse. Nochmal!', c4pull: 'Halte «Ziehen», bis der Sack oben hängt.', c4snip: 'Jetzt «Schnipp» tippen, dann fällt er!',
    c5: 'Dosen sind aus Blech, da hält keine Nadel. Triff den Baumstamm!', c5pull: 'Halte «Ziehen» und hol ihn weit zu dir herüber.', c5snip: 'Jetzt «Schnipp» tippen, dann schwingt er zurück!',
    showAd: '▶ Werbung ansehen und Lösung sehen', show: 'Lösung ansehen', showNo: 'Kein Problem. Versuch es einfach nochmal!', showNone: 'Gerade ist keine Werbung da. Versuch es später.', showing: 'Schau zu, so geht es …', showTitle: 'So geht das!', showText: 'Jetzt bist du dran.', mine: 'Jetzt ich!',
    ground: 'Im Boden! «Schnipp» löst den Faden. Sonst hängt die nächste Nadel mit daran.',
    ouch: ['Aua! Warst du das?', 'Schon wieder du!'], huh: ['Hä? Ich schlafe doch!', 'Ich war das nicht!'],
  };
  const en = {
    title: 'Thread Hero', tagline: 'Shoot the needle. Pull the thread. Seven at one blow!', other: 'DE', otherLong: 'Auf Deutsch umstellen',
    prev: 'Previous chapter', next: 'Next chapter', levels: 'Levels', go: 'Let’s go', on: 'Continue', home: 'Back to overview', sound: 'Sound', restart: 'Restart level', snip: 'Snip', pull: 'Pull', hold: 'press and hold', load: 'Threading the needle …',
    levelLabel: (n, name, s) => `Level ${n}: ${name}, ${s} of 3 stars`, needlesLabel: (a, n) => `${a} of ${n} needles`,
    two: 'Two needles on one thread. Pull!', empty: 'No needles left.', emptyPull: 'No needles left. Pull or snip the thread!', hopp: 'Whoops! That cost you a needle.',
    goal: { einhorn: 'Tame the unicorn!', eber: 'Catch the wild boar!', wanderer: 'This giant is awake. Knock him over!', drache: 'Bring the dragon down from the sky!', korb: 'The giants are getting away! Stop them.', koenigin: 'Defeat the queen of the flies!' },
    boss: { eber: ['Caught!', 'The wild boar is caught'], wanderer: ['Knocked out!', 'The giant is flat on his back'], drache: ['Grounded!', 'The dragon has landed'], korb: ['Crash landing!', 'All seven balloons popped'], koenigin: ['Checkmate!', 'The queen is defeated'] },
    tAll: 'Got all the flies', tPar: n => `${n} needles at most`, tOne: 'With a single needle', tSec: n => `Within ${n} seconds`, tStreak: 'All at one blow', tUni: 'The unicorn is tame', tUniStar: 'Never knocked over', tGiants: 'Both giants dealt with', tGiantsStar: 'Always teased them in turn',
    wUni: 'Tamed!', wGiants: 'Giant success!', wDone: 'Well done!', wStreak: n => `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][n]} at one blow!`,
    allDone: (n, s, m) => `You have played all ${n} levels! You have ${s} of ${m} stars.`, chapterDone: (n, name) => `Chapter ${n} complete. Next up: ${name}!`, nextLevel: 'Next level', again: 'Try again', replay: 'Play again', overview: 'Overview',
    lost: 'Lost the thread', lBoss: 'No needles left. Another go?', lUni: 'The unicorn snorts happily.', lGiants: 'The giants snore on.', lFlies: 'No needles left, and the flies are giggling.', tipNext: 'You get a tip on your next try.',
    sRing: 'Through the eyelet!', sKlonk: 'Clonk!', sSnip: 'Snip!', sTangle: 'Tangled!', sStreak: n => `${n} at one blow!`, sOf: (a, n) => `${a} of ${n}`, sBrawl: 'Giant brawl!', sPaws: 'It paws the ground!',
    c1: 'Drag back anywhere on the screen, then let go. Hit the red circle!', cAim: 'The dots show the flight. Aim into the circle …', cLet: 'Just like that. Let go!', cPull: 'It sticks! Now press and hold “Pull”.', cHold: 'Good, keep holding …', cMiss: 'Missed! Try again, aim for the red circle.', cMore: 'Not all of them yet. Shoot again!',
    c2: 'Needles bounce off thimbles. Hit the crate up there!', c2wait: 'Don’t pull yet! Wait until all the flies walk to the red area …', c2now: 'Now! Press and hold “Pull”!',
    c3a: 'New: two needles share one thread. Needle 1 goes into the spool.', c3b: 'Don’t pull yet! Shoot needle 2 into the tree.', c3c: 'Don’t pull yet! Shoot needle 2 into the spool.', c3d: 'The thread now joins the two. Hold “Pull”, and the spool rolls to the tree!', c3high: 'Too high on the tree. Aim lower, into the circle!', lock: 'needle 2 first',
    c4miss: 'Missed! First through circle 1, then into circle 2.', c4: 'New: the eyelet. Shoot steeply upwards, through the eyelet into the flour sack!', c4ring: 'The thread has to go through the eyelet first. Try again!', c4pull: 'Hold “Pull” until the sack hangs up high.', c4snip: 'Now tap “Snip” and it drops!',
    c5: 'Cans are made of tin, so no needle sticks. Hit the log!', c5pull: 'Hold “Pull” and bring it all the way over to you.', c5snip: 'Now tap “Snip” and it swings back!',
    showAd: '▶ Watch an ad to see the solution', show: 'Show me the solution', showNo: 'No problem. Just give it another go!', showNone: 'There is no ad right now. Try again later.', showing: 'Watch, this is how it goes …', showTitle: 'That’s how!', showText: 'Now it’s your turn.', mine: 'My turn!',
    ground: 'In the ground! “Snip” frees the thread. If not, the next needle joins it.',
    ouch: ['Ouch! Was that you?', 'You again!'], huh: ['Huh? I was asleep!', 'It wasn’t me!'],
  };
  const PARTS = ['In the Kingdom', 'In the Forest', 'At the Castle', 'At the Mill', 'In Winter', 'At the Fair', 'In the Castle of Flies'];
  const LEVEL = [
    ['Bread and Jam', {}],
    ['At the Right Moment', {}],
    ['Two Needles, One Thread', {}],
    ['The Crane', {}],
    ['Tin Can Alley', {}],
    ['Seven at One Blow', { start: 'Only a piece of cheese is holding back the big spool …', stick: 'Pull the cheese away!' }],
    ['The Sleeping Giants', { start: 'Shh. Drop sacks on their heads. Each one thinks it was the other!', stick: 'Pull the sack off the branch.' }],

    ['The Clothesline', { start: 'Hoverflies! Shoot a needle into the tree.', stick: 'Pull the thread tight. They will fly right into it!' }],
    ['Between the Trees', { start: 'They are way up high. Stretch the thread from tree to tree!', stick: 'Now the second needle into the other tree.', two: 'Pull it tight!' }],
    ['The Seesaw', { start: 'Hit the high end of the seesaw!', stick: 'One strong pull, and off they fly.' }],
    ['Thump', { start: 'This seesaw is made of iron. What could fall on its high end?', stick: 'Pull the sack down!' }],
    ['Around the Corner', { start: 'Through the eyelet into the tree. That gives the thread a corner.', stick: 'Pull it tight and wait!' }],
    ['Seven on One Thread', { start: 'Some hover, some sit. One thread is enough for all seven.', stick: 'Now pull!' }],
    ['The Unicorn', { start: 'It is about to charge! Pull a crate into its path.', stick: 'Down with it, before it comes!' }],

    ['The Magnet', { start: 'The magnet attracts your needle. Shoot close to it!', stick: 'It holds! Now pull the thread tight.' }],
    ['The Lifting Magnet', { start: 'One needle into the sack, the second onto the magnet!', two: 'Hoist the sack …', pulled: '… and snip!' }],
    ['Behind the Wall', { start: 'In a high arc over the wall!', stick: 'And pull!' }],
    ['The Portcullis', { start: 'The bolt is made of wood, the gate of iron.', stick: 'Pull the bolt away when they are underneath!' }],
    ['Dominoes', { start: 'The last stone is the tallest. Start at the back!', stick: 'Pull it over!' }],
    ['The Wrecking Ball', { start: 'A wooden ball on a rope. You know what to do.', stick: 'Pull it a long way towards you …', pulled: '… and snip!' }],
    ['The Wild Boar', { start: 'It charges back and forth. Drop sacks on its back!', stick: 'Wait for the right moment …' }],

    ['Headwind', { start: 'The wind is blowing against you. Aim further!', stick: 'The right moment …' }],
    ['Updraft', { start: 'The updraft carries your needle over the wall.', stick: 'Down with the sack!' }],
    ['Mill Power', { start: 'One needle into the sack, one into the sail of the mill.', stick: 'Now the second one into the sail!', two: 'Watch the mill do the pulling. Or help it along!' }],
    ['The Fan', { start: 'Shoot into a sail. The thread swings around with it like a fan.', stick: 'Pull it tight!' }],
    ['The Hay Bale', { start: 'The wind wants to roll the bale. Only the crate is in the way.', stick: 'Pull!' }],
    ['The Miller’s Seven', { start: 'Seven of them, and again only a cheese in the way …', stick: 'Pull!' }],
    ['The Giant Who Woke Up', { start: 'This one is no longer asleep. But the ball keeps coming back!', stick: 'Pull it back …', pulled: '… and let go when he is close!' }],

    ['Icicles', { start: 'One hit, and the icicle falls.' }],
    ['Sled Ride', { start: 'Everything slides on ice. Hit the sled!', stick: 'Out of the way!' }],
    ['Slippery Slope', { start: 'They are sitting on a slab of ice. Not for much longer.', stick: 'Pull the post away!' }],
    ['Ice Stairs', { start: 'A tight thread cuts ice, too. Stretch it to the tree!', stick: 'Pull it tight!' }],
    ['The Frozen Pond', { start: 'The sled needs to get to the other side. Two needles!', stick: 'The second one into the tree.', two: 'Whee!' }],
    ['Seven Icicles', { start: 'Seven icicles, seven flies, one straight shot.' }],
    ['The Ice Dragon', { start: 'Stretch a thread right across its sky!', stick: 'Pull it tight and wait …' }],

    ['Three Balloons', { start: 'Balloons are holding up the weights. And no balloon survives a needle.' }],
    ['Balloon Flies', { start: 'They hang from balloons. Needle or thread, both go bang!', stick: 'Pull it tight!' }],
    ['Bank Shot', { start: 'The roof is in the way. But the trampoline bounces the needle up!', stick: 'Down with the sack!' }],
    ['Bouncing Sack', { start: 'What comes down bounces up again.', stick: 'Let it bounce!' }],
    ['Giant Can Alley', { start: 'Clear them all away, please!', stick: 'Pull it way back …', pulled: '… and snip!' }],
    ['The Carousel', { start: 'One ride, seven flies. Where will you hang the thread?', stick: 'Pull it tight and watch!' }],
    ['The Giants Get Away', { start: 'They are escaping in a balloon basket! Bring them down.', stick: 'A tight thread hits several balloons.' }],

    ['The Castle Gate', { start: 'The gate is shut. The bolt is made of wood again.', stick: 'Pull!' }],
    ['The Long Line', { start: 'Two eyelets, one arc. Follow the dots!', stick: 'Pull it tight!' }],
    ['Balloon Seesaw', { start: 'Both balloons have to pop. Then the seesaw does the rest.' }],
    ['Frosty Chain', { start: 'The sled is ready. One tug is enough.', stick: 'Whee!' }],
    ['The Clockwork', { start: 'Everything is turning. Hang your thread on it!', stick: 'Pull it tight!' }],
    ['Seven Times Seven', { start: 'Ice, seesaw, hoverflies. You already know how to do all of it!' }],
    ['The Queen of the Flies', { start: 'Your Majesty! A tight thread holds her, a sack brings her down.', stick: 'Now!' }],
  ];

  const ALL = { de, en }; let lang = /^de/i.test(navigator.language || '') ? 'de' : 'en';
  const t = (k, ...a) => { const v = ALL[lang][k]; return typeof v === 'function' ? v(...a) : v; };
  // writes the fixed words of the page: data-t is the text of an element, data-al its spoken name
  function page() { document.documentElement.lang = lang; document.title = t('title'); for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-al]')) e.setAttribute('aria-label', t(e.dataset.al)); }
  // a link that ends in ?lang=en or ?lang=de opens the game in that language
  const asked = () => { const m = /[?&]lang=(de|en)\b/i.exec(location.search); return m ? m[1].toLowerCase() : null; };
  return {
    ALL, LEVEL, PARTS, t, page, asked, get lang() { return lang; }, set(l) { if (ALL[l]) lang = l; page(); },
    level: i => lang === 'de' ? LEVELS[i].name : LEVEL[i][0], hint: (i, k) => (lang === 'de' ? LEVELS[i].hints : LEVEL[i][1])[k], part: i => lang === 'de' ? CHAPTERS[i].name : PARTS[i],
  };
})();
Text.set(Text.asked() || Text.lang);
