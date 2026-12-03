/* Smart School Kids: words and sentences in English, French and Kinyarwanda.
   Drafts: the French and Kinyarwanda texts should be read by a native speaker before wide release. */
(function () {
  'use strict';
  var K = window.K = window.K || {};

  var UI = {
    en: {
      title: 'Pre-Primary Smart School App', tagline: 'Play, learn and have fun!', hello: 'Hello! I am Kiki the crane.', askName: 'What is your name?', namePh: 'Your name', pickFriend: 'Pick your friend', whichClass: 'Which class are you in?',
      start: "Let's play!", play: 'Play', again: 'Play again', next: 'Next game', home: 'Home', stars: 'stars', back: 'Back', done: 'Done', check: 'Check', clear: 'Clear', undo: 'Undo', save: 'Save', saved: 'Saved!', download: 'Download', listen: 'Listen',
      n1: 'Nursery 1', n2: 'Nursery 2', n3: 'Nursery 3', welcomeBack: 'Welcome back, {n}!', friend: 'my friend', toNext: '{n} more stars for a new sticker', toNext1: '1 more star for a new sticker',
      praise: ['Great job!', 'Super!', 'Amazing!', 'You did it!', 'Well done!', 'Hooray!'], tryAgain: ['Try again!', 'Nearly! Look again.', 'Oops! Have another go.'], allDone: 'You finished!',
      myStickers: 'My stickers', newSticker: 'You won a new sticker!', locked: 'Win more stars to unlock', parents: 'Parents and teachers', gate: 'Hold the button for two seconds', gateHold: 'Hold here',
      sound: 'Sound', voice: 'Voice', calm: 'Calm mode (less movement)', language: 'Language', resetAll: 'Erase all progress', resetAsk: 'Erase all stars, stickers and pictures on this device?', privacy: 'Everything stays on this device. No account, no ads, no tracking.',
      getApp: 'Get the full Windows app for schools', install: 'Install this app', installIos: 'Tap Share, then Add to Home Screen.', progress: 'Progress', myPictures: 'My pictures', noPictures: 'Your saved pictures will appear here.',
      zone_letters: 'Letters', zone_numbers: 'Numbers', zone_shapes: 'Shapes and colours', zone_animals: 'Animals and memory', zone_create: 'Create and music',
      g_balloon: 'Balloon Pop', g_traceL: 'Trace the Letter', g_feed: 'Feed the Monster', g_count: 'How Many?', g_more: 'Which Has More?', g_path: 'Number Path', g_traceN: 'Trace the Number',
      g_sorter: 'Shape Sorter', g_splash: 'Colour Splash', g_pattern: 'Pattern Train', g_animals: 'Animal Friends', g_memory: 'Memory Match', g_paint: 'Magic Paint', g_piano: 'Piano Songs',
      p_balloon: 'Pop the letter {x}', p_traceL: 'Trace the letter {x} with your finger', p_feed: 'Feed me {n}!', p_count: 'How many?', p_more: 'Which has more?', p_path: 'Tap the numbers in order', p_traceN: 'Trace the number {x} with your finger',
      p_sorter: 'Drag each shape to its hole', p_splash: 'Tap the colour {x}', p_pattern: 'What comes next?', p_animals: 'Find the {x}', p_memory: 'Find the matching pairs', p_paint: 'Paint your own picture', p_piano: 'Play the song',
      yum: 'Yum! I am full!', tooMany: 'Only {n}, please!', pickPic: 'Pick a picture to colour', blank: 'Blank page', free: 'Free play', song1: 'Twinkle Twinkle', song2: 'Ode to Joy', song3: 'Mary had a little lamb', follow: 'Follow the light',
      games: 'games', gamesWorlds: '{n} games in {w} worlds', surprise: 'Surprise me!', skills: 'Skills', credit: 'Some pictures come from the REB Pre-Primary books (c) REB.', brush: 'Brush', bucket: 'Fill', eraser: 'Eraser', stamp: 'Stamp', size: 'Size', moves: 'moves'
    },
    fr: {
      title: 'Pre-Primary Smart School App', tagline: 'Joue, apprends et amuse-toi !', hello: 'Bonjour ! Je suis Kiki la grue.', askName: 'Comment tu t’appelles ?', namePh: 'Ton prénom', pickFriend: 'Choisis ton ami', whichClass: 'Dans quelle classe es-tu ?',
      start: 'On joue !', play: 'Jouer', again: 'Rejouer', next: 'Jeu suivant', home: 'Accueil', stars: 'étoiles', back: 'Retour', done: 'Terminé', check: 'Vérifier', clear: 'Effacer', undo: 'Annuler', save: 'Enregistrer', saved: 'Enregistré !', download: 'Télécharger', listen: 'Écouter',
      n1: 'Maternelle 1', n2: 'Maternelle 2', n3: 'Maternelle 3', welcomeBack: 'Content de te revoir, {n} !', friend: 'mon ami', toNext: 'Encore {n} étoiles pour un nouvel autocollant', toNext1: 'Encore 1 étoile pour un nouvel autocollant',
      praise: ['Bravo !', 'Super !', 'Génial !', 'Tu as réussi !', 'Bien joué !', 'Hourra !'], tryAgain: ['Essaie encore !', 'Presque ! Regarde bien.', 'Oups ! Encore un essai.'], allDone: 'Tu as terminé !',
      myStickers: 'Mes autocollants', newSticker: 'Tu as gagné un autocollant !', locked: 'Gagne des étoiles pour le débloquer', parents: 'Parents et enseignants', gate: 'Maintiens le bouton deux secondes', gateHold: 'Maintiens ici',
      sound: 'Son', voice: 'Voix', calm: 'Mode calme (moins de mouvement)', language: 'Langue', resetAll: 'Effacer toute la progression', resetAsk: 'Effacer toutes les étoiles, autocollants et images de cet appareil ?', privacy: 'Tout reste sur cet appareil. Pas de compte, pas de publicité, pas de suivi.',
      getApp: 'Obtenir l’application Windows complète pour les écoles', install: 'Installer cette application', installIos: 'Touchez Partager, puis Sur l’écran d’accueil.', progress: 'Progression', myPictures: 'Mes images', noPictures: 'Tes images enregistrées apparaîtront ici.',
      zone_letters: 'Lettres', zone_numbers: 'Nombres', zone_shapes: 'Formes et couleurs', zone_animals: 'Animaux et mémoire', zone_create: 'Créer et musique',
      g_balloon: 'Ballons', g_traceL: 'Trace la lettre', g_feed: 'Nourris le monstre', g_count: 'Combien ?', g_more: 'Lequel en a plus ?', g_path: 'Chemin des nombres', g_traceN: 'Trace le nombre',
      g_sorter: 'Tri des formes', g_splash: 'Couleurs', g_pattern: 'Train des motifs', g_animals: 'Amis animaux', g_memory: 'Mémoire', g_paint: 'Peinture magique', g_piano: 'Chansons au piano',
      p_balloon: 'Éclate la lettre {x}', p_traceL: 'Trace la lettre {x} avec ton doigt', p_feed: 'Donne-moi {n} !', p_count: 'Combien y en a-t-il ?', p_more: 'Lequel en a plus ?', p_path: 'Touche les nombres dans l’ordre', p_traceN: 'Trace le nombre {x} avec ton doigt',
      p_sorter: 'Glisse chaque forme dans son trou', p_splash: 'Touche la couleur {x}', p_pattern: 'Que vient-il ensuite ?', p_animals: 'Trouve : {x}', p_memory: 'Trouve les paires', p_paint: 'Peins ton propre dessin', p_piano: 'Joue la chanson',
      yum: 'Miam ! Je suis plein !', tooMany: 'Seulement {n}, s’il te plaît !', pickPic: 'Choisis un dessin à colorier', blank: 'Page blanche', free: 'Jeu libre', song1: 'Brille, brille petite étoile', song2: 'Ode à la joie', song3: 'Mary avait un petit agneau', follow: 'Suis la lumière',
      games: 'jeux', gamesWorlds: '{n} jeux dans {w} mondes', surprise: 'Surprends-moi !', skills: 'Compétences', credit: 'Certaines images viennent des livres REB du pré-primaire (c) REB.', brush: 'Pinceau', bucket: 'Remplir', eraser: 'Gomme', stamp: 'Tampon', size: 'Taille', moves: 'coups'
    },
    rw: {
      title: 'Pre-Primary Smart School App', tagline: 'Kina, wige kandi wishimishe!', hello: 'Muraho! Nitwa Kiki, umusambi.', askName: 'Witwa nde?', namePh: 'Izina ryawe', pickFriend: 'Hitamo incuti yawe', whichClass: 'Wiga mu wuhe mwaka?',
      start: 'Dukine!', play: 'Kina', again: 'Ongera ukine', next: 'Umukino ukurikira', home: 'Ahabanza', stars: 'inyenyeri', back: 'Subira inyuma', done: 'Byarangiye', check: 'Suzuma', clear: 'Siba byose', undo: 'Subiza inyuma', save: 'Bika', saved: 'Byabitswe!', download: 'Kuramo', listen: 'Umva',
      n1: 'Nursery 1', n2: 'Nursery 2', n3: 'Nursery 3', welcomeBack: 'Ikaze nanone, {n}!', friend: 'incuti yanjye', toNext: 'Hasigaye inyenyeri {n} ngo ubone ikirango gishya', toNext1: 'Hasigaye inyenyeri 1 ngo ubone ikirango gishya',
      praise: ['Wakoze neza!', 'Ni byiza cyane!', 'Uri intwari!', 'Warabikoze!', 'Komereza aho!', 'Hoyi hoyi!'], tryAgain: ['Ongera ugerageze!', 'Hafi! Ongera urebe.', 'Ayiwe! Ongera.'], allDone: 'Warangije!',
      myStickers: 'Ibirango byanjye', newSticker: 'Wabonye ikirango gishya!', locked: 'Ronka inyenyeri nyinshi ukibone', parents: 'Ababyeyi n’abarimu', gate: 'Kanda uhagarare amasegonda abiri', gateHold: 'Kanda hano',
      sound: 'Amajwi', voice: 'Ijwi', calm: 'Uburyo butuje (bidahinda cyane)', language: 'Ururimi', resetAll: 'Siba ibyo wagezeho byose', resetAsk: 'Gusiba inyenyeri, ibirango n’amashusho byose kuri iki gikoresho?', privacy: 'Byose bisigara kuri iki gikoresho. Nta konti, nta matangazo, nta gukurikirana.',
      getApp: 'Fata porogaramu yuzuye ya Windows y’amashuri', install: 'Shyira iyi porogaramu', installIos: 'Kanda Share, hanyuma Add to Home Screen.', progress: 'Aho ugeze', myPictures: 'Amashusho yanjye', noPictures: 'Amashusho wabitse azagaragara hano.',
      zone_letters: 'Inyuguti', zone_numbers: 'Imibare', zone_shapes: 'Ishusho n’amabara', zone_animals: 'Inyamaswa no kwibuka', zone_create: 'Guhanga n’umuziki',
      g_balloon: 'Ibaloni', g_traceL: 'Andika inyuguti', g_feed: 'Fungurira igisimba', g_count: 'Ni zingahe?', g_more: 'Ni iyihe nyinshi?', g_path: 'Inzira y’imibare', g_traceN: 'Andika umubare',
      g_sorter: 'Gushyira ishusho aho ihuye', g_splash: 'Amabara', g_pattern: 'Gari ya moshi y’imiterere', g_animals: 'Inshuti z’inyamaswa', g_memory: 'Kwibuka', g_paint: 'Gushushanya', g_piano: 'Indirimbo kuri piyano',
      p_balloon: 'Kanda inyuguti {x}', p_traceL: 'Andika inyuguti {x} ukoresheje urutoki', p_feed: 'Mpa {n}!', p_count: 'Ni zingahe?', p_more: 'Ni iyihe ifite byinshi?', p_path: 'Kanda imibare uko ikurikirana', p_traceN: 'Andika umubare {x} ukoresheje urutoki',
      p_sorter: 'Shyira buri shusho aho ihuye', p_splash: 'Kanda ibara {x}', p_pattern: 'Hakurikiraho iki?', p_animals: 'Shaka {x}', p_memory: 'Shaka ibihuje', p_paint: 'Shushanya ishusho yawe', p_piano: 'Kina indirimbo',
      yum: 'Biraryoshye! Nahaze!', tooMany: 'Ni {n} gusa, nyabuneka!', pickPic: 'Hitamo ishusho yo gusiga irangi', blank: 'Urupapuro rutarimo', free: 'Kina uko ushaka', song1: 'Inyenyeri nto', song2: 'Indirimbo y’ibyishimo', song3: 'Mariya n’intama ye', follow: 'Kurikira urumuri',
      games: 'imikino', gamesWorlds: 'Imikino {n} mu bice {w}', surprise: 'Nyereka umukino!', skills: 'Ubumenyi bwunguka', credit: 'Amashusho amwe yavuye mu bitabo bya REB by’inshuke (c) REB.', brush: 'Brosi', bucket: 'Uzuza', eraser: 'Gufuta', stamp: 'Kashe', size: 'Ingano', moves: 'ingendo'
    }
  };

  // words: [id, emoji, {en, fr, rw}] ; rw colour words not marked [rw?] are borrowed or to be reviewed
  K.ANIMALS = [
    ['lion', '🦁', { en: 'lion', fr: 'le lion', rw: 'intare' }], ['elephant', '🐘', { en: 'elephant', fr: 'l’éléphant', rw: 'inzovu' }],
    ['cow', '🐄', { en: 'cow', fr: 'la vache', rw: 'inka' }], ['dog', '🐕', { en: 'dog', fr: 'le chien', rw: 'imbwa' }],
    ['cat', '🐈', { en: 'cat', fr: 'le chat', rw: 'injangwe' }], ['hen', '🐔', { en: 'hen', fr: 'la poule', rw: 'inkoko' }],
    ['fish', '🐟', { en: 'fish', fr: 'le poisson', rw: 'ifi' }], ['bird', '🐦', { en: 'bird', fr: 'l’oiseau', rw: 'inyoni' }],
    ['rabbit', '🐇', { en: 'rabbit', fr: 'le lapin', rw: 'urukwavu' }], ['hippo', '🦛', { en: 'hippo', fr: 'l’hippopotame', rw: 'imvubu' }],
    ['monkey', '🐒', { en: 'monkey', fr: 'le singe', rw: 'inkende' }], ['gorilla', '🦍', { en: 'gorilla', fr: 'le gorille', rw: 'ingagi' }],
    ['goat', '🐐', { en: 'goat', fr: 'la chèvre', rw: 'ihene' }], ['sheep', '🐑', { en: 'sheep', fr: 'le mouton', rw: 'intama' }],
    ['pig', '🐖', { en: 'pig', fr: 'le cochon', rw: 'ingurube' }], ['leopard', '🐆', { en: 'leopard', fr: 'le léopard', rw: 'ingwe' }]
  ];
  K.COLOURS = [
    ['red', '#e03131', { en: 'red', fr: 'rouge', rw: 'umutuku' }], ['blue', '#1c7ed6', { en: 'blue', fr: 'bleu', rw: 'ubururu' }],
    ['green', '#2f9e44', { en: 'green', fr: 'vert', rw: 'icyatsi' }], ['yellow', '#fcc419', { en: 'yellow', fr: 'jaune', rw: 'umuhondo' }],
    ['orange', '#f76707', { en: 'orange', fr: 'orange', rw: 'orange' }], ['purple', '#7048e8', { en: 'purple', fr: 'violet', rw: 'violet' }],
    ['pink', '#e64980', { en: 'pink', fr: 'rose', rw: 'roza' }]
  ];
  K.NUMWORDS = {
    en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
    fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'],
    rw: ['zeru', 'rimwe', 'kabiri', 'gatatu', 'kane', 'gatanu', 'gatandatu', 'karindwi', 'umunani', 'icyenda', 'icumi']
  };
  K.SHAPES = [['circle', { en: 'circle', fr: 'cercle', rw: 'uruziga' }], ['square', { en: 'square', fr: 'carré', rw: 'kare' }], ['triangle', { en: 'triangle', fr: 'triangle', rw: 'mpandeshatu' }],
    ['star', { en: 'star', fr: 'étoile', rw: 'inyenyeri' }], ['heart', { en: 'heart', fr: 'cœur', rw: 'umutima' }]];
  K.FRUITS = ['🍎', '🍌', '🍇', '🍓', '🍊', '🍍'];
  K.STICKERS_MORE = '🍉🍇🍍🥕🌽🍩🍪🍭🎠🎡🎪🎯🎲🎸🎺🎻🚁⛵🚜🚲🚒🌷🌺🍄🐓🐑🐞🐙🦄🏖';
  K.AVATARS = ['🦁', '🐘', '🐒', '🐰', '🐯', '🐼', '🦋', '🐸'];
  K.STICKERS = ['⭐', '🌟', '🌈', '🌞', '🦁', '🐘', '🦋', '🐝', '🐞', '🐢', '🐬', '🦜', '🌻', '🌷', '🌳', '🍎',
    '🍌', '🍓', '🚀', '🚂', '🚌', '⚽', '🎨', '🎵', '🎈', '🎁', '🏆', '👑', '🧁', '🍦', '☀️', '🌙'];

  K.STICKERS = K.STICKERS.concat(Array.from(K.STICKERS_MORE));
  var cur = 'en';
  K.setLang = function (l) { cur = UI[l] ? l : 'en'; document.documentElement.lang = cur; };
  K.lang = function () { return cur; };
  K.t = function (k, vars) {
    var s = (UI[cur] && UI[cur][k] != null) ? UI[cur][k] : (UI.en[k] != null ? UI.en[k] : k);
    if (typeof s === 'string' && vars) Object.keys(vars).forEach(function (n) { s = s.split('{' + n + '}').join(vars[n]); });
    return s;
  };
  K.w = function (obj) { return obj[cur] || obj.en; };
  K.numWord = function (n) { return (K.NUMWORDS[cur] || K.NUMWORDS.en)[n] || String(n); };
  K.UI = UI;
})();
