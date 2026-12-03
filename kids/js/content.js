/* Pre-Primary Smart School App: the lessons. Worlds (domains), skills, vocabulary and every game description.
   The themes follow the REB Pre-Primary books: environment (water, soil, weather, light, plants, food), animals, my body and family,
   my school and village, communication and transport, health and hygiene, maths (groups, time, money, directions, shapes, patterns),
   arts and culture, and the REB Social-Emotional Learning framework. French and Kinyarwanda are drafts for native review. */
(function () {
  'use strict';
  var K = window.K, W = K.W, X = K.tx;

  /* ================= vocabulary: id, picture, English|French|Kinyarwanda ================= */
  K.ANIMALS.forEach(function (a) { W(a[0], a[1], a[2].en + '|' + a[2].fr + '|' + a[2].rw); });
  W('croc', '🐊', 'crocodile|le crocodile|ingona'); W('frog', '🐸', 'frog|la grenouille|igikeri');
  W('bee', '🐝', 'bee|l’abeille|inzuki'); W('butterfly', '🦋', 'butterfly|le papillon|ikinyugunyugu');
  W('mosquito', '🦟', 'mosquito|le moustique|umubu'); W('fly', '🪰', 'fly|la mouche|isazi');
  W('calf', '🐮', 'calf|le veau|inyana'); W('chick', '🐥', 'chick|le poussin|icyana cy’inkoko'); W('puppy', '🐶', 'puppy|le chiot|icyana cy’imbwa');
  W('kitten', '🐱', 'kitten|le chaton|icyana cy’injangwe'); W('piglet', '🐷', 'piglet|le porcelet|icyana cy’ingurube');
  W('milk', '🥛', 'milk|le lait|amata'); W('egg', '🥚', 'eggs|les œufs|amagi'); W('honey', '🍯', 'honey|le miel|ubuki'); W('wool', '🧶', 'wool|la laine|ubwoya'); W('meat', '🥩', 'meat|la viande|inyama');
  W('grass', '🌿', 'grass|l’herbe|ubwatsi'); W('maize', '🌽', 'maize|le maïs|ibigori'); W('carrot', '🥕', 'carrot|la carotte|karoti'); W('banana', '🍌', 'banana|la banane|umuneke');
  W('bone', '🦴', 'bone|l’os|igufwa'); W('flower', '🌸', 'flower|la fleur|ururabo');
  W('mango', '🥭', 'mango|la mangue|umwembe'); W('orange', '🍊', 'orange|l’orange|icunga'); W('pineapple', '🍍', 'pineapple|l’ananas|inanasi'); W('avocado', '🥑', 'avocado|l’avocat|avoka');
  W('apple', '🍎', 'apple|la pomme|pome'); W('grapes', '🍇', 'grapes|le raisin|imizabibu'); W('tomato', '🍅', 'tomato|la tomate|inyanya'); W('potato', '🥔', 'potato|la pomme de terre|ibirayi');
  W('sweetpotato', '🍠', 'sweet potato|la patate douce|ibijumba'); W('groundnut', '🥜', 'groundnuts|les arachides|ubunyobwa'); W('rice', '🍚', 'rice|le riz|umuceri'); W('bread', '🍞', 'bread|le pain|umugati');
  W('cabbage', '🥬', 'cabbage|le chou|amashu'); W('cucumber', '🥒', 'cucumber|le concombre|concombre');
  W('water', '💧', 'water|l’eau|amazi'); W('tea', '☕', 'tea|le thé|icyayi'); W('juice', '🍹', 'juice|le jus|umutobe'); W('soda', '🥤', 'soda|la boisson gazeuse|soda');
  W('cake', '🍰', 'cake|le gâteau|keke'); W('sweets', '🍬', 'sweets|les bonbons|bombo'); W('chips', '🍟', 'chips|les frites|ifiriti');
  W('tree', '🌳', 'tree|l’arbre|igiti'); W('seed', '🌰', 'seed|la graine|imbuto'); W('sprout', '🌱', 'sprout|la pousse|igimera gito'); W('plant', '🌿', 'plant|la plante|igimera');
  W('leaf', '🍃', 'leaf|la feuille|ikibabi'); W('fruit', '🍎', 'fruit|le fruit|imbuto');
  W('sun', '☀️', 'sun|le soleil|izuba'); W('rain', '🌧️', 'rain|la pluie|imvura'); W('wind', '💨', 'wind|le vent|umuyaga'); W('cloud', '☁️', 'clouds|les nuages|ibicu');
  W('storm', '⛈️', 'thunder|le tonnerre|inkuba'); W('rainbow', '🌈', 'rainbow|l’arc-en-ciel|umukororombya'); W('moon', '🌙', 'moon|la lune|ukwezi'); W('star', '⭐', 'star|l’étoile|inyenyeri');
  W('umbrella', '☂️', 'umbrella|le parapluie|umutaka'); W('hat', '👒', 'hat|le chapeau|ingofero'); W('jacket', '🧥', 'jacket|la veste|ikoti');
  W('lamp', '💡', 'lamp|la lampe|itara'); W('candle', '🕯️', 'candle|la bougie|buji'); W('fire', '🔥', 'fire|le feu|umuriro'); W('torch', '🔦', 'torch|la torche|itoroshi');
  W('book', '📖', 'book|le livre|igitabo'); W('ball', '⚽', 'ball|le ballon|umupira'); W('shoe', '👟', 'shoe|la chaussure|inkweto'); W('pencil', '✏️', 'pencil|le crayon|ikaramu'); W('bag', '🎒', 'bag|le sac|isakoshi');
  W('river', '🏞️', 'river|la rivière|umugezi'); W('lake', '🌊', 'lake|le lac|ikiyaga'); W('tap', '🚰', 'tap|le robinet|robine');
  // senses and body
  W('see', '👁️', 'to see|voir|kureba'); W('hear', '🔊', 'to hear|entendre|kumva'); W('smell', '🌸', 'to smell|sentir|kunuka'); W('taste', '😋', 'to taste|goûter|kuryoherwa'); W('touch', '🤲', 'to touch|toucher|gukoraho');
  W('eyes', '👀', 'eyes|les yeux|amaso'); W('ears', '👂', 'ears|les oreilles|amatwi'); W('nose', '👃', 'nose|le nez|izuru'); W('tongue', '👅', 'tongue|la langue|ururimi'); W('hand', '✋', 'hand|la main|ikiganza');
  // family, school, home
  W('mum', '👩', 'mum|maman|mama'); W('dad', '👨', 'dad|papa|papa'); W('grandma', '👵', 'grandmother|la grand-mère|nyogokuru'); W('grandpa', '👴', 'grandfather|le grand-père|sogokuru');
  W('baby', '👶', 'baby|le bébé|uruhinja'); W('boy', '👦', 'boy|le garçon|umuhungu'); W('girl', '👧', 'girl|la fille|umukobwa');
  W('notebook', '📓', 'notebook|le cahier|ikayi'); W('scissors', '✂️', 'scissors|les ciseaux|imikasi'); W('chair', '🪑', 'chair|la chaise|intebe');
  W('plate', '🍽️', 'plate|l’assiette|isahani'); W('cup', '🥛', 'cup|la tasse|igikombe'); W('spoon', '🥄', 'spoon|la cuillère|ikiyiko'); W('pan', '🍳', 'pan|la poêle|isafuriya');
  W('bed', '🛏️', 'bed|le lit|igitanda'); W('shirt', '👕', 'shirt|la chemise|ishati');
  W('school', '🏫', 'school|l’école|ishuri'); W('clinic', '🏥', 'health centre|le centre de santé|ivuriro'); W('market', '🏬', 'market|le marché|isoko'); W('farm', '🌾', 'field|le champ|umurima'); W('church', '⛪', 'church|l’église|urusengero');
  W('teacher', '👩‍🏫', 'teacher|l’enseignante|umwarimu'); W('doctor', '👩‍⚕️', 'doctor|le médecin|umuganga'); W('farmer', '👨‍🌾', 'farmer|l’agriculteur|umuhinzi'); W('trader', '🛒', 'trader|le commerçant|umucuruzi'); W('builder', '👷', 'builder|le maçon|umwubatsi');
  W('hoe', '⛏️', 'hoe|la houe|isuka'); W('hammer', '🔨', 'hammer|le marteau|inyundo'); W('syringe', '💉', 'injection|la piqûre|urushinge');
  W('car', '🚗', 'car|la voiture|imodoka'); W('bus', '🚌', 'bus|le bus|bisi'); W('bike', '🚲', 'bicycle|le vélo|igare'); W('moto', '🏍️', 'motorbike|la moto|moto'); W('truck', '🚚', 'truck|le camion|ikamyo'); W('train', '🚆', 'train|le train|gari ya moshi');
  W('plane', '✈️', 'aeroplane|l’avion|indege'); W('boat', '⛵', 'boat|le bateau|ubwato');
  W('phone', '📱', 'phone|le téléphone|telefoni'); W('radio', '📻', 'radio|la radio|radiyo'); W('tv', '📺', 'television|la télévision|televiziyo'); W('letter', '✉️', 'letter|la lettre|ibaruwa'); W('computer', '💻', 'computer|l’ordinateur|mudasobwa');
  // feelings, safety, music
  W('happy', '😀', 'happy|content|wishimye'); W('sad', '😢', 'sad|triste|ababaye'); W('angry', '😠', 'angry|en colère|urakaye'); W('scared', '😨', 'scared|effrayé|ufite ubwoba'); W('sleepy', '😴', 'sleepy|endormi|ufite ibitotsi');
  W('knife', '🔪', 'knife|le couteau|icyuma'); W('medicine', '💊', 'medicine|le médicament|imiti'); W('plug', '🔌', 'electric plug|la prise|amashanyarazi');
  W('drum', '🥁', 'drum|le tambour|ingoma'); W('guitar', '🎸', 'guitar|la guitare|gitari'); W('bell', '🔔', 'bell|la cloche|inzogera'); W('pianoi', '🎹', 'piano|le piano|piyano'); W('mic', '🎤', 'microphone|le micro|mikoro'); W('violin', '🎻', 'violin|le violon|vayolo');
  // time of day
  W('owl', '🦉', 'owl|le hibou|igihunyira'); W('rooster', '🐓', 'rooster|le coq|isake'); W('sleeping', '😴', 'sleeping|dormir|gusinzira');
  // shapes
  W('s_circle', '⚪', 'circle|le cercle|uruziga'); W('s_triangle', '🔺', 'triangle|le triangle|mpandeshatu'); W('s_square', '⬜', 'square|le carré|mpandenye'); W('s_star', '⭐', 'star|l’étoile|inyenyeri'); W('s_heart', '❤️', 'heart|le cœur|umutima');
  W('pizza', '🍕', 'pizza slice|la part de pizza|pizza'); W('gift', '🎁', 'gift|le cadeau|impano'); W('door', '🚪', 'door|la porte|urugi');
  // colours (hearts are the colour pictures)
  W('c_red', '❤️', 'red|rouge|umutuku'); W('c_blue', '💙', 'blue|bleu|ubururu'); W('c_green', '💚', 'green|vert|icyatsi'); W('c_yellow', '💛', 'yellow|jaune|umuhondo'); W('c_orange', '🧡', 'orange|orange|orange'); W('c_purple', '💜', 'purple|violet|violet');
  W('strawberry', '🍓', 'strawberry|la fraise|ifarase'); W('lemon', '🍋', 'lemon|le citron|indimu'); W('sky', '☁️', 'sky|le ciel|ijuru');

  /* ================= skills ================= */
  K.SKILLS = {
    letters: 'Letters and reading|Lettres et lecture|Inyuguti no gusoma', vocab: 'Words and talking|Mots et expression|Amagambo no kuvuga', listen: 'Listening|Écouter|Kumva',
    counting: 'Counting|Compter|Kubara', addsub: 'Adding and taking away|Additionner et soustraire|Guteranya no gukuramo', sharing: 'Sharing equally|Partager|Kugabanya', money: 'Money|L’argent|Amafaranga',
    time: 'Time|Le temps|Igihe', direction: 'Directions|Les directions|Amerekezo', compare: 'Comparing|Comparer|Kugereranya', shapes: 'Shapes|Les formes|Amashushongero', colours: 'Colours|Les couleurs|Amabara',
    patterns: 'Patterns|Les suites logiques|Uruhererekane', memory: 'Memory|La mémoire|Kwibuka', logic: 'Thinking and sorting|Réfléchir et classer|Gutekereza no gutandukanya',
    science: 'Nature and science|Nature et sciences|Ibidukikije', health: 'Health and hygiene|Santé et hygiène|Ubuzima n’isuku', body: 'My body|Mon corps|Umubiri wanjye',
    social: 'Family and community|Famille et communauté|Umuryango n’aho dutuye', emotion: 'Feelings|Les émotions|Ibyiyumvo', safety: 'Staying safe|Sécurité|Umutekano',
    kindness: 'Kindness and manners|Gentillesse et politesse|Ineza n’ikinyabupfura', motor: 'Hands and fingers|Mains et doigts|Gukoresha intoki', move: 'Moving the body|Bouger le corps|Imiyego y’umubiri',
    music: 'Music and rhythm|Musique et rythme|Umuziki n’injyana', creative: 'Creating|Créer|Guhanga'
  };

  /* ================= worlds (domains) ================= */
  var WORLDS = [
    { id: 'letters', c: '#f06595', d: '#c2255c', t: 'Letters and Words|Lettres et mots|Inyuguti n’amagambo', about: 'Language: letters, sounds, words and polite talk|Langage : lettres, sons, mots et politesse|Ururimi: inyuguti, amagambo n’imvugo nziza' },
    { id: 'numbers', c: '#4c6ef5', d: '#364fc7', t: 'Numbers and Maths|Nombres et maths|Imibare', about: 'Imibare: counting, adding, money, time and directions|Imibare : compter, additionner, argent, temps et directions|Imibare: kubara, guteranya, amafaranga, igihe n’amerekezo' },
    { id: 'shapes', c: '#fd7e14', d: '#d9480f', t: 'Shapes, Colours and Patterns|Formes, couleurs et suites|Amashushongero, amabara n’uruhererekane', about: 'Thinking: shapes, colours, patterns and memory|Réflexion : formes, couleurs, suites et mémoire|Gutekereza: amashushongero, amabara, uruhererekane no kwibuka' },
    { id: 'animals', c: '#40c057', d: '#2b8a3e', t: 'Animals|Animaux|Inyamaswa n’amatungo', about: 'Farm animals, wild animals, insects and where they live|Animaux de la ferme, sauvages, insectes et leurs habitats|Amatungo, inyamaswa zo mu gasozi, udusimba n’aho ziba' },
    { id: 'nature', c: '#15aabf', d: '#0b7285', t: 'Plants, Water and Weather|Plantes, eau et météo|Ibimera, amazi n’ikirere', about: 'Environment: plants, food, water, weather and light|Environnement : plantes, nourriture, eau, météo et lumière|Ibidukikije: ibimera, ibiribwa, amazi, ikirere n’urumuri' },
    { id: 'body', c: '#fa5252', d: '#c92a2a', t: 'My Body and Health|Mon corps et ma santé|Umubiri wanjye n’ubuzima', about: 'Ibonezabuzima: body, hygiene, healthy food and moving|Santé : corps, hygiène, alimentation saine et mouvement|Ibonezabuzima: umubiri, isuku, imirire myiza n’imiyego' },
    { id: 'community', c: '#20c997', d: '#087f5b', t: 'Family, School and Community|Famille, école et communauté|Umuryango, ishuri n’aho dutuye', about: 'My family, my school, my village and my country|Ma famille, mon école, mon village et mon pays|Umuryango wanjye, ishuri, umudugudu n’igihugu cyanjye' },
    { id: 'feelings', c: '#be4bdb', d: '#862e9c', t: 'Feelings and Friends|Émotions et amis|Ibyiyumvo n’inshuti', about: 'Social and emotional learning: feelings, kindness, safety|Apprentissage socio-émotionnel : émotions, gentillesse, sécurité|Ibyiyumvo, ineza n’umutekano' },
    { id: 'create', c: '#845ef7', d: '#5f3dc4', t: 'Arts, Music and Movement|Arts, musique et mouvement|Ubugeni, umuziki n’imikino', about: 'Ubugeni n’umuco: painting, music, dance and rhythm|Arts et culture : peinture, musique, danse et rythme|Ubugeni n’umuco: gushushanya, umuziki, kubyina n’injyana' }
  ];

  /* ================= banks used by several games ================= */
  var FARM = ['cow', 'goat', 'sheep', 'pig', 'hen', 'rabbit', 'dog', 'cat'], WILD = ['lion', 'elephant', 'leopard', 'gorilla', 'monkey', 'hippo'];
  var FRUITS = ['banana', 'mango', 'orange', 'pineapple', 'avocado', 'apple', 'grapes', 'lemon', 'strawberry'], VEG = ['carrot', 'tomato', 'potato', 'sweetpotato', 'cabbage', 'maize', 'cucumber'];
  var HEALTHY = ['banana', 'mango', 'carrot', 'avocado', 'egg', 'milk', 'water', 'fish', 'sweetpotato', 'maize', 'orange', 'tomato'], SOMETIMES = ['cake', 'sweets', 'soda', 'chips'];
  var DRINKS = ['water', 'milk', 'tea', 'juice', 'soda'];
  var SCHOOLTHINGS = ['book', 'pencil', 'notebook', 'bag', 'scissors', 'chair'];
  var NOTLIGHT = ['book', 'ball', 'shoe', 'pencil', 'bag', 'hat'];
  var TIMEFOR = X('Choose the right picture|Choisis la bonne image|Hitamo ishusho nziza');

  /* ================= games =================
     G(id, world, skill, picture, 'English|Français|Kinyarwanda title', engine, settings) */
  var LIST = [];
  function G(id, world, skill, e, title, type, cfg) { LIST.push({ id: id, world: world, skill: skill, e: e, title: title, type: type, cfg: cfg }); }

  /* --- Letters and Words --- */
  G('firstletter', 'letters', 'letters', '🔤', 'First Letter|Première lettre|Inyuguti ya mbere', 'firstletter', { prompt: X('What is the first letter of this word?|Quelle est la première lettre de ce mot ?|Ni iyihe nyuguti itangira iri jambo?'), bank: ['mum','dad','moto','bus','phone','radio','tv','computer','candle','soda','cake','carrot','avocado','apple','banana','cat','dog','fish','goat','lion','moon','sun','tree','pig','hen','mango','bed','book','ball','hat'] });
  G('missingletter', 'letters', 'letters', '🧩', 'Missing Letter|Lettre manquante|Inyuguti ibuze', 'missingletter', { prompt: X('Which letter is missing?|Quelle lettre manque ?|Ni iyihe nyuguti ibuze?'), bank: ['mum','dad','moto','bus','phone','radio','tv','computer','candle','soda','cake','carrot','avocado','apple','banana','cat','dog','fish','goat','lion','moon','sun','tree','pig','hen','mango','bed','book','ball','hat'] });
  G('bigsmall', 'letters', 'letters', '🔠', 'Big and Small Letters|Majuscules et minuscules|Inyuguti nini n’into', 'match', { n: [3, 4, 5], prompt: X('Match the big and small letter|Associe la grande et la petite lettre|Huza inyuguti nini n’into'), pairs: 'ABCDEFGHIJKLMNOPRSTUY'.split('').map(function (l) { return [l, l.toLowerCase()]; }) });
  G('alphabet', 'letters', 'letters', '🔡', 'Alphabet Order|Ordre de l’alphabet|Gutondeka inyuguti', 'order', { prompt: X('Put the letters in order|Mets les lettres dans l’ordre|Tondeka inyuguti'), seqs: ['ABCDE', 'FGHIJ', 'KLMNO', 'PRSTU'].map(function (s) { return { t: X(s.charAt(0) + ' ... ' + s.charAt(4)), s: s.split('').map(function (l) { return { t: l }; }) }; }) });
  G('readword', 'letters', 'vocab', '📖', 'Read the Word|Lis le mot|Soma ijambo', 'name', { prompt: X('Which word is this?|Quel est ce mot ?|Ni iryahe jambo?'), bank: ['cow', 'hen', 'mango', 'banana', 'tree', 'sun', 'book', 'ball', 'car', 'fish', 'goat', 'bed'] });
  G('greetings', 'letters', 'vocab', '👋', 'Greetings|Salutations|Indamutso', 'quiz', { qs: [
    { p: '🌅', q: X('What do we say in the morning?|Que dit-on le matin ?|Tuvuga iki mu gitondo?'), a: [{ t: X('Good morning|Bonjour|Mwaramutse'), ok: true }, { t: X('Good night|Bonne nuit|Muramuke') }, { t: X('Goodbye|Au revoir|Murabeho') }] },
    { p: '🌇', q: X('What do we say in the evening?|Que dit-on le soir ?|Tuvuga iki nimugoroba?'), a: [{ t: X('Good evening|Bonsoir|Mwiriwe'), ok: true }, { t: X('Good morning|Bonjour|Mwaramutse') }, { t: X('Thank you|Merci|Murakoze') }] },
    { p: '🌙', q: X('What do we say before sleeping?|Que dit-on avant de dormir ?|Tuvuga iki mbere yo kuryama?'), a: [{ t: X('Good night|Bonne nuit|Muramuke'), ok: true }, { t: X('Good morning|Bonjour|Mwaramutse') }, { t: X('Hello|Salut|Muraho') }] },
    { p: '🎁', q: X('Someone gives you a gift. What do you say?|On te donne un cadeau. Que dis-tu ?|Baguhaye impano. Uvuga iki?'), a: [{ t: X('Thank you|Merci|Murakoze'), ok: true }, { t: X('Goodbye|Au revoir|Murabeho') }, { t: X('Sorry|Pardon|Mbabarira') }] },
    { p: '🤝', q: X('You meet a friend. What do you say?|Tu rencontres un ami. Que dis-tu ?|Uhuye n’inshuti. Uvuga iki?'), a: [{ t: X('Hello|Bonjour|Muraho'), ok: true }, { t: X('Good night|Bonne nuit|Muramuke') }, { t: X('Thank you|Merci|Murakoze') }] },
    { p: '👋', q: X('You are leaving. What do you say?|Tu pars. Que dis-tu ?|Uragiye. Uvuga iki?'), a: [{ t: X('Goodbye|Au revoir|Murabeho'), ok: true }, { t: X('Good morning|Bonjour|Mwaramutse') }, { t: X('Hello|Salut|Muraho') }] }
  ] });

  /* --- Numbers and Maths --- */
  G('groups', 'numbers', 'logic', '🧺', 'Make Groups|Fais des groupes|Gukora ibirundo', 'sort', { prompt: X('Put the same kinds together|Mets ensemble les mêmes choses|Shyira hamwe ibintu bisa'), per: [4, 6, 6], bins: [{ id: 'f', e: '🍎', t: X('Fruits|Fruits|Imbuto') }, { id: 'a', e: '🐘', t: X('Animals|Animaux|Inyamaswa') }, { id: 'v', e: '🚗', t: X('Vehicles|Véhicules|Ibinyabiziga') }], items: [].concat(['banana', 'mango', 'orange', 'apple', 'pineapple'].map(function (i) { return [i, 'f']; }), ['cow', 'lion', 'hen', 'elephant', 'goat'].map(function (i) { return [i, 'a']; }), ['car', 'bus', 'bike', 'plane', 'train'].map(function (i) { return [i, 'v']; })) });
  G('add', 'numbers', 'addsub', '➕', 'Add It|Additionne|Guteranya', 'add', { prompt: X('How many altogether?|Combien en tout ?|Ni zingahe zose hamwe?'), bank: ['apple', 'banana', 'fish', 'star', 'hen'] });
  G('sub', 'numbers', 'addsub', '➖', 'Take Away|Retire|Gukuramo', 'sub', { prompt: X('How many are left?|Combien en reste-t-il ?|Hasigaye zingahe?'), bank: ['apple', 'banana', 'fish', 'star', 'hen'] });
  G('share', 'numbers', 'sharing', '🍰', 'Share Fairly|Partage équitablement|Kugabanya', 'share', { prompt: X('Share the {n} things so each child gets the same|Partage les {n} objets en parts égales|Gabanya ibintu {n} buri mwana abone bingana'), bank: ['apple', 'banana', 'mango', 'orange'] });
  G('missing', 'numbers', 'counting', '❓', 'Missing Number|Nombre manquant|Umubare ubuze', 'missing', { prompt: X('Which number is missing?|Quel nombre manque ?|Ni uwuhe mubare ubuze?') });
  G('nextnum', 'numbers', 'counting', '🔢', 'Before and After|Avant et après|Mbere na nyuma', 'nextnum', { after: X('What comes after {x}?|Que vient-il après {x} ?|Hakurikiraho iki nyuma ya {x}?'), before: X('What comes before {x}?|Que vient-il avant {x} ?|Hari iki mbere ya {x}?') });
  G('money', 'numbers', 'money', '💰', 'Pay with Coins|Paie avec des pièces|Kwishyura n’ibiceri', 'money', { prompt: X('Pay exactly {n} francs|Paie exactement {n} francs|Ishyura amafaranga {n} neza' ) });
  G('clock', 'numbers', 'time', '🕒', 'What Time Is It?|Quelle heure est-il ?|Ni saa zingahe?', 'clock', { prompt: X('What time does the clock show?|Quelle heure montre l’horloge ?|Isaha yerekana saa zingahe?') });
  G('daynight', 'numbers', 'time', '🌗', 'Day or Night?|Jour ou nuit ?|Amanywa cyangwa ijoro?', 'sort', { prompt: X('Does it happen in the day or at night?|Cela arrive-t-il le jour ou la nuit ?|Biba ku manywa cyangwa nijoro?'), per: [4, 6, 6], bins: [{ id: 'd', e: '☀️', t: X('Day|Jour|Amanywa') }, { id: 'n', e: '🌙', t: X('Night|Nuit|Ijoro') }], items: [['sun', 'd'], ['rooster', 'd'], ['school', 'd'], ['ball', 'd'], ['bee', 'd'], ['butterfly', 'd'], ['moon', 'n'], ['star', 'n'], ['owl', 'n'], ['sleeping', 'n'], ['lamp', 'n'], ['bed', 'n']] });
  G('weekdays', 'numbers', 'time', '📅', 'Days of the Week|Jours de la semaine|Iminsi y’icyumweru', 'order', { prompt: X('Put the days in order|Mets les jours dans l’ordre|Tondeka iminsi'), seqs: [
    { s: [{ n: X('Monday|lundi|kuwa mbere') }, { n: X('Tuesday|mardi|kuwa kabiri') }, { n: X('Wednesday|mercredi|kuwa gatatu') }, { n: X('Thursday|jeudi|kuwa kane') }] },
    { s: [{ n: X('Thursday|jeudi|kuwa kane') }, { n: X('Friday|vendredi|kuwa gatanu') }, { n: X('Saturday|samedi|kuwa gatandatu') }, { n: X('Sunday|dimanche|ku cyumweru') }] }] });
  G('where', 'numbers', 'direction', '🧭', 'Where Is It?|Où est-il ?|Biri he?', 'quiz', { gen: function () {
    var dirs = [['l', '⬅️', X('on the left|à gauche|ibumoso'), 0, 1], ['r', '➡️', X('on the right|à droite|iburyo'), 2, 1], ['u', '⬆️', X('above|au-dessus|hejuru'), 1, 0], ['d', '⬇️', X('below|en dessous|hasi'), 1, 2]], t = K.pick(dirs);
    var cells = ''; for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) cells += '<i>' + (r === 1 && c === 1 ? K.em('🐱') : (r === t[4] && c === t[3] ? K.em('⚽') : '')) + '</i>';
    return { q: X('Where is the ball, compared with the cat?|Où est le ballon par rapport au chat ?|Umupira uri he ugereranyije n’injangwe?'), p: '<div class="whereboard">' + cells + '</div>', a: dirs.map(function (d) { return { e: d[1], t: d[2], ok: d[0] === t[0] }; }) };
  } });
  G('size', 'numbers', 'compare', '📏', 'Big or Small?|Grand ou petit ?|Kinini cyangwa gito?', 'compare', { big: X('Tap the bigger one|Touche le plus grand|Kanda igikuru'), small: X('Tap the smaller one|Touche le plus petit|Kanda igito'), bank: ['cow', 'hen', 'fish', 'apple', 'tree', 'car', 'cat'] });

  /* --- Shapes, Colours and Patterns --- */
  G('shapehunt', 'shapes', 'shapes', '🔍', 'Shape Hunt|Chasse aux formes|Gushaka amashushongero', 'hunt', { mode: 'shapes', prompt: X('Tap every {x}|Touche chaque {x}|Kanda buri {x}') });
  G('shapeobjects', 'shapes', 'shapes', '⚽', 'Shapes Around Us|Formes autour de nous|Amashusho tubona', 'relate', { prompt: X('Which shape is the {x}?|Quelle forme a : {x} ?|{x} ifite ishusho iyihe?'), pairs: [['ball', 's_circle'], ['pizza', 's_triangle'], ['gift', 's_square'], ['sun', 's_circle'], ['star', 's_star'], ['door', 's_square']] });
  G('colourfruit', 'shapes', 'colours', '🍌', 'What Colour?|Quelle couleur ?|Ni irihe bara?', 'relate', { prompt: X('What colour is the {x}?|De quelle couleur est : {x} ?|{x} ni irihe bara?'), n: [3, 3, 4], pairs: [['banana', 'c_yellow'], ['tomato', 'c_red'], ['avocado', 'c_green'], ['sky', 'c_blue'], ['orange', 'c_orange'], ['grapes', 'c_purple'], ['strawberry', 'c_red'], ['lemon', 'c_yellow']] });
  G('mixcolours', 'shapes', 'colours', '🎨', 'Mix Colours|Mélange les couleurs|Kuvanga amabara', 'quiz', { gen: function () {
    var mixes = [['#e03131', '#fcc419', 'o', X('Orange|Orange|Orange')], ['#1c7ed6', '#fcc419', 'g', X('Green|Vert|Icyatsi')], ['#e03131', '#1c7ed6', 'p', X('Purple|Violet|Violet')]], m = K.pick(mixes);
    function dot(c) { return '<i class="mixdot" style="background:' + c + '"></i>'; }
    var cols = { o: '#f76707', g: '#2f9e44', p: '#7048e8', r: '#e03131', b: '#1c7ed6', y: '#fcc419' }, names = { o: m[3], g: X('Green|Vert|Icyatsi'), p: X('Purple|Violet|Violet') }, keys = ['o', 'g', 'p'];
    return { q: X('What colour do we make?|Quelle couleur obtient-on ?|Tuvanga irihe bara?'), p: '<div class="mixrow">' + dot(m[0]) + '<b>+</b>' + dot(m[1]) + '<b>=</b><i class="mixdot q">?</i></div>', a: keys.map(function (k) { return { h: dot(cols[k]), t: k === m[2] ? m[3] : names[k], ok: k === m[2] }; }) };
  } });
  G('copybeads', 'shapes', 'patterns', '📿', 'Copy the Beads|Copie les perles|Kwigana imirimbo', 'copy', { prompt: X('Make the same row of beads|Fais la même rangée de perles|Kora umurongo w’imirimbo umeze nk’uyu'), colors: ['#e03131', '#1c7ed6', '#fcc419', '#40c057', '#7048e8'] });
  G('echo', 'shapes', 'memory', '💡', 'Colour Echo|Écho des couleurs|Gusubiramo amabara', 'echo', { watch: X('Watch and listen|Regarde et écoute|Reba kandi wumve'), go: X('Your turn! Repeat it|À toi ! Répète|Ni wowe! Subiramo'), pads: [{ c: '#e03131', f: 262 }, { c: '#1c7ed6', f: 330 }, { c: '#40c057', f: 392 }, { c: '#fcc419', f: 523 }] });
  G('sortcolour', 'shapes', 'colours', '❤️', 'Sort by Colour|Trie par couleur|Gutondeka ukurikije ibara', 'sort', { prompt: X('Put each picture in its colour box|Mets chaque image dans la boîte de sa couleur|Shyira buri shusho mu gasanduku k’ibara ryayo'), per: [4, 6, 6], bins: [{ id: 'r', e: '❤️', t: X('Red|Rouge|Umutuku') }, { id: 'y', e: '💛', t: X('Yellow|Jaune|Umuhondo') }, { id: 'g', e: '💚', t: X('Green|Vert|Icyatsi') }], items: [['apple', 'r'], ['tomato', 'r'], ['strawberry', 'r'], ['banana', 'y'], ['lemon', 'y'], ['chick', 'y'], ['frog', 'g'], ['leaf', 'g'], ['cucumber', 'g'], ['tree', 'g']] });

  /* --- Animals --- */
  G('babies', 'animals', 'science', '🐣', 'Mothers and Babies|Mamans et petits|Inyamaswa n’ibyana byazo', 'relate', { prompt: X('Find the baby of the {x}|Trouve le petit de : {x}|Shaka icyana cya {x}'), pairs: [['cow', 'calf'], ['hen', 'chick'], ['dog', 'puppy'], ['cat', 'kitten'], ['pig', 'piglet']] });
  G('gifts', 'animals', 'science', '🥛', 'What Animals Give Us|Ce que donnent les animaux|Akamaro k’amatungo', 'relate', { prompt: X('What does the {x} give us?|Que nous donne : {x} ?|{x} iduha iki?'), pairs: [['cow', 'milk'], ['hen', 'egg'], ['bee', 'honey'], ['sheep', 'wool'], ['pig', 'meat'], ['goat', 'milk']] });
  G('homes', 'animals', 'science', '🏠', 'Where Do They Live?|Où vivent-ils ?|Ziba he?', 'sort', { prompt: X('Where does each animal live?|Où vit chaque animal ?|Buri nyamaswa iba he?'), per: [4, 6, 6], bins: [{ id: 'w', e: '🌊', t: X('In water|Dans l’eau|Mu mazi') }, { id: 'l', e: '🌳', t: X('On land|Sur terre|Ku butaka') }, { id: 'a', e: '☁️', t: X('In the sky|Dans le ciel|Mu kirere') }], items: [['fish', 'w'], ['croc', 'w'], ['frog', 'w'], ['cow', 'l'], ['lion', 'l'], ['elephant', 'l'], ['goat', 'l'], ['bird', 'a'], ['butterfly', 'a'], ['bee', 'a']] });
  G('wildfarm', 'animals', 'science', '🦁', 'Farm or Wild?|Ferme ou sauvage ?|Amatungo cyangwa inyamaswa zo mu gasozi?', 'sort', { prompt: X('Is it a farm animal or a wild animal?|Animal de la ferme ou sauvage ?|Ni itungo cyangwa inyamaswa yo mu gasozi?'), per: [4, 6, 8], bins: [{ id: 'f', e: '🏡', t: X('Farm animals|Animaux de la ferme|Amatungo') }, { id: 'w', e: '🌿', t: X('Wild animals|Animaux sauvages|Inyamaswa zo mu gasozi') }], items: FARM.map(function (i) { return [i, 'f']; }).concat(WILD.map(function (i) { return [i, 'w']; })) });
  G('eats', 'animals', 'science', '🍽️', 'What Do They Eat?|Que mangent-ils ?|Zirya iki?', 'relate', { prompt: X('What does the {x} eat?|Que mange : {x} ?|{x} irya iki?'), pairs: [['cow', 'grass'], ['hen', 'maize'], ['rabbit', 'carrot'], ['monkey', 'banana'], ['cat', 'fish'], ['bee', 'flower'], ['goat', 'leaf']] });
  G('insects', 'animals', 'science', '🐝', 'Helpful or Harmful Insects|Insectes utiles ou nuisibles|Udusimba', 'sort', { prompt: X('Which insects help us and which make us sick?|Quels insectes nous aident, lesquels rendent malades ?|Udusimba dufite akamaro n’udutera indwara'), per: [4, 4, 6], bins: [{ id: 'h', e: '🌼', t: X('Helpful insects|Insectes utiles|Udusimba dufite akamaro') }, { id: 'x', e: '🤒', t: X('Insects that spread illness|Insectes qui rendent malades|Udusimba dutera indwara') }], items: [['bee', 'h'], ['butterfly', 'h'], ['mosquito', 'x'], ['fly', 'x']] });
  G('shadow', 'animals', 'logic', '🌑', 'Shadow Match|Ombres|Igicucu', 'shadow', { prompt: X('Whose shadow is this?|À qui est cette ombre ?|Iki ni igicucu cya nde?'), bank: FARM.concat(WILD, ['fish', 'bird', 'frog']) });
  G('oddanimal', 'animals', 'logic', '🧐', 'Odd One Out|Intrus|Ikidasa n’ibindi', 'odd', { prompt: X('Three belong together. Which one is different?|Trois vont ensemble. Lequel est différent ?|Bitatu birasa. Ni ikihe gitandukanye?'), groups: [{ id: 'farm', n: X('farm|ferme|amatungo'), items: FARM.slice(0, 7) }, { id: 'wild', n: X('wild|sauvage|gasozi'), items: WILD }, { id: 'fruit', n: X('fruit|fruit|imbuto'), items: FRUITS.slice(0, 6) }, { id: 'veh', n: X('vehicles|véhicules|ibinyabiziga'), items: ['car', 'bus', 'bike', 'plane', 'train', 'truck'] }] });

  /* --- Plants, Water and Weather --- */
  G('seed', 'nature', 'science', '🌱', 'How a Plant Grows|Comment pousse une plante|Uko igimera gikura', 'order', { prompt: X('Put the steps in order: {x}|Mets les étapes dans l’ordre : {x}|Tondeka intambwe: {x}'), seqs: [{ t: X('from seed to fruit|de la graine au fruit|kuva ku mbuto ukagera ku mbuto zeze'), s: [{ e: '🌰', n: X('Seed|Graine|Imbuto') }, { e: '💧', n: X('Water|Eau|Amazi') }, { e: '🌱', n: X('Sprout|Pousse|Igimera gito') }, { e: '🌿', n: X('Plant|Plante|Igimera') }, { e: '🌸', n: X('Flower|Fleur|Ururabo') }, { e: '🍎', n: X('Fruit|Fruit|Imbuto') }] }] });
  G('grows', 'nature', 'science', '🌳', 'On a Tree or in the Ground?|Sur l’arbre ou sous terre ?|Ku giti cyangwa mu butaka?', 'sort', { prompt: X('Where does it grow?|Où cela pousse-t-il ?|Bikurira he?'), per: [4, 6, 6], bins: [{ id: 't', e: '🌳', t: X('On a tree|Sur un arbre|Ku giti') }, { id: 'g', e: '🌱', t: X('In the ground|Sous terre|Mu butaka') }], items: [['mango', 't'], ['avocado', 't'], ['orange', 't'], ['apple', 't'], ['banana', 't'], ['carrot', 'g'], ['potato', 'g'], ['sweetpotato', 'g'], ['groundnut', 'g']] });
  G('fruitveg', 'nature', 'logic', '🥕', 'Fruit or Vegetable?|Fruit ou légume ?|Imbuto cyangwa imboga?', 'sort', { prompt: X('Is it a fruit or a vegetable?|Fruit ou légume ?|Ni imbuto cyangwa imboga?'), per: [4, 6, 8], bins: [{ id: 'f', e: '🍎', t: X('Fruits|Fruits|Imbuto') }, { id: 'v', e: '🥕', t: X('Vegetables|Légumes|Imboga') }], items: FRUITS.slice(0, 6).map(function (i) { return [i, 'f']; }).concat(VEG.map(function (i) { return [i, 'v']; })) });
  G('fruitfind', 'nature', 'vocab', '🍍', 'Fruits and Vegetables|Fruits et légumes|Imbuto n’imboga', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: FRUITS.concat(VEG.slice(0, 5)) });
  G('weather', 'nature', 'science', '⛅', 'Weather|La météo|Ikirere', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: ['sun', 'rain', 'wind', 'cloud', 'storm', 'rainbow', 'moon', 'star'] });
  G('dressweather', 'nature', 'logic', '☂️', 'Dress for the Weather|Habille-toi selon la météo|Kwambara ukurikije ikirere', 'relate', { prompt: X('What do we need when there is {x}?|De quoi a-t-on besoin avec : {x} ?|Dukenera iki iyo hari {x}?'), pairs: [['rain', 'umbrella'], ['sun', 'hat'], ['cloud', 'jacket'], ['wind', 'jacket']] });
  G('light', 'nature', 'science', '💡', 'Sources of Light|Sources de lumière|Ibitanga urumuri', 'sort', { prompt: X('Does it give light?|Donne-t-il de la lumière ?|Bitanga urumuri?'), per: [4, 6, 8], bins: [{ id: 'y', e: '💡', t: X('Gives light|Donne de la lumière|Bitanga urumuri') }, { id: 'n', e: '🌑', t: X('Does not give light|Ne donne pas de lumière|Ntibitanga urumuri') }], items: [['sun', 'y'], ['moon', 'y'], ['lamp', 'y'], ['candle', 'y'], ['fire', 'y'], ['torch', 'y']].concat(NOTLIGHT.map(function (i) { return [i, 'n']; })) });
  G('waterwhere', 'nature', 'vocab', '💧', 'Where Is Water?|Où trouve-t-on l’eau ?|Amazi aboneka he?', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: ['river', 'lake', 'rain', 'tap', 'water'] });
  G('fruitrain', 'nature', 'logic', '🌧️', 'Fruit Rain|Pluie de fruits|Imvura y’imbuto', 'rain', { prompt: X('Tap only the fruits|Touche seulement les fruits|Kanda imbuto gusa'), good: FRUITS, bad: ['ball', 'book', 'shoe', 'bag'] });

  /* --- My Body and Health --- */
  G('bodytouch', 'body', 'body', '🧍', 'Touch Your Body|Touche ton corps|Kora ku mubiri wawe', 'body', { prompt: X('Touch the {x}|Touche : {x}|Kora ku {x}'), parts: [['head', 'head|la tête|umutwe'], ['eyes', 'eyes|les yeux|amaso'], ['ears', 'ears|les oreilles|amatwi'], ['nose', 'nose|le nez|izuru'], ['mouth', 'mouth|la bouche|umunwa'], ['arm', 'arm|le bras|ukuboko'], ['hand', 'hand|la main|ikiganza'], ['tummy', 'tummy|le ventre|inda'], ['leg', 'leg|la jambe|ukuguru'], ['foot', 'foot|le pied|ikirenge']] });
  G('senses', 'body', 'body', '👀', 'Five Senses|Les cinq sens|Ibyumviro bitanu', 'relate', { prompt: X('What do we use {x}?|Avec quoi fait-on : {x} ?|Dukoresha iki {x}?'), pairs: [['see', 'eyes'], ['hear', 'ears'], ['smell', 'nose'], ['taste', 'tongue'], ['touch', 'hand']] });
  G('washhands', 'body', 'health', '🧼', 'Wash Your Hands|Lave-toi les mains|Gukaraba intoki', 'order', { prompt: X('Put the steps in order: {x}|Mets les étapes dans l’ordre : {x}|Tondeka intambwe: {x}'), seqs: [{ t: X('washing hands|se laver les mains|gukaraba intoki'), s: [{ e: '💧', n: X('Wet your hands|Mouille tes mains|Zimiza intoki') }, { e: '🧴', n: X('Use soap|Mets du savon|Shyiraho isabune') }, { e: '👏', n: X('Rub your hands|Frotte tes mains|Sigaranya intoki') }, { e: '🚰', n: X('Rinse with water|Rince à l’eau|Kuraho isabune') }, { e: '🙌', n: X('Dry your hands|Sèche tes mains|Kamya intoki') }] }] });
  G('teeth', 'body', 'health', '😁', 'Brush Your Teeth|Brosse-toi les dents|Koza amenyo', 'order', { prompt: X('Put the steps in order: {x}|Mets les étapes dans l’ordre : {x}|Tondeka intambwe: {x}'), seqs: [{ t: X('brushing teeth|se brosser les dents|koza amenyo'), s: [{ e: '🪥', n: X('Take the toothbrush|Prends la brosse|Fata uburoso') }, { e: '💧', n: X('Wet it|Mouille-la|Buzimye') }, { e: '😬', n: X('Brush your teeth|Brosse tes dents|Koza amenyo') }, { e: '🚰', n: X('Rinse your mouth|Rince ta bouche|Kubura umunwa') }, { e: '😁', n: X('Smile!|Souris !|Useke!') }] }] });
  G('routine', 'body', 'time', '🌅', 'My Day|Ma journée|Umunsi wanjye', 'order', { prompt: X('Put my day in order|Mets ma journée dans l’ordre|Tondeka umunsi wanjye'), seqs: [{ s: [{ e: '🌅', n: X('Wake up|Se réveiller|Kubyuka') }, { e: '🚿', n: X('Wash|Se laver|Kwiyuhagira') }, { e: '🍞', n: X('Breakfast|Petit-déjeuner|Ifunguro rya mu gitondo') }, { e: '🎒', n: X('Go to school|Aller à l’école|Kujya ku ishuri') }, { e: '⚽', n: X('Play|Jouer|Gukina') }, { e: '😴', n: X('Sleep|Dormir|Gusinzira') }] }] });
  G('healthyfood', 'body', 'health', '🥗', 'Healthy Food|Aliments sains|Imirire myiza', 'sort', { prompt: X('Which foods do we eat often and which only a little?|Quels aliments manger souvent, lesquels peu ?|Ibiribwa turya kenshi n’ibyo turya gake'), per: [4, 6, 8], bins: [{ id: 'h', e: '🥗', t: X('Eat often|À manger souvent|Kurya kenshi') }, { id: 's', e: '🍰', t: X('Eat a little|À manger peu|Kurya gake') }], items: HEALTHY.map(function (i) { return [i, 'h']; }).concat(SOMETIMES.map(function (i) { return [i, 's']; })) });
  G('foodrain', 'body', 'health', '🍎', 'Healthy Food Catch|Attrape les aliments sains|Gufata ibiribwa byiza', 'rain', { prompt: X('Tap the healthy food|Touche les aliments sains|Kanda ibiribwa byiza ku buzima'), good: ['banana', 'mango', 'carrot', 'avocado', 'egg', 'milk', 'orange', 'tomato'], bad: SOMETIMES });
  G('moves', 'body', 'move', '🤸', 'Move Like Kiki|Bouge comme Kiki|Kora nka Kiki', 'move', { prompt: X('Do this with Kiki: {x}|Fais comme Kiki : {x}|Kora nka Kiki: {x}'), secs: 5, actions: [{ e: '🙌', n: X('Reach up high|Lève les bras|Zamura amaboko hejuru') }, { e: '👏', n: X('Clap your hands|Tape des mains|Kora amashyi') }, { e: '🦘', n: X('Jump|Saute|Simbuka') }, { e: '🤸', n: X('Turn around|Tourne|Zunguruka') }, { e: '🚶', n: X('March|Marche|Genda') }, { e: '🧎', n: X('Sit down and stand up|Assieds-toi et lève-toi|Icara hanyuma uhagarare') }, { e: '👣', n: X('Hop on one foot|Saute sur un pied|Simbukira ku kirenge kimwe') }, { e: '🙆', n: X('Stretch|Étire-toi|Rambura umubiri') }] });
  G('breathe', 'body', 'emotion', '🫧', 'Calm Breathing|Respiration calme|Guhumeka utuje', 'breathe', { prompt: X('Breathe slowly with the circle|Respire lentement avec le cercle|Humeka buhoro ukurikije uruziga'), inn: X('Breathe in|Inspire|Humeka ugana imbere'), out: X('Breathe out|Expire|Humeka usohora'), cycles: 3 });
  G('drinkfind', 'body', 'vocab', '🥤', 'Drinks|Les boissons|Ibinyobwa', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: DRINKS });

  /* --- Family, School and Community --- */
  G('family', 'community', 'social', '👨‍👩‍👧', 'My Family|Ma famille|Umuryango wanjye', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: ['mum', 'dad', 'grandma', 'grandpa', 'baby', 'boy', 'girl'] });
  G('places', 'community', 'social', '🏫', 'Who Works Here?|Qui travaille ici ?|Hakora nde?', 'relate', { prompt: X('Who works at the {x}?|Qui travaille à : {x} ?|Ni nde ukorera kuri {x}?'), pairs: [['school', 'teacher'], ['clinic', 'doctor'], ['farm', 'farmer'], ['market', 'trader']] });
  G('jobs', 'community', 'social', '🛠️', 'Tools for Jobs|Outils des métiers|Ibikoresho by’imirimo', 'relate', { prompt: X('What does the {x} use?|Qu’utilise : {x} ?|{x} akoresha iki?'), pairs: [['farmer', 'hoe'], ['builder', 'hammer'], ['teacher', 'book'], ['doctor', 'syringe']] });
  G('transport', 'community', 'logic', '🚌', 'Ways to Travel|Moyens de transport|Uburyo bwo gutwara', 'sort', { prompt: X('Where does it travel?|Où voyage-t-il ?|Ugenda he?'), per: [4, 6, 6], bins: [{ id: 'l', e: '🛣️', t: X('On land|Sur terre|Ku butaka') }, { id: 'a', e: '☁️', t: X('In the air|Dans les airs|Mu kirere') }, { id: 'w', e: '🌊', t: X('On water|Sur l’eau|Mu mazi') }], items: [['car', 'l'], ['bus', 'l'], ['bike', 'l'], ['moto', 'l'], ['truck', 'l'], ['train', 'l'], ['plane', 'a'], ['boat', 'w']] });
  G('communicate', 'community', 'vocab', '📱', 'Talking Far Away|Communiquer de loin|Itumanaho', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: ['phone', 'radio', 'tv', 'letter', 'computer'] });
  G('flag', 'community', 'social', '🇷🇼', 'Our Flag|Notre drapeau|Ibendera ryacu', 'order', { prompt: X('Put the colours of the Rwanda flag in order, from top to bottom|Mets les couleurs du drapeau du Rwanda dans l’ordre, de haut en bas|Tondeka amabara y’ibendera ry’u Rwanda, uhereye hejuru ukamanuka'), seqs: [{ s: [{ c: '#00a1de', n: X('Blue|Bleu|Ubururu') }, { c: '#fad201', n: X('Yellow|Jaune|Umuhondo') }, { c: '#20603d', n: X('Green|Vert|Icyatsi') }] }] });
  G('schoolfind', 'community', 'vocab', '🎒', 'My School Things|Mon matériel scolaire|Ibikoresho byanjye by’ishuri', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: SCHOOLTHINGS });
  G('kitchen', 'community', 'logic', '🍳', 'Kitchen or Bedroom?|Cuisine ou chambre ?|Igikoni cyangwa icyumba?', 'sort', { prompt: X('Where do we find it at home?|Où le trouve-t-on à la maison ?|Tubisanga he mu rugo?'), per: [4, 6, 6], bins: [{ id: 'k', e: '🍳', t: X('Kitchen|Cuisine|Igikoni') }, { id: 'b', e: '🛏️', t: X('Bedroom|Chambre|Icyumba') }], items: [['plate', 'k'], ['cup', 'k'], ['spoon', 'k'], ['pan', 'k'], ['bed', 'b'], ['shirt', 'b'], ['shoe', 'b'], ['lamp', 'b']] });

  /* --- Feelings and Friends --- */
  G('faces', 'feelings', 'emotion', '😊', 'Feelings Faces|Visages des émotions|Isura y’ibyiyumvo', 'find', { prompt: X('Who is {x}?|Qui est : {x} ?|Ni nde {x}?'), bank: ['happy', 'sad', 'angry', 'scared', 'sleepy'], n: [3, 4, 5] });
  G('howfeel', 'feelings', 'emotion', '🤔', 'How Would You Feel?|Que ressentirais-tu ?|Wakumva ute?', 'quiz', { qs: [
    { p: '🎁', q: X('You get a nice present. How do you feel?|Tu reçois un beau cadeau. Que ressens-tu ?|Uhawe impano nziza. Wumva ute?'), a: [{ e: '😀', t: X('Happy|Content|Nishimye'), ok: true }, { e: '😢', t: X('Sad|Triste|Mbabaye') }, { e: '😨', t: X('Scared|Peur|Mfite ubwoba') }] },
    { p: '🧸', q: X('You lose your toy. How do you feel?|Tu perds ton jouet. Que ressens-tu ?|Wataye igikinisho cyawe. Wumva ute?'), a: [{ e: '😢', t: X('Sad|Triste|Mbabaye'), ok: true }, { e: '😀', t: X('Happy|Content|Nishimye') }, { e: '😴', t: X('Sleepy|Endormi|Mfite ibitotsi') }] },
    { p: '🌩️', q: X('There is a loud storm at night. How do you feel?|Il y a un gros orage la nuit. Que ressens-tu ?|Hari inkuba nyinshi nijoro. Wumva ute?'), a: [{ e: '😨', t: X('Scared|Peur|Mfite ubwoba'), ok: true }, { e: '😀', t: X('Happy|Content|Nishimye') }, { e: '😠', t: X('Angry|En colère|Ndakaye') }] },
    { p: '🏃', q: X('A friend takes your toy without asking. How do you feel?|Un ami prend ton jouet sans demander. Que ressens-tu ?|Inshuti ifashe igikinisho cyawe itabisabye. Wumva ute?'), a: [{ e: '😠', t: X('Angry|En colère|Ndakaye'), ok: true }, { e: '😀', t: X('Happy|Content|Nishimye') }, { e: '😴', t: X('Sleepy|Endormi|Mfite ibitotsi') }] },
    { p: '🛌', q: X('It is late and your eyes are closing. How do you feel?|Il est tard et tes yeux se ferment. Que ressens-tu ?|Hatinze kandi amaso arafunga. Wumva ute?'), a: [{ e: '😴', t: X('Sleepy|Endormi|Mfite ibitotsi'), ok: true }, { e: '😠', t: X('Angry|En colère|Ndakaye') }, { e: '😨', t: X('Scared|Peur|Mfite ubwoba') }] }
  ] });
  G('kind', 'feelings', 'kindness', '🤝', 'Be Kind|Sois gentil|Kugira ineza', 'quiz', { qs: [
    { p: '🤕', q: X('A friend fell down and is hurt. What do you do?|Un ami est tombé et s’est blessé. Que fais-tu ?|Inshuti yaguye irakomereka. Ukora iki?'), a: [{ e: '🤝', t: X('Help my friend|J’aide mon ami|Ndafasha inshuti yanjye'), ok: true }, { e: '😂', t: X('Laugh|Je ris|Ndaseka') }, { e: '🚶', t: X('Walk away|Je m’en vais|Ndigendera') }] },
    { p: '🍎', q: X('You have two apples and a friend has none. What do you do?|Tu as deux pommes et un ami n’en a pas. Que fais-tu ?|Ufite pome ebyiri, inshuti nta yo ifite. Ukora iki?'), a: [{ e: '🍎', t: X('Share one|J’en partage une|Ndayisangira imwe'), ok: true }, { e: '🙈', t: X('Hide them|Je les cache|Ndazihisha') }, { e: '😋', t: X('Eat both|Je mange les deux|Ndazirya zombi') }] },
    { p: '😢', q: X('A new child is crying at school. What do you do?|Un nouvel enfant pleure à l’école. Que fais-tu ?|Umwana mushya araririra ku ishuri. Ukora iki?'), a: [{ e: '🤗', t: X('Say hello and play|Je dis bonjour et je joue|Ndamusuhuza nkamukinisha'), ok: true }, { e: '👎', t: X('Ignore him|Je l’ignore|Ndamureka') }, { e: '😛', t: X('Tease him|Je me moque|Ndamusuzugura') }] },
    { p: '🙏', q: X('You bump into a friend by accident. What do you say?|Tu bouscules un ami sans le vouloir. Que dis-tu ?|Wagonze inshuti utabigambiriye. Uvuga iki?'), a: [{ e: '🙏', t: X('Sorry|Pardon|Mbabarira'), ok: true }, { e: '😠', t: X('Nothing|Rien|Nta kintu') }, { e: '😜', t: X('Run away|Je me sauve|Ndirukira') }] }
  ] });
  G('safe', 'feelings', 'safety', '⚠️', 'Safe or Not Safe?|Sûr ou dangereux ?|Bitekanye cyangwa biteje akaga?', 'sort', { prompt: X('Which things are safe for children?|Quelles choses sont sûres pour les enfants ?|Ni ibihe bintu bitekanye ku bana?'), per: [4, 6, 6], bins: [{ id: 's', e: '✅', t: X('Safe|Sûr|Bitekanye') }, { id: 'n', e: '⚠️', t: X('Not safe|Dangereux|Biteje akaga') }], items: [['book', 's'], ['ball', 's'], ['pencil', 's'], ['bag', 's'], ['knife', 'n'], ['fire', 'n'], ['medicine', 'n'], ['plug', 'n']] });
  G('manners', 'feelings', 'kindness', '🙏', 'Good Manners|Bonnes manières|Ikinyabupfura', 'quiz', { qs: [
    { p: '🥛', q: X('You want some milk. What do you say?|Tu veux du lait. Que dis-tu ?|Ushaka amata. Uvuga iki?'), a: [{ t: X('Please|S’il te plaît|Ndakwinginze'), ok: true }, { t: X('Give me!|Donne !|Mpa!') }, { t: X('Nothing|Rien|Nta kintu') }] },
    { p: '🎒', q: X('A friend helps you carry your bag. What do you say?|Un ami t’aide à porter ton sac. Que dis-tu ?|Inshuti igufashije kwikorera igikapu. Uvuga iki?'), a: [{ t: X('Thank you|Merci|Murakoze'), ok: true }, { t: X('Go away|Va-t’en|Genda') }, { t: X('No|Non|Oya') }] },
    { p: '🗣️', q: X('Your teacher is talking. What do you do?|Ton enseignant parle. Que fais-tu ?|Umwarimu arimo kuvuga. Ukora iki?'), a: [{ t: X('Listen quietly|J’écoute en silence|Ndumva bucece'), ok: true }, { t: X('Shout|Je crie|Ndasakuza') }, { t: X('Run around|Je cours partout|Ndirukanka') }] },
    { p: '🚪', q: X('You enter a room. What do you say?|Tu entres dans une pièce. Que dis-tu ?|Winjiye mu cyumba. Uvuga iki?'), a: [{ t: X('Hello|Bonjour|Muraho'), ok: true }, { t: X('Nothing|Rien|Nta kintu') }, { t: X('Goodbye|Au revoir|Murabeho') }] }
  ] });
  G('helping', 'feelings', 'social', '🧹', 'Helping at Home|Aider à la maison|Gufasha mu rugo', 'sort', { prompt: X('What can a child do, and what is for grown-ups?|Que peut faire un enfant, que font les adultes ?|Umwana yakora iki, abakuru bakora iki?'), per: [4, 6, 6], bins: [{ id: 'c', e: '😊', t: X('I can help|Je peux aider|Nshobora gufasha') }, { id: 'a', e: '🧑', t: X('Grown-ups only|Pour les adultes|Abakuru gusa') }], items: [['hen', 'c'], ['plant', 'c'], ['book', 'c'], ['plate', 'c'], ['fire', 'a'], ['knife', 'a'], ['car', 'a'], ['medicine', 'a']] });
  G('traffic', 'feelings', 'safety', '🚦', 'Traffic Lights|Feux de circulation|Amatara y’umuhanda', 'quiz', { gen: function () {
    var L = [['r', '#e03131', X('Stop|Arrête-toi|Hagarara'), '🛑'], ['y', '#fcc419', X('Wait|Attends|Tegereza'), '✋'], ['g', '#40c057', X('Go, when it is safe|Avance, si c’est sûr|Genda, nibitekanye'), '🚶']], t = K.pick(L);
    var lights = '<div class="tlight">' + L.map(function (l) { return '<i style="background:' + (l[0] === t[0] ? l[1] : '#495057') + '"></i>'; }).join('') + '</div>';
    return { q: X('What does this light tell us?|Que nous dit ce feu ?|Iri tara riratubwira iki?'), p: lights, a: L.map(function (l) { return { e: l[3], t: l[2], ok: l[0] === t[0] }; }) };
  } });

  /* --- Arts, Music and Movement --- */
  G('drum', 'create', 'music', '🥁', 'Rhythm Echo|Écho du rythme|Gusubiramo injyana', 'echo', { watch: X('Listen to the rhythm|Écoute le rythme|Umva injyana'), go: X('Your turn! Play it back|À toi ! Rejoue-le|Ni wowe! Subiramo'), pads: [{ c: '#c2255c', f: 196, e: '🥁' }, { c: '#e67700', f: 262, e: '🔔' }, { c: '#2b8a3e', f: 330, e: '🎹' }, { c: '#1971c2', f: 392, e: '🎸' }] });
  G('intore', 'create', 'move', '💃', 'Dance Time|C’est l’heure de danser|Kubyina', 'move', { prompt: X('Dance with Kiki: {x}|Danse avec Kiki : {x}|Byina na Kiki: {x}'), secs: 6, actions: [{ e: '🙌', n: X('Wave your arms like wings|Agite les bras comme des ailes|Zunguza amaboko nk’amababa') }, { e: '👏', n: X('Clap to the beat|Tape des mains en rythme|Kora amashyi mu njyana') }, { e: '💃', n: X('Dance in a circle|Danse en rond|Byina uzenguruka') }, { e: '🦶', n: X('Stamp your feet|Tape des pieds|Kubita ibirenge hasi') }, { e: '🙆', n: X('Sway side to side|Balance-toi d’un côté à l’autre|Zunguza umubiri') }] });
  G('agaseke', 'create', 'patterns', '🧺', 'Weave a Basket|Tisse un panier|Kuboha agaseke', 'copy', { prompt: X('Copy the pattern of the agaseke basket|Copie le motif du panier agaseke|Igana imiterere y’agaseke'), colors: ['#c92a2a', '#212529', '#e8c07d', '#2f9e44'] });
  G('instruments', 'create', 'music', '🎻', 'Musical Instruments|Instruments de musique|Ibikoresho by’umuziki', 'find', { prompt: X('Find the {x}|Trouve : {x}|Shaka {x}'), bank: ['drum', 'guitar', 'bell', 'pianoi', 'mic', 'violin'] });

  /* --- more vocabulary and listening games --- */
  var FINDP = X('Find the {x}|Trouve : {x}|Shaka {x}');
  G('farmfind', 'animals', 'vocab', '🐄', 'Farm Animals|Animaux de la ferme|Amatungo', 'find', { prompt: FINDP, bank: FARM, n: [3, 4, 6] });
  G('wildfind', 'animals', 'vocab', '🦁', 'Wild Animals|Animaux sauvages|Inyamaswa zo mu gasozi', 'find', { prompt: FINDP, bank: WILD.concat(['croc']) });
  G('insectfind', 'animals', 'science', '🦋', 'Little Creatures|Petites bêtes|Udusimba', 'find', { prompt: FINDP, bank: ['bee', 'butterfly', 'mosquito', 'fly', 'frog'], n: [3, 3, 4] });
  G('homefind', 'community', 'vocab', '🏠', 'My Home|Ma maison|Iwacu mu rugo', 'find', { prompt: FINDP, bank: ['plate', 'cup', 'spoon', 'pan', 'bed', 'shirt'] });
  G('jobfind', 'community', 'social', '👩‍🏫', 'Who Works Here?|Qui travaille ?|Abakozi', 'find', { prompt: FINDP, bank: ['teacher', 'doctor', 'farmer', 'trader', 'builder'] });
  G('placefind', 'community', 'social', '🏫', 'Places We Know|Lieux que nous connaissons|Ahantu tuzi', 'find', { prompt: FINDP, bank: ['school', 'clinic', 'market', 'farm', 'church'] });
  G('simonsays', 'feelings', 'listen', '👂', 'Listen and Do|Écoute et fais|Umva ukore', 'move', { prompt: X('Listen and do: {x}|Écoute et fais : {x}|Umva ukore: {x}'), secs: 4, actions: [{ e: '🙋', n: X('Put your hand up|Lève la main|Zamura ikiganza') }, { e: '👀', n: X('Touch your eyes|Touche tes yeux|Kora ku maso') }, { e: '👂', n: X('Touch your ears|Touche tes oreilles|Kora ku matwi') }, { e: '🤫', n: X('Be very quiet|Fais silence|Icecekere') }, { e: '🙏', n: X('Say thank you|Dis merci|Vuga uti murakoze') }, { e: '🤗', n: X('Hug yourself|Serre-toi dans tes bras|Wikubite mu maboko') }] });
  G('ordinal', 'numbers', 'counting', '🥇', 'First, Second, Third|Premier, deuxième, troisième|Uwa mbere, uwa kabiri, uwa gatatu', 'quiz', { gen: function () {
    var pics = ['🐘', '🦁', '🐒', '🐇', '🐄', '🐔'], row = K.shuffle(pics).slice(0, 4), k = K.rand(0, 3);
    var Q = [X('Tap the first animal|Touche le premier animal|Kanda inyamaswa ya mbere'), X('Tap the second animal|Touche le deuxième animal|Kanda inyamaswa ya kabiri'), X('Tap the third animal|Touche le troisième animal|Kanda inyamaswa ya gatatu'), X('Tap the last animal|Touche le dernier animal|Kanda inyamaswa ya nyuma')];
    var html = '<div class="ordrow">' + row.map(function (e, i) { return '<span class="ordcell"><i>' + (i + 1) + '</i>' + K.em(e) + '</span>'; }).join('') + '</div>';
    return { q: Q[k], p: html, a: row.map(function (e, i) { return { e: e, ok: i === k }; }) };
  } });

  W('beans', '🫘', 'beans|les haricots|ibishyimbo'); W('peas', '🟢', 'peas|les petits pois|amashaza'); W('cassava', '🍠', 'cassava|le manioc|imyumbati'); W('onion', '🧅', 'onion|l’oignon|igitunguru');
  W('passion', '🍈', 'passion fruit|le fruit de la passion|ishaza'); W('papaya', '🥭', 'papaya|la papaye|papayi'); W('cookbanana', '🍌', 'cooking bananas|les bananes à cuire|ibitoki'); W('fish', '🐟', 'fish|le poisson|ifi');
  W('porridge', '🥣', 'porridge|la bouillie|igikoma'); W('bicycle', '🚲', 'bicycle|le vélo|igare'); W('motorbike', '🏍️', 'motorbike|la moto|moto'); W('ship', '🚢', 'ship|le grand bateau|ubwato bunini');
  W('whistle', '🎺', 'whistle|le sifflet|akayoga'); W('newspaper', '📰', 'newspaper|le journal|ikinyamakuru'); W('bottle', '🍾', 'bottle|la bouteille|icupa'); W('shoes', '👞', 'shoes|les chaussures|inkweto'); W('jerrycan', '🛢️', 'jerrycan|le bidon|ijerekani');
  /* --- games that use the real pictures from the books --- */
  G('rwfood', 'community', 'vocab', '🍲', 'Foods We Eat|Aliments que nous mangeons|Ibyo turya', 'find', { prompt: FINDP, bank: ['beans', 'cassava', 'sweetpotato', 'potato', 'banana', 'cabbage', 'fish', 'egg', 'porridge'], n: [3, 4, 6] });
  G('fruitpic', 'nature', 'vocab', '🥭', 'Fruit Pictures|Images de fruits|Amashusho y’imbuto', 'find', { prompt: FINDP, bank: ['mango', 'pineapple', 'avocado', 'papaya', 'passion', 'banana', 'tomato'], n: [3, 4, 6] });
  G('ridefind', 'community', 'vocab', '🚲', 'Ways to Travel|Moyens de transport|Uko dukora ingendo', 'find', { prompt: FINDP, bank: ['bicycle', 'motorbike', 'car', 'bus', 'boat', 'ship'], n: [3, 4, 6] });
  G('thingsfind', 'community', 'vocab', '📻', 'Things We Use|Objets que nous utilisons|Ibikoresho dukoresha', 'find', { prompt: FINDP, bank: ['radio', 'tv', 'phone', 'bell', 'whistle', 'drum', 'newspaper', 'cup', 'shoes'], n: [3, 4, 6] });
  G('babyfind', 'animals', 'science', '🐣', 'Animal Babies|Bébés animaux|Ibyana by’amatungo', 'find', { prompt: FINDP, bank: ['calf', 'chick', 'puppy', 'cow', 'hen', 'dog'], n: [3, 4, 6] });
  G('drinkfind', 'community', 'social', '🥤', 'What We Drink|Ce que nous buvons|Ibyo tunywa', 'find', { prompt: FINDP, bank: ['water', 'milk', 'tea', 'juice', 'porridge'], n: [3, 3, 4] });

  /* ================= build the games ================= */
  var META = {
    balloon: ['letters', 'letters', '🎈'], traceL: ['letters', 'motor', '✏️'], feed: ['numbers', 'counting', '🍎'], count: ['numbers', 'counting', '🔢'], more: ['numbers', 'compare', '⚖️'], path: ['numbers', 'counting', '🔗'], traceN: ['numbers', 'motor', '✍️'],
    sorter: ['shapes', 'shapes', '🧩'], splash: ['shapes', 'colours', '🎨'], pattern: ['shapes', 'patterns', '🚂'], animals: ['animals', 'vocab', '🐘'], memory: ['animals', 'memory', '🃏'], paint: ['create', 'creative', '🖌️'], piano: ['create', 'music', '🎹']
  };
  var BYWORLD = {}; WORLDS.forEach(function (w) { BYWORLD[w.id] = []; });
  // keep the original games first in their worlds
  Object.keys(META).forEach(function (id) { BYWORLD[META[id][0]].push(id); });

  LIST.forEach(function (g) {
    var def = K.engines[g.type] ? K.engines[g.type](g.cfg) : null;
    if (!def) return;
    def.id = g.id; def.world = g.world; def.skill = g.skill; def.e = g.e; def.type = g.type;
    K.game(def); BYWORLD[g.world].push(g.id);
    ['en', 'fr', 'rw'].forEach(function (l) { K.UI[l]['g_' + g.id] = X(g.title)[l]; });
  });
  Object.keys(META).forEach(function (id) { var d = K.GAMES[id]; if (d) { d.world = META[id][0]; d.skill = META[id][1]; d.e = META[id][2]; d.type = id; } });

  // worlds, skills and the new world list replace the first five
  K.WORLDS = WORLDS;
  K.ZONES = WORLDS.map(function (w) { return { id: w.id, color: w.c, dark: w.d, games: BYWORLD[w.id] }; });
  WORLDS.forEach(function (w) { ['en', 'fr', 'rw'].forEach(function (l) { K.UI[l]['zone_' + w.id] = X(w.t)[l]; K.UI[l]['about_' + w.id] = X(w.about)[l]; }); });
  Object.keys(K.SKILLS).forEach(function (s) { ['en', 'fr', 'rw'].forEach(function (l) { K.UI[l]['sk_' + s] = X(K.SKILLS[s])[l]; }); });
  K.gameCount = function () { return K.allGameIds().length; };
})();
