/* Moving road diagrams: each one shows a single rule, step by step, seen from above. Drawn as SVG, no pictures to download.
   Rules for adding one: quote the article and page it comes from, change `review` only when a qualified reviewer has approved it,
   and list it in docs/amategeko-visuals.md. Traffic drives on the right (Decree 85/01 Art. 12; Law 014/2026 Art. 4). */
(function () {
  'use strict';
  var ROAD = '#454d5b', LAND = '#dfe6dc', LINE = '#fff';
  function rect(x, y, w, h, f, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : '') + '/>'; }
  function line(x1, y1, x2, y2, dash, w) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + LINE + '" stroke-width="' + (w || 2.5) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  var CROSS = rect(0, 0, 360, 280, LAND) + rect(0, 102, 360, 76, ROAD) + rect(142, 0, 76, 280, ROAD) + '<path d="M130 102h12V90a12 12 0 0 1-12 12M230 102h-12V90a12 12 0 0 0 12 12M130 178h12v12a12 12 0 0 0-12-12M230 178h-12v12a12 12 0 0 1 12-12" fill="' + ROAD + '"/>' +
    line(0, 140, 128, 140, '12 9') + line(232, 140, 360, 140, '12 9') + line(180, 0, 180, 88, '12 9') + line(180, 192, 180, 280, '12 9');
  var STRAIGHT = rect(0, 0, 360, 280, LAND) + rect(0, 88, 360, 104, ROAD) + line(0, 94, 360, 94, '', 2) + line(0, 186, 360, 186, '', 2);
  var LAW = 'po_85_01_2002';

  var SCENES = [
    { id: 'right', art: 16, page: 13, qids: ['Q-PDF-0029'], base: CROSS,
      title: { rw: 'Gutambuka mbere kw’iburyo', en: 'Priority from the right', fr: 'Priorité à droite' },
      quote: '… umuyobozi wese agomba kureka ibinyabiziga bituruka mu kuboko kwe kw’iburyo bigatambuka keretse iyo ari mu isangano aho agomba kubahiriza amategeko yo gutambuka mbere yerekanwa n’ibyapamenyetso … cyangwa … n’ibimenyetso by’amatara.',
      ask: { q: { rw: 'Nta cyapa n’amatara bihari. Ni nde uhita mbere?', en: 'There are no signs or lights. Who goes first?', fr: 'Il n’y a ni panneau ni feu. Qui passe en premier ?' }, o: [{ rw: 'Ikinyabiziga A', en: 'Vehicle A', fr: 'Véhicule A' }, { rw: 'Ikinyabiziga B', en: 'Vehicle B', fr: 'Véhicule B' }], a: 1 },
      actors: [{ n: 'A', c: '#2f62e6', d: 'M199 290 V22', p: [.12, .29, .29, 1], brake: [1, 2] }, { n: 'B', c: '#e07b00', d: 'M385 121 H28', p: [.13, .25, 1, 1] }],
      steps: [
        { rw: 'A na B bagera mu isangano. A arareba: B aturuka iburyo bwe.', en: 'A and B reach the junction. A looks: B is coming from A’s right.', fr: 'A et B arrivent au carrefour. A regarde : B vient de sa droite.' },
        { rw: 'A arahagarara, akareka B agatambuka.', en: 'A stops and lets B pass.', fr: 'A s’arrête et laisse passer B.' },
        { rw: 'Iyo inzira irimo ubusa, A aratambuka. Ibyapa B.1, B.2b, A.22 cyangwa amatara bishobora guhindura iri tegeko.', en: 'When the way is clear, A goes. Signs B.1, B.2b, A.22 or traffic lights can change this rule.', fr: 'Quand la voie est libre, A passe. Les panneaux B.1, B.2b, A.22 ou les feux peuvent changer cette règle.' }] },
    { id: 'round', art: 16, page: 13, qids: [],
      title: { rw: 'Isangano bazenguruka', en: 'Roundabout', fr: 'Carrefour giratoire' },
      quote: 'Umuyobozi ugiye kwinjira mu isangano aho bagomba kuzenguruka, agomba kureka ibinyabiziga byagezemo bikabanza bigatambuka.',
      base: rect(0, 0, 360, 280, LAND) + rect(0, 104, 360, 72, ROAD) + rect(144, 0, 72, 280, ROAD) + '<circle cx="180" cy="140" r="88" fill="' + ROAD + '"/><circle cx="180" cy="140" r="37" fill="' + LAND + '" stroke="#fff" stroke-width="2.5"/>' + line(0, 140, 88, 140, '12 9') + line(272, 140, 360, 140, '12 9') + line(180, 0, 180, 48, '10 8') + line(180, 232, 180, 280, '10 8') + line(184, 229, 214, 224, '6 4', 4),
      ask: { q: { rw: 'A arashaka kwinjira. B yagezemo. Ni nde uhita mbere?', en: 'A wants to enter. B is already in the roundabout. Who goes first?', fr: 'A veut entrer. B est déjà dans le giratoire. Qui passe en premier ?' }, o: [{ rw: 'Ikinyabiziga A', en: 'Vehicle A', fr: 'Véhicule A' }, { rw: 'Ikinyabiziga B', en: 'Vehicle B', fr: 'Véhicule B' }], a: 1 },
      actors: [{ n: 'A', c: '#2f62e6', d: 'M199 300 V244 Q201 208 224 184 A62 62 0 0 0 224 96 Q202 76 199 44 V22', p: [.12, .16, .16, 1], brake: [1, 2] }, { n: 'B', c: '#e07b00', d: 'M136 96 A62 62 0 0 0 206 196 Q234 184 252 168 Q266 158 290 158 H336', p: [0, .22, 1, 1] }],
      steps: [
        { rw: 'A agabanya umuvuduko agera ku bwinjiriro. B yamaze kugeramo.', en: 'A slows down at the entrance. B is already in the roundabout.', fr: 'A ralentit à l’entrée. B est déjà dans le giratoire.' },
        { rw: 'A arahagarara, akareka B akabanza agatambuka.', en: 'A stops and lets B pass first.', fr: 'A s’arrête et laisse d’abord passer B.' },
        { rw: 'Iyo inzira irimo ubusa, A arinjira azenguruka ikirwa cyo hagati kiri ibumoso bwe, agasohoka.', en: 'When the way is clear, A enters, keeps the centre island on the left, and leaves.', fr: 'Quand la voie est libre, A entre, garde l’îlot central à sa gauche, puis sort.' }] },
    { id: 'pass', art: 21, page: 15, box: '0 66 360 148', size: 1.25, qids: ['Q-PDF-0352', 'Q-PDF-0009', 'Q-PDF-0176', 'Q-PDF-0214', 'Q-PDF-0356'], base: STRAIGHT + line(0, 140, 360, 140, '14 11'),
      title: { rw: 'Kunyuranaho', en: 'Overtaking', fr: 'Dépassement' },
      quote: 'Kunyuranaho bikorerwa mu ruhande rw’ibumoso. Ariko rero kunyuranaho bigomba gukorerwa iburyo iyo umuyobozi unyurwaho, amaze kwerekana ko ashaka kugana ibumoso …',
      ask: { q: { rw: 'A arihuta kurusha B kandi umuhanda urabona neza. Anyura ku B mu ruhe ruhande?', en: 'A is faster than B and can see far ahead. On which side does A overtake?', fr: 'A roule plus vite que B et voit loin. De quel côté A dépasse-t-il ?' }, o: [{ rw: 'Ibumoso', en: 'On the left', fr: 'À gauche' }, { rw: 'Iburyo', en: 'On the right', fr: 'À droite' }], a: 0 },
      actors: [{ n: 'A', c: '#2f62e6', d: 'M20 163 H78 C108 163 106 116 136 116 H222 C258 116 256 163 292 163 H330', p: [0, .1, .6, 1], blink: { 2: 'L', 3: 'R' } }, { n: 'B', c: '#e07b00', d: 'M112 163 H232', p: [0, .3, .62, .9] }, { n: 'C', c: '#7a4fc2', d: 'M330 116 H-40', p: [0, 1, 1, 1] }],
      steps: [
        { rw: 'A abanza kureba inyuma n’imbere. C araza aturuka imbere: A arategereza.', en: 'A first looks behind and ahead. C is coming: A waits.', fr: 'A regarde d’abord derrière et devant. C arrive : A attend.' },
        { rw: 'Umuhanda umaze kuba ubusa, A yerekana icyerekezo, akanyura ibumoso bwa B asize umwanya uhagije. Ku munyamaguru, ku kinyamitende cyangwa ku nyamaswa: nibura metero 1.', en: 'The road is now clear. A signals and passes on B’s left with enough space: at least 1 metre for a pedestrian, a two-wheeler or an animal.', fr: 'La voie est libre. A signale et passe à gauche de B avec assez d’espace : au moins 1 mètre pour un piéton, un deux-roues ou un animal.' },
        { rw: 'A agaruka iburyo atabangamiye B. Ntunyuranaho hafi y’ikoni cyangwa y’impinga utabona imbere, cyangwa hafi y’aho abanyamaguru banyura (ingingo ya 22).', en: 'A returns to the right without hindering B. Do not overtake near a bend or hill crest where you cannot see ahead, or near a pedestrian crossing (Article 22).', fr: 'A revient à droite sans gêner B. Ne dépassez pas près d’un virage ou d’un sommet sans visibilité, ni près d’un passage pour piétons (article 22).' }] },
    { id: 'lights', art: 104, page: 52, qids: ['Q-PDF-0253', 'Q-PDF-0254'], lights: ['r', 'r', 'g', 'y', 'r'],
      title: { rw: 'Amatara atatu', en: 'Traffic lights', fr: 'Feux tricolores' },
      quote: 'Itara ritukura rivuga: birabujijwe kurenga icyo kimenyetso.',
      base: CROSS + line(182, 194, 216, 194, '', 5),
      ask: { q: { rw: 'Itara ry’umuhondo riratse kandi ushobora guhagarara neza. Ukora iki?', en: 'The light turns yellow and you can stop safely. What do you do?', fr: 'Le feu passe au jaune et vous pouvez vous arrêter sans danger. Que faites-vous ?' }, o: [{ rw: 'Ndihuta ngatambuka', en: 'Speed up and pass', fr: 'J’accélère et je passe' }, { rw: 'Mpagarara inyuma y’umurongo', en: 'Stop behind the line', fr: 'Je m’arrête derrière la ligne' }], a: 1 },
      actors: [{ n: 'A', c: '#2f62e6', d: 'M199 275 V22', p: [0, .22, 1, 1, 1], brake: [1] }, { n: 'B', c: '#e07b00', d: 'M199 345 V22', p: [0, 0, 0, .345, .345], brake: [3, 4] }],
      steps: [
        { rw: 'Umutuku: birabujijwe kurenga ikimenyetso. A ahagarara inyuma y’umurongo.', en: 'Red: you may not pass the signal. A stops behind the line.', fr: 'Rouge : interdit de franchir le signal. A s’arrête derrière la ligne.' },
        { rw: 'Icyatsi: wemerewe kurenga ikimenyetso. A aratambuka yitonze.', en: 'Green: you may pass the signal. A goes, with care.', fr: 'Vert : vous pouvez franchir le signal. A passe prudemment.' },
        { rw: 'Umuhondo: ntutambuke umurongo wo guhagarara, keretse uri hafi cyane ku buryo guhagarara byateza ibyago. B arahagarara.', en: 'Yellow: do not cross the stop line, unless you are so close that stopping would be dangerous. B stops.', fr: 'Jaune : ne franchissez pas la ligne d’arrêt, sauf si vous êtes si près que l’arrêt serait dangereux. B s’arrête.' },
        { rw: 'Umutuku wongera kwaka nyuma y’umuhondo. B akomeza guhagarara.', en: 'Red comes after yellow. B stays stopped.', fr: 'Le rouge suit le jaune. B reste à l’arrêt.' }] },
    { id: 'lines', art: 110, page: 54, box: '0 66 360 148', size: 1.25, qids: [],
      title: { rw: 'Umurongo ucagaguye n’udacagaguye', en: 'Broken and solid white lines', fr: 'Ligne discontinue et ligne continue' },
      quote: 'Umurongo wera udacagaguye uvuga ko umuyobozi wese abujijwe kuwurenga.',
      base: STRAIGHT + line(0, 140, 196, 140, '14 11') + line(200, 140, 360, 140, '', 4),
      ask: { q: { rw: 'Ni uwuhe murongo wera abayobozi babujijwe kurenga?', en: 'Which white line must drivers never cross?', fr: 'Quelle ligne blanche est-il interdit de franchir ?' }, o: [{ rw: 'Ucagaguye', en: 'The broken line', fr: 'La ligne discontinue' }, { rw: 'Udacagaguye', en: 'The solid line', fr: 'La ligne continue' }], a: 1 },
      actors: [{ n: 'A', c: '#2f62e6', d: 'M20 163 C46 163 44 116 70 116 H122 C152 116 150 163 180 163 H322', p: [0, .585, .74, .99], blink: { 1: 'L' } }, { n: 'B', c: '#e07b00', d: 'M84 163 H262', p: [0, .05, .16, .72] }],
      steps: [
        { rw: 'Hagati hari umurongo ucagaguye: A yemerewe kuwurenga anyura kuri B, akagaruka iburyo.', en: 'The centre line is broken: A may cross it to overtake B, then returns to the right.', fr: 'La ligne est discontinue : A peut la franchir pour dépasser B, puis revient à droite.' },
        { rw: 'Imbere umurongo ntucagaguye: birabujijwe kuwurenga.', en: 'Ahead the line is solid: it is forbidden to cross it.', fr: 'Plus loin la ligne est continue : il est interdit de la franchir.' },
        { rw: 'A na B bakomeza mu ruhande rwabo rw’iburyo. Ntibagendera ibumoso bw’uwo murongo.', en: 'A and B stay on their right-hand side. They do not drive to the left of that line.', fr: 'A et B restent à droite. Ils ne circulent pas à gauche de cette ligne.' }] }
  ];
  SCENES.forEach(function (s) { s.doc = LAW; s.review = 'pending'; });

  function car(a, i) {
    return '<g class="dg-car" data-i="' + i + '"><rect x="-19" y="-10" width="38" height="20" rx="6" fill="#0b1220" opacity=".22" transform="translate(1.5 2.5)"/><rect x="-19" y="-10" width="38" height="20" rx="6" fill="' + a.c + '"/>' +
      '<path d="M7-8q4 8 0 16l-5-1.5v-13zM-14-7q-2 7 0 14l4-1v-12z" fill="#16233f" opacity=".85"/><path d="M17-8h2v4h-2zM17 4h2v4h-2z" fill="#fff6c9"/><path class="dg-brake" d="M-19-8h2.5v5h-2.5zM-19 3h2.5v5h-2.5z" fill="#ff3b3b"/>' +
      '<path class="dg-L" d="M13-11h6v4h-6zM-19-11h6v4h-6z" fill="#ffb300"/><path class="dg-R" d="M13 7h6v4h-6zM-19 7h6v4h-6z" fill="#ffb300"/></g>' +
      '<g class="dg-tag" data-i="' + i + '"><circle r="8.5" fill="#fff"/><text text-anchor="middle" y="4" font-size="11.5" font-weight="700" fill="#131b2b">' + a.n + '</text></g>';
  }
  var LAMP = '<g transform="translate(238 192)"><rect width="30" height="76" rx="8" fill="#131b2b"/><circle class="lp r" cx="15" cy="16" r="9"/><circle class="lp y" cx="15" cy="38" r="9"/><circle class="lp g" cx="15" cy="60" r="9"/></g>';

  /** Draws a scene in box. on(step, playing) is told about every change. -> { play, pause, go(step), step, stop } */
  function mount(box, sc, on) {
    box.innerHTML = '<svg class="dg" viewBox="' + (sc.box || '0 0 360 280') + '" aria-hidden="true" focusable="false">' + sc.base + sc.actors.map(function (a) { return '<path d="' + a.d + '" fill="none" class="dg-path"/>'; }).join('') + (sc.lights ? LAMP : '') + sc.actors.map(car).join('') + '</svg>';
    var svg = box.firstChild, paths = svg.querySelectorAll('.dg-path'), cars = svg.querySelectorAll('.dg-car'), tags = svg.querySelectorAll('.dg-tag');
    var len = [].map.call(paths, function (p) { return p.getTotalLength(); }), step = 0, playing = false, raf = 0, wait = 0, n = sc.steps.length;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function place(from, k) {      // k: 0..1 between step `from` and the next one
      var e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      sc.actors.forEach(function (a, i) {
        var p0 = a.p[from], p1 = a.p[Math.min(from + 1, n)], at = (p0 + (p1 - p0) * e) * len[i], p = paths[i].getPointAtLength(at), q = paths[i].getPointAtLength(Math.min(len[i], at + 1)), o = paths[i].getPointAtLength(Math.max(0, at - 1));
        var deg = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI;
        cars[i].setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ') rotate(' + deg + ') scale(' + (sc.size || 1) + ')'); tags[i].setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      });
    }
    function signals(s, moving) {
      sc.actors.forEach(function (a, i) { cars[i].classList.toggle('is-brake', (a.brake || []).indexOf(s) >= 0); cars[i].classList.toggle('is-L', !!moving && (a.blink || {})[s] === 'L'); cars[i].classList.toggle('is-R', !!moving && (a.blink || {})[s] === 'R'); });
      if (sc.lights) svg.setAttribute('data-light', sc.lights[s]);
    }
    function halt() { cancelAnimationFrame(raf); clearTimeout(wait); }
    function tell() { on(step, playing); }
    function run(to) {             // move from step to-1 to step to
      halt(); step = to; signals(to, true); tell();
      if (still) { place(to, 0); signals(to); return next(); }
      var t0 = 0;
      raf = requestAnimationFrame(function tick(t) {
        if (!document.body.contains(box)) return;
        t0 = t0 || t; var k = Math.min(1, (t - t0) / 2600); place(to - 1, k);
        if (k < 1) raf = requestAnimationFrame(tick); else { signals(to); next(); }
      });
    }
    function next() {
      if (!playing) return;
      if (step >= n) { playing = false; tell(); return; }
      wait = setTimeout(function () { if (document.body.contains(box)) run(step + 1); }, still ? 4500 : 2600);
    }
    place(0, 0); signals(0);
    return {
      get step() { return step; }, get playing() { return playing; },
      play: function () { playing = true; run(step >= n ? 1 : step + 1); },
      pause: function () { playing = false; halt(); place(step, 0); signals(step); tell(); },
      go: function (s) { playing = false; s = Math.max(0, Math.min(n, s)); if (s === step + 1) return run(s); halt(); step = s; place(s, 0); signals(s); tell(); },
      stop: function () { playing = false; halt(); }
    };
  }
  window.Diagrams = { list: SCENES, get: function (id) { return SCENES.find(function (s) { return s.id === id; }); }, forQuestion: function (qid) { return SCENES.find(function (s) { return s.qids.indexOf(qid) >= 0; }); }, mount: mount };
})();
