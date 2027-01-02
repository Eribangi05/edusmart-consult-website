/* ============================================================
   Amategeko y'Umuhanda - Desktop (renderer)
   Offline driving-theory prep. All state persisted via main store.
   ============================================================ */

// ---------- i18n (UI wording) ----------
const I18N = {
  rw: {
    home:"Ahabanza", search:"Shakisha", practice:"Imyitozo", exam:"Ikizamini", signs:"Ibyapa by'umuhanda",
    markings:"Imirongo n'ibimenyetso", academy:"Iga gutwara", controls:"Uko utwara", voice:"Ijwi", account:"Konti yanjye", school:"Ishuri ryanjye ryo gutwara", practical:"Ikizamini cy'imikorere", flash:"Amakarita yo kwiga", glossary:"Amagambo",
    progress:"Aho ugeze", history:"Amateka y'ibizamini", cert:"Icyemezo cy'imyitozo", status:"Aho isuzuma rigeze", settings:"Igenamiterere",
    welcome:"Murakaza neza", tagline:"Iga amategeko y'umuhanda, witegure ikizamini.",
    start_exam:"Tangira ikizamini", start_practice:"Tangira imyitozo",
    questions:"ibibazo", signsN:"ibyapa", terms:"amagambo", readiness:"Uko witeguye",
    passmark:"Amanota atsinda: 12/20", check:"Reba igisubizo", next:"Komeza", finish:"Soza",
    correct:"Ni byo", wrong:"Si byo", your_score:"Amanota yawe", passed:"Watsinze!",
    failed:"Ntiwatsinze", retry:"Ongera ugerageze", back:"Subira inyuma",
    search_sign:"Shakisha icyapa...", search_term:"Shakisha ijambo...",
    all:"Byose", listen:"Umva", candidate:"Umukandida", name:"Amazina yawe yuzuye",
    save:"Bika", reset:"Siba aho wageze", language:"Ururimi", theme:"Uko bigaragara",
    no_history:"Ntabwo urakora ikizamini.", attempts:"ibizamini", avg:"Impuzandengo",
    best:"Amanota meza", get_cert:"Bona icyemezo", cert_locked:"Kora ikizamini utsinde (12/20) kugira ngo ubone icyemezo.",
    print:"Sohora / Chapisha", flip:"Kanda uhindure", weak:"Aho ukunda kwibeshya",
    time_left:"Igihe gisigaye", question:"Ikibazo", of:"muri",
    school_setup:"Kwiyandikisha kw'ishuri", school_name:"Izina ry'ishuri",
    location:"Aho riherereye", contact:"Telefoni / Imeyili", save_continue:"Bika ukomeze",
    login:"Injira", choose_candidate:"Hitamo umukandida", create_account:"Fungura konti",
    no_account:"Nta konti ufite? Fungura konti", enter_pin:"Andika PIN", pin:"PIN (imibare 4-8)",
    confirm_pin:"Emeza PIN", phone10:"Nimero ya telefoni (imibare 10)", wrong_pin:"PIN si yo",
    pin_mismatch:"PIN ntizihuye", phone_exists:"Iyi telefoni isanzwe yanditse - injiramo",
    invalid_phone:"Telefoni igomba kugira imibare 10", invalid_pin:"PIN igomba kuba imibare 4-8",
    logout:"Sohoka", change_pin:"Hindura PIN", old_pin:"PIN ya kera", new_pin:"PIN nshya",
    school_info:"Amakuru y'ishuri", register:"Fungura konti", welcome_school:"Murakaza neza",
    lessons:"Amasomo", diagrams:"Ibishushanyo bigenda", lessons_hint:"Iga, hanyuma wisuzumishe",
    lessons_intro:"Hitamo isomo, usome amabwiriza y'ingenzi, hanyuma utangire imyitozo y'iryo somo.",
    trans_review:"",
    key_points:"Ingingo z'ingenzi", start_quiz:"Tangira imyitozo",
    study:"Iga ibibazo", study_hint:"Reba ibibazo n'ibisubizo byose",
    revision:"Impapuro zo kwiga", revision_hint:"Sohora impapuro wsome cyangwa wige nta mudasobwa",
    study_intro:"Iga ibibazo byose n'ibisubizo byabyo mbere yo gukora ikizamini. Igisubizo cy'ukuri kigaragara mu icyatsi.",
    correct_answer:"Igisubizo nyacyo",
    legal:"Itegeko ry'Amategeko", legal_hint:"Soma amategeko nyayo (Igazeti ya Leta)",
    legal_intro:"Inyandiko zerekeye umuhanda. Buri nyandiko igaragaza aho yavuye, niba ari iya Leta, n'igihe yagenzuriwe bwa nyuma.",
    search_law:"Shakisha mu mategeko...", open_law:"Fungura", page:"Urupapuro",
    cu_title:"Kuvugurura ibikubiyemo", cu_none:"Ukoresha ibibazo n'ibyapa byaje muri porogaramu.",
    cu_import:"Injiza ivugurura", cu_remove:"Kuraho", cu_removed:"Ivugurura ryakuweho",
    school_logo:"Ikirango (logo)", school_stamp:"Kashe y'ishuri", upload:"Hitamo ishusho",
    my_details:"Amakuru yanjye", edit:"Hindura", phone:"Telefoni",
    owner_login:"Injira nk'umwarimu / nyir'ishuri", owner_account:"Konti y'umwarimu / nyir'ishuri",
    owner_intro:"Iyi konti ni yo yonyine ihindura amakuru y'ishuri. Shyiraho PIN y'ibanga.",
    owner_name:"Amazina y'umwarimu / nyiri", owner_pin:"PIN y'umwarimu (imibare 4-8)", owner_badge:"Umwarimu",
    act_title:"Emeza porogaramu", act_intro:"Iyi mudasobwa isaba code yo kuyikoresha. Ohereza iyi 'Machine ID' ku wagenewe gutanga code, wandike code wahawe.",
    act_machine:"Machine ID (iyi mudasobwa)", act_code:"Code (INGA-XXXX-XXXX-DESK-ROAD)", act_activate:"Emeza",
    act_ok:"Byemejwe!", act_bad:"Code ntiyemewe kuri iyi mudasobwa.",
    report_q:"Menyesha ikibazo", report_note:"Andika icyo ubona (si ngombwa)", report_send:"Ohereza", report_thanks:"Murakoze, twabyakiriye.",
    dashboard:"Ubuyobozi bw'ishuri", candidates:"Abakandida", reports_title:"Ibibazo byamenyeshejwe", no_reports:"Nta kibazo cyamenyeshejwe.", resolve:"Byakemuwe", export_csv:"Kohereza CSV",
    exams_taken:"Ibizamini", best_score:"Amanota meza", avg_score:"Impuzandengo", last_active:"Igihe cya nyuma", exam_ready:"Yiteguye", not_ready:"Ntiyiteguye", no_candidates:"Nta bakandida barahari.",
    backup:"Bika amakuru (backup)", restore:"Garura amakuru", backup_done:"Byabitswe", restore_done:"Byagaruwe", restore_bad:"Dosiye ntiyemewe",
    flag:"Shyira akamenyetso", flagged:"Bifite akamenyetso", five_min:"Hasigaye iminota itanu.",
    font_size:"Ingano y'inyuguti", locked_wait:"Wagerageje PIN nabi kenshi. Tegereza", cert_serial:"Nimero y'icyemezo",
    ob_skip:"Simbuka", ob_next:"Komeza", ob_start:"Tangira",
    sim:"Umuhanda w'imyitozo", play:"Kina wige", g_learn:"KWIGA", g_exam:"IKIZAMINI", g_ref:"IBYITABWAHO", g_me:"KONTI YANJYE", g_manage:"UBUYOBOZI",
  },
  en: {
    home:"Home", search:"Search", practice:"Practice", exam:"Mock exam", signs:"Road signs",
    markings:"Markings & signals", academy:"Driving academy", controls:"Driving controls", voice:"Voice", account:"My account", school:"My driving school", practical:"Practical test", flash:"Flashcards", glossary:"Glossary",
    progress:"Progress", history:"Exam history", cert:"Practice certificate", status:"Content review status", settings:"Settings",
    welcome:"Welcome", tagline:"Prepare for the provisional driving-licence theory test. After the first visit it also works without internet.",
    start_exam:"Start exam", start_practice:"Start practice",
    questions:"questions", signsN:"signs", terms:"terms", readiness:"Readiness",
    passmark:"Pass mark: 12/20", check:"Check", next:"Next", finish:"Finish",
    correct:"Correct!", wrong:"Incorrect", your_score:"Your score", passed:"Passed",
    failed:"Not passed", retry:"Retry", back:"Back",
    search_sign:"Search a sign...", search_term:"Search a term...",
    all:"All", listen:"Listen", candidate:"Candidate", name:"Full name",
    save:"Save", reset:"Reset all", language:"Language", theme:"Theme",
    no_history:"No exams taken yet.", attempts:"attempts", avg:"Average",
    best:"Best", get_cert:"Get certificate", cert_locked:"Pass an exam (12/20) to unlock the certificate.",
    print:"Print / Save PDF", flip:"Flip", weak:"Areas to improve",
    time_left:"Time left", question:"Question", of:"of",
    school_setup:"Driving-school setup", school_name:"Driving-school name",
    location:"Location", contact:"Phone / Email", save_continue:"Save and continue",
    login:"Sign in", choose_candidate:"Choose a candidate", create_account:"Create a new account",
    no_account:"No account? Create one", enter_pin:"Enter PIN", pin:"PIN (4-8 digits)",
    confirm_pin:"Confirm PIN", phone10:"Phone (10 digits)", wrong_pin:"Wrong PIN",
    pin_mismatch:"PINs don't match", phone_exists:"This phone already has an account",
    invalid_phone:"Phone must be 10 digits", invalid_pin:"PIN must be 4-8 digits",
    logout:"Log out", change_pin:"Change PIN", old_pin:"Old PIN", new_pin:"New PIN",
    school_info:"School info", register:"Register", welcome_school:"Welcome",
    lessons:"Lessons", diagrams:"Road diagrams", lessons_hint:"Learn, then quiz yourself",
    lessons_intro:"Pick a lesson, read the key rules, then start a quiz on that topic.",
    trans_review:"English translations of the exam questions are still being reviewed. If any wording is unclear, switch to Kinyarwanda (the language of the official test).",
    key_points:"Key points", start_quiz:"Start the quiz",
    study:"Study questions", study_hint:"Browse all questions & answers",
    revision:"Revision sheets", revision_hint:"Print sheets to study or revise away from the computer",
    study_intro:"Study every question with its answer before the test. The correct answer is shown in green.",
    correct_answer:"The correct answer",
    legal:"The Road Code Law", legal_hint:"Read the actual law (Official Gazette)",
    legal_intro:"Documents about road traffic. Each one shows where it comes from, whether it is official, and when it was last checked.",
    search_law:"Search the law...", open_law:"Open", page:"Page",
    cu_title:"Content updates", cu_none:"Using the questions & signs that shipped with the app.",
    cu_import:"Import update", cu_remove:"Remove", cu_removed:"Update removed",
    school_logo:"Logo", school_stamp:"School stamp", upload:"Choose image",
    my_details:"My details", edit:"Edit", phone:"Phone",
    owner_login:"Sign in as teacher / school owner", owner_account:"Teacher / school-owner account",
    owner_intro:"This is the only account that can edit the school details. Set a private PIN.",
    owner_name:"Teacher / owner name", owner_pin:"Owner PIN (4-8 digits)", owner_badge:"Teacher",
    act_title:"Activate this app", act_intro:"This computer needs an activation code. Send this Machine ID to your code provider, then enter the code you receive.",
    act_machine:"Machine ID (this computer)", act_code:"Code (INGA-XXXX-XXXX-DESK-ROAD)", act_activate:"Activate",
    act_ok:"Activated!", act_bad:"That code is not valid for this computer.",
    report_q:"Report a problem", report_note:"Add a note (optional)", report_send:"Send", report_thanks:"Thank you, we have noted it.",
    dashboard:"School dashboard", candidates:"Candidates", reports_title:"Reported questions", no_reports:"No questions reported.", resolve:"Resolve", export_csv:"Export CSV",
    exams_taken:"Exams", best_score:"Best", avg_score:"Average", last_active:"Last active", exam_ready:"Ready", not_ready:"Not ready", no_candidates:"No candidates yet.",
    backup:"Back up data", restore:"Restore data", backup_done:"Backed up", restore_done:"Restored", restore_bad:"Unrecognized file",
    flag:"Flag", flagged:"Flagged", five_min:"Five minutes remaining.",
    font_size:"Text size", locked_wait:"Too many wrong PINs. Wait", cert_serial:"Certificate no.",
    ob_skip:"Skip", ob_next:"Next", ob_start:"Get started",
    sim:"Road Safety Simulator", play:"Play and learn", g_learn:"LEARN", g_exam:"EXAM", g_ref:"REFERENCE", g_me:"MY ACCOUNT", g_manage:"MANAGEMENT",
  },
  fr: {
    home:"Accueil", search:"Rechercher", practice:"S'entraîner", exam:"Examen blanc", signs:"Panneaux routiers",
    markings:"Marquages et signaux", academy:"École de conduite", controls:"Commandes de conduite", voice:"Voix", account:"Mon compte", school:"Mon auto-école", practical:"Examen pratique", flash:"Cartes mémo", glossary:"Lexique",
    progress:"Progression", history:"Historique des examens", cert:"Certificat d'entraînement", status:"État de la relecture", settings:"Paramètres",
    welcome:"Bienvenue", tagline:"Préparez l'examen théorique du permis provisoire. Fonctionne hors ligne.",
    start_exam:"Démarrer l'examen", start_practice:"S'entraîner",
    questions:"questions", signsN:"panneaux", terms:"termes", readiness:"Préparation",
    passmark:"Seuil de réussite : 12/20", check:"Vérifier", next:"Suivant", finish:"Terminer",
    correct:"Correct !", wrong:"Incorrect", your_score:"Votre score", passed:"Réussi",
    failed:"Échoué", retry:"Réessayer", back:"Retour",
    search_sign:"Rechercher un panneau...", search_term:"Rechercher un terme...",
    all:"Tous", listen:"Écouter", candidate:"Candidat", name:"Nom complet",
    save:"Enregistrer", reset:"Réinitialiser", language:"Langue", theme:"Thème",
    no_history:"Aucun examen passé.", attempts:"examens", avg:"Moyenne",
    best:"Meilleur", get_cert:"Obtenir le certificat", cert_locked:"Réussissez un examen (12/20) pour débloquer le certificat.",
    print:"Imprimer / PDF", flip:"Retourner", weak:"Points à améliorer",
    time_left:"Temps restant", question:"Question", of:"sur",
    school_setup:"Configuration de l'auto-école", school_name:"Nom de l'auto-école",
    location:"Emplacement", contact:"Téléphone / E-mail", save_continue:"Enregistrer et continuer",
    login:"Se connecter", choose_candidate:"Choisir un candidat", create_account:"Créer un compte",
    no_account:"Pas de compte ? Créez-en un", enter_pin:"Saisir le PIN", pin:"PIN (4-8 chiffres)",
    confirm_pin:"Confirmer le PIN", phone10:"Téléphone (10 chiffres)", wrong_pin:"PIN incorrect",
    pin_mismatch:"Les PIN ne correspondent pas", phone_exists:"Ce téléphone a déjà un compte",
    invalid_phone:"Le téléphone doit avoir 10 chiffres", invalid_pin:"Le PIN doit avoir 4-8 chiffres",
    logout:"Déconnexion", change_pin:"Changer le PIN", old_pin:"Ancien PIN", new_pin:"Nouveau PIN",
    school_info:"Infos de l'école", register:"S'inscrire", welcome_school:"Bienvenue",
    lessons:"Leçons", diagrams:"Schémas animés", lessons_hint:"Apprenez, puis testez-vous",
    lessons_intro:"Choisissez une leçon, lisez les règles clés, puis commencez un quiz sur ce sujet.",
    trans_review:"Les traductions françaises des questions d'examen sont en cours de révision. En cas de doute, passez au kinyarwanda (la langue de l'examen officiel).",
    key_points:"Points clés", start_quiz:"Commencer le quiz",
    study:"Étudier les questions", study_hint:"Parcourir toutes les Q&R",
    revision:"Fiches de révision", revision_hint:"Imprimez des fiches pour réviser hors de l'ordinateur",
    study_intro:"Étudiez chaque question avec sa réponse avant l'examen. La bonne réponse est en vert.",
    correct_answer:"La bonne réponse",
    legal:"Le Code de la route", legal_hint:"Lire la loi officielle (Journal Officiel)",
    legal_intro:"Documents sur la circulation routière. Chacun indique sa source, s'il est officiel et la date de sa dernière vérification.",
    search_law:"Rechercher dans la loi...", open_law:"Ouvrir", page:"Page",
    cu_title:"Mises à jour du contenu", cu_none:"Utilise les questions et panneaux fournis avec l'application.",
    cu_import:"Importer une mise à jour", cu_remove:"Supprimer", cu_removed:"Mise à jour supprimée",
    school_logo:"Logo", school_stamp:"Cachet de l'école", upload:"Choisir une image",
    my_details:"Mes informations", edit:"Modifier", phone:"Téléphone",
    owner_login:"Se connecter comme enseignant / propriétaire", owner_account:"Compte enseignant / propriétaire",
    owner_intro:"Ce compte est le seul à pouvoir modifier les infos de l'école. Définissez un PIN privé.",
    owner_name:"Nom de l'enseignant / propriétaire", owner_pin:"PIN propriétaire (4-8 chiffres)", owner_badge:"Enseignant",
    act_title:"Activer l'application", act_intro:"Cet ordinateur nécessite un code d'activation. Envoyez ce Machine ID à votre fournisseur, puis saisissez le code reçu.",
    act_machine:"Machine ID (cet ordinateur)", act_code:"Code (INGA-XXXX-XXXX-DESK-ROAD)", act_activate:"Activer",
    act_ok:"Activé !", act_bad:"Ce code n'est pas valide pour cet ordinateur.",
    report_q:"Signaler un problème", report_note:"Ajouter une note (facultatif)", report_send:"Envoyer", report_thanks:"Merci, c'est noté.",
    dashboard:"Tableau de bord", candidates:"Candidats", reports_title:"Questions signalées", no_reports:"Aucune question signalée.", resolve:"Résoudre", export_csv:"Exporter CSV",
    exams_taken:"Examens", best_score:"Meilleur", avg_score:"Moyenne", last_active:"Dernière activité", exam_ready:"Prêt", not_ready:"Pas prêt", no_candidates:"Aucun candidat.",
    backup:"Sauvegarder", restore:"Restaurer", backup_done:"Sauvegardé", restore_done:"Restauré", restore_bad:"Fichier non reconnu",
    flag:"Marquer", flagged:"Marquées", five_min:"Cinq minutes restantes.",
    font_size:"Taille du texte", locked_wait:"Trop de PIN erronés. Attendez", cert_serial:"N° du certificat",
    ob_skip:"Passer", ob_next:"Suivant", ob_start:"Commencer",
    sim:"Simulateur de sécurité routière", play:"Jouer et apprendre", g_learn:"APPRENDRE", g_exam:"EXAMEN", g_ref:"RÉFÉRENCE", g_me:"MON COMPTE", g_manage:"GESTION",
  }
};

const CAT_LABELS = {
  rusange:{rw:"Rusange",en:"General",fr:"Général"},
  ibyapa:{rw:"Ibyapa",en:"Road signs",fr:"Panneaux"},
  amatara:{rw:"Amatara",en:"Lights",fr:"Feux"},
  imirongo:{rw:"Imirongo",en:"Markings",fr:"Marquages"},
  inzira:{rw:"Inzira",en:"Roads",fr:"Routes"},
  umuvuduko:{rw:"Umuvuduko",en:"Speed",fr:"Vitesse"},
  ibipimo:{rw:"Ibipimo",en:"Measures",fr:"Mesures"},
  ibikoresho:{rw:"Ibikoresho",en:"Equipment",fr:"Équipement"},
  ibyaha:{rw:"Ibyaha",en:"Offences",fr:"Infractions"},
  amagambo:{rw:"Amagambo",en:"Terms",fr:"Termes"},
  uruhushya:{rw:"Uruhushya",en:"Licence",fr:"Permis"},
};

// Clean per-category icons (colored rounded tile + white glyph) - used on the lesson cards.
const CAT_ICON = {
  // General rules - clipboard with checks
  rusange:`<rect width="64" height="64" rx="16" fill="#1565c0"/><rect x="18" y="13" width="28" height="39" rx="4" fill="#fff"/><rect x="25" y="9" width="14" height="8" rx="3" fill="#fff"/><rect x="26" y="10" width="12" height="6" rx="2" fill="#1565c0"/><path d="M23 26 l3 3 5-6" stroke="#1565c0" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="34" y="26" width="9" height="2.6" rx="1.3" fill="#1565c0"/><path d="M23 36 l3 3 5-6" stroke="#1565c0" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="34" y="36" width="9" height="2.6" rx="1.3" fill="#1565c0"/>`,
  // Road signs - warning triangle
  ibyapa:`<rect width="64" height="64" rx="16" fill="#e53935"/><polygon points="32,13 53,49 11,49" fill="#fff"/><rect x="30" y="25" width="4" height="13" rx="2" fill="#e53935"/><circle cx="32" cy="44" r="2.6" fill="#e53935"/>`,
  // Lights & signals - traffic light
  amatara:`<rect width="64" height="64" rx="16" fill="#00695c"/><rect x="24" y="10" width="16" height="44" rx="6" fill="#fff"/><circle cx="32" cy="20" r="4.6" fill="#e5484d"/><circle cx="32" cy="32" r="4.6" fill="#ffb020"/><circle cx="32" cy="44" r="4.6" fill="#1db954"/>`,
  // Road markings - road with edges + dashed centre
  imirongo:`<rect width="64" height="64" rx="16" fill="#455a64"/><rect x="19" y="12" width="3.4" height="40" fill="#fff"/><rect x="41.6" y="12" width="3.4" height="40" fill="#fff"/><rect x="30.6" y="14" width="2.8" height="8" fill="#fff"/><rect x="30.6" y="28" width="2.8" height="8" fill="#fff"/><rect x="30.6" y="42" width="2.8" height="8" fill="#fff"/>`,
  // Speed - speedometer
  umuvuduko:`<rect width="64" height="64" rx="16" fill="#e65100"/><path d="M15 43 A 19 19 0 0 1 49 43" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><line x1="32" y1="43" x2="42" y2="29" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="43" r="3.4" fill="#fff"/>`,
  // Lanes & priority - straight arrow with a right branch
  inzira:`<rect width="64" height="64" rx="16" fill="#6a1b9a"/><path d="M26 50 L26 20" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M20 26 L26 19 L32 26" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 34 L40 34 L40 44" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 44 L40 51 L46 44" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  // Dimensions & measures - ruler
  ibipimo:`<rect width="64" height="64" rx="16" fill="#2e7d32"/><rect x="13" y="26" width="38" height="14" rx="2" fill="#fff"/><rect x="19" y="26" width="2.4" height="6" fill="#2e7d32"/><rect x="26" y="26" width="2.4" height="8" fill="#2e7d32"/><rect x="33" y="26" width="2.4" height="6" fill="#2e7d32"/><rect x="40" y="26" width="2.4" height="8" fill="#2e7d32"/><rect x="47" y="26" width="2.4" height="6" fill="#2e7d32"/>`,
  // Licence & permits - ID card
  uruhushya:`<rect width="64" height="64" rx="16" fill="#5d4037"/><rect x="12" y="18" width="40" height="28" rx="4" fill="#fff"/><circle cx="23" cy="28" r="4.4" fill="#5d4037"/><path d="M17 39 a6 6 0 0 1 12 0 z" fill="#5d4037"/><rect x="33" y="25" width="15" height="3" rx="1.5" fill="#5d4037"/><rect x="33" y="32" width="15" height="3" rx="1.5" fill="#5d4037"/><rect x="33" y="39" width="10" height="3" rx="1.5" fill="#5d4037"/>`,
  // Terms / glossary - open book
  amagambo:`<rect width="64" height="64" rx="16" fill="#0277bd"/><path d="M32 20c-4-3-11-3-16-2v25c5-1 12-1 16 2 4-3 11-3 16-2V18c-5-1-12-1-16 2z" fill="#fff"/><line x1="32" y1="22" x2="32" y2="47" stroke="#0277bd" stroke-width="2.4"/>`,
  // General equipment / offences fallbacks reuse general styling
  ibikoresho:`<rect width="64" height="64" rx="16" fill="#37474f"/><path d="M40 20a10 10 0 0 0-13 12l-11 11 5 5 11-11a10 10 0 0 0 12-13l-6 6-5-1-1-5z" fill="#fff"/>`,
  ibyaha:`<rect width="64" height="64" rx="16" fill="#b71c1c"/><rect x="29" y="16" width="6" height="22" rx="3" fill="#fff"/><circle cx="32" cy="46" r="4" fill="#fff"/>`,
};
for(const k in CAT_ICON){ const c=/fill="(#\w+)"/.exec(CAT_ICON[k])[1]; CAT_ICON[k]=CAT_ICON[k].split(c).join('var(--ico)'); }   // one colour for the whole set
function catIcon(cat, px){ const svg=CAT_ICON[cat]; return svg?`<svg viewBox="0 0 64 64" style="width:${px||52}px;height:${px||52}px">${svg}</svg>`:'📖'; }
function chipIcon(cat){ const svg=CAT_ICON[cat]; return svg?`<svg viewBox="0 0 64 64" style="width:18px;height:18px;vertical-align:middle;margin-right:6px">${svg}</svg>`:''; }

// ---------- Markings & signals (full port of Android RoadMarkings.ALL, SVG-drawn) ----------
const MK_GROUPS = ['imirongo','amatara','abapolisi'];
const MK_GROUP_LABEL = {
  imirongo:{rw:'Imirongo',en:'Road markings',fr:'Marquages'},
  amatara:{rw:'Amatara',en:'Traffic lights',fr:'Feux'},
  abapolisi:{rw:'Umupolisi',en:'Police signals',fr:'Police'},
};
const MARKINGS = [
  // ---- road markings (imirongo) ----
  ['M_SOLID','solid_white','imirongo',"Umurongo wera ukomeje","Solid white line","Ntugomba kuwurenga cyangwa kunyuranaho; ugabanya ibisate by'umuhanda.","Do not cross or overtake over it; it separates lanes or directions."],
  ['M_BROKEN','broken_white','imirongo',"Umurongo wera ucagaguye","Broken white line","Ushobora kuwurenga cyangwa kunyuranaho iyo umuhanda ufunguye kandi nta kaga.","You may cross or overtake when the road is clear and it is safe."],
  ['M_DOUBLE','double_solid','imirongo',"Imirongo ibiri ikomeje","Double solid line","Birabujijwe kuyirenga cyangwa kunyuranaho impande zombi.","Crossing or overtaking is prohibited from both directions."],
  ['M_MIXED','solid_broken','imirongo',"Ukomeje n'ucagaguye","One solid, one broken","Urenga gusa uvuye ku ruhande rw'umurongo ucagaguye.","Cross only from the side of the broken line."],
  ['M_ZEBRA','zebra','imirongo',"Inzira y'abanyamaguru","Pedestrian crossing (zebra)","Aho abanyamaguru bambukira; guha inzira abanyamaguru.","Where pedestrians cross; give way to pedestrians."],
  ['M_STOP','stop_line','imirongo',"Umurongo wo guhagarara","Stop line","Hagarara mbere y'uyu murongo ku kimenyetso cya STOP cyangwa itara ritukura.","Stop before this line at a STOP sign or red light."],
  ['M_ARROW','lane_arrow','imirongo',"Umwambi w'icyerekezo","Lane direction arrow","Werekana icyerekezo ugomba gukurikira uri muri iki gisate.","Shows the direction you must follow from this lane."],
  ['M_YELLOW','yellow_edge','imirongo',"Umurongo w'umuhondo ku nkombe","Yellow edge line","Birabujijwe guhagarara cyangwa gupaki aho uyu murongo uri.","No stopping or parking where this yellow line is marked."],
  ['M_GIVEWAY','giveway','imirongo',"Umurongo wo gutanga inzira","Give-way line","Guha inzira ibinyabiziga biri ku muhanda ufite uburenganzira.","Give way to traffic on the priority road."],
  ['M_BOX','box_junction','imirongo',"Ubuso bufite imisaraba y'umuhondo","Yellow box junction","Ntwinjire kuri ubu buso keretse igihe aho usohokera hafunguye.","Do not enter the box unless your exit is clear."],
  ['M_HATCH','diagonal_hatch','imirongo',"Ubuso bwambitswe imirongo","Hatched / chevron area","Butandukanya imigendere y'ibinyabiziga; ntugomba kubugendaho.","It separates traffic streams; you must not drive on it."],
  ['M_BUS','bus_lane','imirongo',"Agahanda k'ibinyamitende","Bus / public-transport lane","Kagenewe bisi n'ibinyabiziga rusange gusa mu masaha yagenwe.","Reserved for buses and public transport only during set hours."],
  ['M_CYCLE','cycle_lane','imirongo',"Agahanda k'amagare","Cycle lane","Kagenewe abanyamagare gusa; ibindi binyabiziga ntibikagendamo.","Reserved for cyclists only; other vehicles must keep out."],
  // ---- traffic lights (amatara) ----
  ['L_RED','light_red','amatara',"Itara ritukura","Red light","Hagarara; ntugomba kurenga umurongo wo guhagarara.","Stop; you must not go past the stop line."],
  ['L_AMBER','light_amber','amatara',"Itara ry'umuhondo","Amber light","Itegure guhagarara; ntutangire kwambuka.","Prepare to stop; do not start crossing."],
  ['L_GREEN','light_green','amatara',"Itara ry'icyatsi","Green light","Ushobora gukomeza iyo inzira ifunguye.","You may proceed if the way is clear."],
  ['L_REDAMBER','light_red_amber','amatara',"Umutuku n'umuhondo icyarimwe","Red + amber together","Itara rigiye guhinduka icyatsi; komeza uhagaze kugeza rimyatse icyatsi.","The light is about to turn green; keep waiting until green shows."],
  ['L_ARROW_L','light_arrow_left','amatara',"Umwambi w'icyatsi (ibumoso)","Green arrow (left)","Wemerewe gukata ibumoso gusa igihe uyu mwambi waka.","You may turn left only while this green arrow is lit."],
  ['L_ARROW_R','light_arrow_right','amatara',"Umwambi w'icyatsi (iburyo)","Green arrow (right)","Wemerewe gukata iburyo gusa igihe uyu mwambi waka.","You may turn right only while this green arrow is lit."],
  ['L_ARROW_S','light_arrow_straight','amatara',"Umwambi w'icyatsi (imbere)","Green arrow (straight)","Wemerewe gukomeza imbere gusa igihe uyu mwambi waka.","You may go straight ahead only while this green arrow is lit."],
  ['L_FLASH','light_amber_flash','amatara',"Itara ry'umuhondo rimyatsa","Flashing amber","Komeza witonze utange inzira; ntibitegeka guhagarara ariko witondere icyago.","Proceed with caution and give way; not a stop, but a hazard warning."],
  ['L_PED_STOP','light_ped_stop','amatara',"Umuntu utukura: hagarara","Pedestrian red (stand)","Ishusho itukura y'umuntu uhagaze: abanyamaguru bategereza, ntibambuke.","A red standing figure: pedestrians must wait and not cross."],
  ['L_PED_GO','light_ped_go','amatara',"Umuntu w'icyatsi: ambuka","Pedestrian green (walk)","Ishusho y'icyatsi y'umuntu ugenda: abanyamaguru bashobora kwambuka bitonze.","A green walking figure: pedestrians may cross with care."],
  // ---- police signals (abapolisi) ----
  ['P_STOP_ALL','police_stop_all','abapolisi',"Ukuboko hejuru: buri wese ahagarara","Arm raised up: everyone stops","Umupolisi uzamuye ukuboko hejuru: abaturutse impande zose bagomba guhagarara.","Officer with one arm raised vertically: traffic from every direction must stop."],
  ['P_ARMS_SIDE','police_arms_side','abapolisi',"Amaboko atambitse impande zombi","Arms out sideways","Abaturutse imbere n'inyuma y'umupolisi bahagarara; abari ku mpande ze bashobora gukomeza.","Traffic facing the officer's chest or back stops; traffic to the sides may go."],
  ['P_STOP_FRONT','police_stop_front','abapolisi',"Ukuboko imbere: hagarara","One arm out to the front","Ukuboko kumwe kwatambitswe imbere kubwira ababyerekejeho guhagarara.","One arm extended toward the front tells traffic in front to stop."],
  ['P_GO','police_beckon','abapolisi',"Gutumira ngo utambuke","Beckoning you to proceed","Umupolisi akuzungurutsa ukuboko akwereka ko wemerewe gukomeza.","The officer waves an arm to invite you to move forward."],
  ['P_SLOW','police_slow','abapolisi',"Ukuboko kumanuka: gabanya umuvuduko","Arm moving down: slow down","Umupolisi amanura ukuboko buhoro akwereka ko ugomba kugabanya umuvuduko.","The officer moves an arm up and down to tell you to slow down."],
].map(a=>({id:a[0],kind:a[1],group:a[2],name:{rw:a[3],en:a[4],fr:a[4]},meaning:{rw:a[5],en:a[6],fr:a[6]}}));

// SVG art per marking kind (viewBox 0 0 120 80). Road bg for imirongo; housing for lights; figure for police.
const ROAD = '<rect width="120" height="80" fill="#41474e"/>';
const MK_SVG = {
  solid_white: ROAD+'<rect x="57" y="8" width="6" height="64" fill="#fff"/>',
  broken_white: ROAD+'<rect x="57" y="8" width="6" height="16" fill="#fff"/><rect x="57" y="32" width="6" height="16" fill="#fff"/><rect x="57" y="56" width="6" height="16" fill="#fff"/>',
  double_solid: ROAD+'<rect x="50" y="8" width="6" height="64" fill="#fff"/><rect x="64" y="8" width="6" height="64" fill="#fff"/>',
  solid_broken: ROAD+'<rect x="50" y="8" width="6" height="64" fill="#fff"/><rect x="64" y="8" width="6" height="16" fill="#fff"/><rect x="64" y="32" width="6" height="16" fill="#fff"/><rect x="64" y="56" width="6" height="16" fill="#fff"/>',
  zebra: ROAD+[16,32,48,64,80,96].map(x=>`<rect x="${x}" y="10" width="10" height="60" fill="#fff"/>`).join(''),
  stop_line: ROAD+'<rect x="8" y="34" width="104" height="12" fill="#fff"/>',
  lane_arrow: ROAD+'<polygon points="60,14 76,42 66,42 66,66 54,66 54,42 44,42" fill="#fff"/>',
  yellow_edge: ROAD+'<rect x="12" y="8" width="6" height="64" fill="#ffcf33"/><rect x="102" y="8" width="6" height="64" fill="#ffcf33"/>',
  giveway: ROAD+[18,40,62,84].map(x=>`<polygon points="${x},20 ${x+16},20 ${x+8},34" fill="#fff"/>`).join(''),
  box_junction: ROAD+'<rect x="14" y="12" width="92" height="56" fill="none" stroke="#ffcf33" stroke-width="4"/>'+[0,1,2,3,4,5].map(i=>`<line x1="${14+i*18}" y1="12" x2="14" y2="${12+i*11}" stroke="#ffcf33" stroke-width="2"/><line x1="${106-i*18}" y1="68" x2="106" y2="${68-i*11}" stroke="#ffcf33" stroke-width="2"/>`).join(''),
  diagonal_hatch: ROAD+'<rect x="40" y="8" width="40" height="64" fill="none" stroke="#fff" stroke-width="3"/>'+[0,1,2,3,4].map(i=>`<line x1="40" y1="${12+i*14}" x2="80" y2="${8+i*14-6}" stroke="#fff" stroke-width="2"/>`).join(''),
  bus_lane: ROAD+'<rect x="57" y="8" width="6" height="12" fill="#fff"/><rect x="57" y="60" width="6" height="12" fill="#fff"/><text x="60" y="46" font-size="20" font-weight="800" fill="#fff" text-anchor="middle" font-family="Arial">BUS</text>',
  cycle_lane: ROAD+'<g stroke="#fff" stroke-width="3" fill="none"><circle cx="44" cy="50" r="10"/><circle cx="78" cy="50" r="10"/><path d="M44 50 L58 50 L66 34 M52 50 L66 34 L78 50"/></g><rect x="62" y="30" width="10" height="4" fill="#fff"/>',
};
// the police signals are drawn by officer.js: a jointed figure that makes the gesture
const COP_POSE={police_stop_all:'stop_all',police_arms_side:'arms_side',police_stop_front:'stop_front',police_beckon:'beckon',police_slow:'slow'};
const COP_BACK='<rect x="-60" y="-70" width="320" height="380" fill="#d9e8f6"/><path d="M-60 190V96h34V70h40v60h26v-24h30v84zM170 190v-70h26V84h44v36h20v70z" fill="#bccfe3"/><path d="M-60 188h320v122H-60z" fill="#8fae7d"/><path d="M-60 212h320v98H-60z" fill="#59616f"/><path d="M-60 216h320" stroke="#e9edf3" stroke-width="3"/><path d="M-50 262h44M206 262h44" stroke="#fff" stroke-width="5"/>';
// where a signal comes from: the article, or a note that the decree does not describe it
function mkSource(k){
  const n=/police_(stop_all|arms_side)/.test(k)?5:k==='light_amber_flash'?107:/^light_/.test(k)&&k!=='light_red_amber'?104:0; if(!COP_POSE[k]&&!Lights.kinds[k]) return '';
  return `<small class="mk-src">${n?loc({rw:`Ingingo ya ${n} y’Iteka 85/01`,en:`Article ${n}, Decree 85/01`,fr:`Article ${n}, arrêté 85/01`}):k==='light_red_amber'?loc({rw:'Ntibivugwa mu Iteka 85/01',en:'Not described in Decree 85/01',fr:'Absent de l’arrêté 85/01'}):loc({rw:'Ikoreshwa mu muhanda; ntikiri mu Iteka 85/01',en:'Common practice; not described in Decree 85/01',fr:'Usage courant ; absent de l’arrêté 85/01'})}</small>`;
}
function mkArt(k){ return Lights.kinds[k]?Lights.svg(k):COP_POSE[k]?`<svg class="mk-cop" viewBox="-54 -62 308 368" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${COP_BACK}${Officer.svg(COP_POSE[k],{inner:1})}</svg>`:`<svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${MK_SVG[k]||''}</svg>`; }
function mkName(m){ return m.name[S.lang]||m.name.rw; }
function mkMeaning(m){ return m.meaning[S.lang]||m.meaning.rw; }

// ---------- State ----------
let DB = { questions:[], signs:[], glossary:[] };
let S = {
  lang:"rw", theme:"light", name:"", textScale:1,
  school:{ name:"", location:"", contact:"" },
  owner:null,           // {name, salt, pinHash} - school owner/teacher (edits school info)
  role:"candidate",     // transient: "candidate" | "owner"
  accounts:[],          // {phone, name, salt, pinHash, createdAt}
  currentPhone:null,
  progress:{},          // phone -> {qstats:{}, history:[]}
  reports:[],           // school-wide reported questions: {qid, stem, reason, note, by, phone, date}
  exams:{},             // phone -> the exam in progress, so a refresh or a closed tab does not lose it
  dev:'',               // short id of this device, so practice on two devices adds up
  reading:{},           // document file -> {last page, kept pages}, on this device only
  lockouts:{},          // phone -> {fails, until} PIN throttle
  onboarded:false,      // first-run intro shown once per install
  qstats:{},            // live ref to current session's qstats
  history:[],           // live ref to current session's history
};
const OWNER_KEY='__owner__';
function isOwner(){ return S.role==='owner'; }
function t(k){ return (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k; }
// Every name, note or imported text goes through esc() before it is put in a page.
function esc(v){ return String(v==null?'':v).replace(/[&<>"'`]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','`':'&#96;'})[c]); }
// Buttons made from text name an action here instead of carrying code, so the page can forbid inline scripts altogether.
const ACTIONS={};
function act(name,...args){ return `data-do="${name}" data-args="${esc(JSON.stringify(args))}"`; }
function actBox(name,...args){ return `role="button" tabindex="0" ${act(name,...args)}`; }
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-do]'); if(!el||el.disabled) return;
  const f=ACTIONS[el.dataset.do]; if(f) f(...JSON.parse(el.dataset.args||'[]'));
});
document.addEventListener('error',e=>{ const el=e.target; if(el&&el.tagName==='IMG') el.style.display='none'; },true);   // a missing picture leaves no broken icon
function loc(o){ if(!o) return ""; return o[S.lang] || o.rw || o.en || o.fr || ""; }
function catLabel(c){ const x=CAT_LABELS[c]; return x?loc(x):c; }

// ---- Per-candidate extras: exam-date countdown, daily goal, teacher assignment (#3/#8) ----
function sess(){ const k=sessionKey(); if(k){ if(!S.progress[k]) S.progress[k]={qstats:{},history:[]}; return S.progress[k]; } return {}; }
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function bumpDaily(){ const sp=sess(); const k=todayKey(); if(!sp.daily||sp.daily.key!==k) sp.daily={key:k,count:0}; sp.daily.count++; }
function dailyCount(){ const sp=sess(); return (sp.daily&&sp.daily.key===todayKey())?sp.daily.count:0; }
function dailyGoal(){ return sess().dailyGoal||20; }
function daysUntilExam(){ const sp=sess(); if(!sp.testDate) return null; const tgt=new Date(sp.testDate); tgt.setHours(0,0,0,0); const now=new Date(); now.setHours(0,0,0,0); return Math.round((tgt-now)/86400000); }
// Per-category accuracy from a qstats blob, weakest first (unseen categories count as weak).
function weakCatsFrom(qstats, all){
  const cats=[...new Set(all.map(q=>q.category).filter(Boolean))];
  return cats.map(c=>{
    const ids=all.filter(q=>q.category===c).map(q=>q.id);
    let seen=0, correct=0; ids.forEach(id=>{ const st=qstats[id]; if(st&&st.seen){ seen+=st.seen; correct+=st.correct||0; } });
    return { cat:c, seen, acc: seen? correct/seen : 0, total:ids.length };
  }).sort((a,b)=> (a.seen? a.acc : -1) - (b.seen? b.acc : -1));
}

async function persist(){
  document.documentElement.lang=S.lang;
  const ok=await window.api.setStore({
    lang:S.lang, theme:S.theme, school:S.school, owner:S.owner, textScale:S.textScale,
    accounts:S.accounts, currentPhone:S.currentPhone, progress:S.progress,
    reports:S.reports, lockouts:S.lockouts, onboarded:S.onboarded, listenMode:S.listenMode, cloud:S.cloud, exams:S.exams, dev:S.dev, reading:S.reading,
  });
  storageWarning(ok===false);
  if(window.Cloud) Cloud.changed();   // send what changed to the cloud account, if this device is signed in
}
// Browsers refuse to save when their storage is full or blocked. The learner must know, because their work would be lost.
function storageWarning(failed){
  let b=document.getElementById('storeWarn');
  if(!failed){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement('div'); b.id='storeWarn'; b.className='store-warn'; b.setAttribute('role','alert'); document.body.appendChild(b); }
  b.textContent='⚠ '+loc({rw:'Ibyo ukoze ntibibitswe: ububiko bw\'iyi mushakisha bwuzuye. Siba ibindi bibitswe cyangwa winjire kuri konti yo kuri interineti.',en:'Your work is not being saved: this browser\'s storage is full or blocked. Free some space, or sign in to a cloud account in Settings.',fr:'Votre travail n\'est pas enregistré : le stockage du navigateur est plein ou bloqué. Libérez de l\'espace ou connectez-vous au compte en ligne.'});
}
// The storage key for the current session's progress (candidate phone, or the owner namespace).
function sessionKey(){ return isOwner() ? OWNER_KEY : S.currentPhone; }
// Write the current session's live progress back into its namespace, then save.
function saveProgress(){
  const k=sessionKey();
  // Merge, don't replace: the progress blob also holds daily-goal counters, the test date and any
  // teacher assignment (#3/#8), which a bare {qstats,history} rebuild would silently wipe.
  if(k) S.progress[k] = Object.assign({}, S.progress[k], { qstats:S.qstats, history:S.history });
  if(window.People) People.saved();
  return persist();
}

// ---------- Accounts (mirror Android AccountStore: salted SHA-256, 10-digit phone, 4-8 digit PIN) ----------
async function sha256Hex(str){ const b=await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); }
function newSalt(){ const b=new Uint8Array(16); crypto.getRandomValues(b); return [...b].map(x=>x.toString(16).padStart(2,'0')).join(''); }
function accGet(phone){ return S.accounts.find(a=>a.phone===phone); }
function validPhone(p){ return /^\d{10}$/.test(p); }
function validPin(p){ return /^\d{4,8}$/.test(p); }
// PINs are short, so the check is made slow on purpose: a copied file cannot be guessed quickly. Older accounts used one fast
// hash; they are upgraded the next time the right PIN is typed.
const PIN_ROUNDS=210000;
async function pinHashOf(salt,pin,rounds){
  if(!rounds) return sha256Hex(salt+pin);
  const key=await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const b=await crypto.subtle.deriveBits({ name:'PBKDF2', hash:'SHA-256', salt:new TextEncoder().encode(salt), iterations:rounds }, key, 256);
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function setPin(rec,pin){ rec.salt=newSalt(); rec.rounds=PIN_ROUNDS; rec.pinHash=await pinHashOf(rec.salt,pin,PIN_ROUNDS); delete rec.needsPin; }
async function checkPin(rec,pin){
  if(!rec||!rec.pinHash||rec.pinHash!==await pinHashOf(rec.salt,pin,rec.rounds)) return false;
  if(!rec.rounds){ await setPin(rec,pin); await persist(); }
  return true;
}
async function accRegister(phone,name,pin){
  if(accGet(phone)) return false;
  const rec={ phone, name:(name||'').trim().slice(0,80)||phone, createdAt:Date.now() };
  await setPin(rec,pin); S.accounts.push(rec);
  await persist(); return true;
}
async function accAuth(phone,pin){ return checkPin(accGet(phone),pin); }
async function ownerCreate(name,pin){ const o={ name:(name||'').trim().slice(0,80)||loc({rw:'Umwarimu',en:'Teacher',fr:'Enseignant'}) }; await setPin(o,pin); S.owner=o; await persist(); }
async function ownerAuth(pin){ return checkPin(S.owner,pin); }
async function accChangePin(phone,oldPin,newP){
  const a=accGet(phone); if(!a||!validPin(newP)||!(await checkPin(a,oldPin))) return false;
  await setPin(a,newP); await persist(); return true;
}
// Wrong PINs: five tries, then a wait that doubles each time (30 seconds up to an hour). The same rule guards the teacher account.
function lockLeft(k){ const lk=S.lockouts[k]; return lk&&lk.until>Date.now()?Math.ceil((lk.until-Date.now())/1000):0; }
function waitText(sec){ return t('locked_wait')+' '+(sec>90?Math.ceil(sec/60)+' min':sec+'s'); }
async function guardedPin(k,check){
  const left=lockLeft(k); if(left) return waitText(left);
  if(await check()){ delete S.lockouts[k]; await persist(); return ''; }
  const f=((S.lockouts[k]&&S.lockouts[k].fails)||0)+1, wait=f>=5?Math.min(3600,30*Math.pow(2,f-5)):0;
  S.lockouts[k]={ fails:f, until:wait?Date.now()+wait*1000:0 }; await persist();
  return wait?waitText(wait):t('wrong_pin')+' ('+(5-f)+')';
}

// ---------- Content update: base assets, overlaid by an imported bundle (questions merge by id) ----------
let CONTENT_VERSION = 0;
function applyContent(){
  DB.questions = window.api.loadQuestions() || [];
  DB.signs = window.api.loadSigns() || [];
  DB.glossary = window.api.loadGlossary() || [];
  DB.lessons = window.api.loadLessons() || [];
  DB.gazette = window.api.loadGazette() || [];
  CONTENT_VERSION = 0;
  const up = (typeof CONTENT_BUNDLE !== 'undefined') ? CONTENT_BUNDLE : null;
  if(up){
    CONTENT_VERSION = up.version || 0;
    if(Array.isArray(up.questions)){ // merge/override by id, keep only examinable
      const byId = new Map(DB.questions.map(q=>[q.id,q]));
      for(const q of up.questions){ if(q&&q.id) byId.set(q.id, q); }
      DB.questions = [...byId.values()].filter(q=>q.options&&q.options.some(o=>o.correct));
    }
    if(Array.isArray(up.signs)) DB.signs = up.signs;       // replace wholesale
    if(Array.isArray(up.glossary)) DB.glossary = up.glossary;
  }
}
let CONTENT_BUNDLE = null;
// The full content arrived after the app had started (slow connection): use it now, but never in the middle of an exam or an exercise.
window.__amgContent=function(){
  if(EX&&!EX.done){ setTimeout(window.__amgContent,20000); return; }
  applyContent(); if(document.getElementById('gate')&&!S.currentPhone) return;
  if(['home','lessons','signs','study','glossary'].includes(current)) go(current);
};

// ---------- Boot ----------
async function boot(){
  applyTheme(); document.documentElement.lang=S.lang;
  buildLang();
  document.getElementById('themeToggle').onclick = toggleTheme;
  // Node-locked activation: the app is unusable on this computer until a valid
  // INGA-XXXX-XXXX-DESK-ROAD code (bound to this machine) is entered once.
  const lic = await window.api.licenseInfo();
  if(!lic.activated){ return activationGate(lic.machineId); }
  await bootAfterLicense();
}
async function activationGate(machineId){
  gate(`<h1>${t('act_title')}</h1>
    <p class="g-lead">${t('act_intro')}</p>
    <div class="field"><label>${t('act_machine')}</label>
      <div class="row"><input id="actMid" value="${machineId}" readonly style="flex:1;font-family:monospace;letter-spacing:1px"/>
      <button class="btn ghost sm" id="actCopy">📋</button></div></div>
    <div class="field"><label>${t('act_code')}</label>
      <input id="actCode" placeholder="INGA-XXXX-XXXX-DESK-ROAD" style="font-family:monospace;letter-spacing:1px;text-transform:uppercase"/></div>
    <div class="err" id="actErr"></div>
    <button class="btn sign wide" id="actGo">${t('act_activate')}</button>`,{again:()=>activationGate(machineId)});
  document.getElementById('actCopy').onclick=()=>{ navigator.clipboard.writeText(machineId); toast('📋 '+machineId); };
  const go=async()=>{
    const r=await window.api.activate(document.getElementById('actCode').value);
    if(r&&r.ok){ toast('✓ '+t('act_ok')); await bootAfterLicense(); }
    else gateErr('actErr', t('act_bad'));
  };
  gateGo('actGo',go);
}
async function bootAfterLicense(){
  CONTENT_BUNDLE = await window.api.loadContentUpdate();
  applyContent();
  const saved = await window.api.getStore();
  if(saved){
    S.lang = saved.lang || 'rw';
    S.theme = saved.theme || 'light';
    S.school = saved.school || { name:"", location:"", contact:"" };
    S.accounts = saved.accounts || [];
    S.owner = saved.owner || null;
    S.progress = saved.progress || {};
    S.reports = saved.reports || [];
    S.lockouts = saved.lockouts || {};
    S.textScale = saved.textScale || 1;
    S.onboarded = !!saved.onboarded;
    S.listenMode = !!saved.listenMode;
    S.cloud = saved.cloud || null;
    S.exams = saved.exams || {}; S.reading = saved.reading || {};
    S.dev = saved.dev || '';
  }
  if(!S.dev) S.dev=newSalt().slice(0,8);
  S.role='candidate';
  applyTextScale();
  // Single shared machine: never auto-restore a session. Closing/reopening the app requires the
  // candidate to sign in again, so the next person can't land in someone else's account.
  S.currentPhone = (saved && saved.currentPhone) || null;   // web: stay signed in on this device
  applyTheme();
  buildLang();
  document.getElementById('themeToggle').onclick = toggleTheme;
  if(window.Cloud) Cloud.start();
  authGate();
}

// Decide what to show: school setup (installed app only), welcome for a new person, the account list for people already here, or the app.
function authGate(){
  if(!S.school || !S.school.name){ return S.onboarded ? schoolSetup() : introScreen(schoolSetup); }
  if(!S.currentPhone || !accGet(S.currentPhone)){ S.currentPhone=null; return loginScreen(); }
  enterApp();
}
function welcomeScreen(){
  gate(`<h1>${loc({rw:'Murakaza neza',en:'Welcome',fr:'Bienvenue'})}</h1>
    <p class="g-lead">${loc({rw:"Itegure ikizamini cy'uruhushya rw'agateganyo rwo gutwara ibinyabiziga: ibyapa, ibibazo n'amategeko.",en:'Prepare for the provisional driving-licence theory test: road signs, questions and the law.',fr:"Préparez l'examen théorique du permis provisoire : panneaux, questions et loi."})}</p>
    <button class="btn sign wide" id="wcNew">${t('create_account')} →</button>
    <button class="btn ghost wide" id="wcIn">${t('login')}</button>
    <button class="g-link" id="wcIntro">${loc({rw:'Reba uko porogaramu ikora',en:'See how the app works',fr:"Voir comment fonctionne l'application"})}</button>
    ${canTeach()?`<button class="g-link" id="toOwner">🏫 ${t('owner_login')}</button>`:''}
    <p class="g-safe"><span aria-hidden="true">🛡</span><span>${loc({rw:'Umutekano wo mu muhanda ureba buri wese.',en:'Road safety is everyone’s responsibility.',fr:"La sécurité routière est l'affaire de tous."})}</span></p>`,{kind:'welcome',again:welcomeScreen});
  document.getElementById('wcNew').onclick=()=>S.onboarded?registerScreen():introScreen(registerScreen);
  document.getElementById('wcIn').onclick=()=>window.Cloud?Cloud.signInGate():registerScreen();
  document.getElementById('wcIntro').onclick=()=>introScreen(welcomeScreen);
  const ow=document.getElementById('toOwner'); if(ow) ow.onclick=ownerLogin;
}
// The four introduction screens. Shown once before the first registration, and again from the welcome screen or Settings. `then` is where it leads.
const INTRO=[
  {t:{rw:"Menya ibyapa n'amategeko y'umuhanda.",en:'Understand road signs and traffic rules.',fr:'Comprenez les panneaux et les règles.'},
   b:{rw:'Reba ibyapa byose, icyo bisobanura, kandi usome amategeko mu Igazeti ya Leta.',en:'See every sign and what it means, and read the law in the Official Gazette.',fr:'Voyez chaque panneau et son sens, et lisez la loi au Journal officiel.'},
   pic:()=>`<div class="in-signs" role="img" aria-label="${loc({rw:"Ibyapa bitandatu byo mu muhanda",en:'Six road signs',fr:'Six panneaux routiers'})}">${['B.2a','A.1a','C.1','C.13a','D.1a','A.19'].map(c=>DB.signs.find(s=>s.code===c)).filter(s=>s&&s.assetId).map(s=>`<span>${signImg(s)}</span>`).join('')}</div>`},
  {t:{rw:'Imenyereze wigirire icyizere.',en:'Practise with confidence.',fr:'Entraînez-vous avec confiance.'},
   b:{rw:"Subiza ibibazo, urebe impamvu y'igisubizo n'aho ugeze. Ikizamini cyo kwimenyereza gifite ibibazo 20 mu minota 20.",en:'Answer questions, see why, and follow your progress. The mock exam has 20 questions in 20 minutes.',fr:"Répondez, voyez pourquoi et suivez vos progrès. L'examen blanc compte 20 questions en 20 minutes."},
   pic:()=>{ const s=c=>DB.signs.find(x=>x.code===c), n=c=>{ const x=s(c); return x?esc(loc(x.meaning).split(/[:.(]/)[0].trim()):''; };
     return `<div class="in-q" role="img" aria-label="${loc({rw:"Urugero rw'ikibazo gisubije neza",en:'Example of a question answered correctly',fr:"Exemple de question bien répondue"})}"><div class="in-bar"><i></i></div><img src="assets/signs/images/${(s('A.1a')||{}).assetId}.png" alt=""/><b>${loc({rw:'Iki cyapa gisobanura iki?',en:'What does this sign mean?',fr:'Que signifie ce panneau ?'})}</b>
      <p>${n('C.1')}</p><p class="on"><span>${n('A.1a')}</span>✓</p><p>${n('A.1b')}</p></div>`; }},
  {t:{rw:'Reba uko ibinyabiziga bigenda mu muhanda.',en:'Understand real road situations visually.',fr:'Visualisez les situations de la route.'},
   b:{rw:'Ibishushanyo bigenda bikwereka ugomba gutambuka mbere, intambwe ku yindi.',en:'Moving diagrams show who goes first, step by step.',fr:'Des schémas animés montrent qui passe en premier, étape par étape.'},
   pic:()=>`<div class="in-dg" id="inDg" role="img" aria-label="${loc({rw:"Igishushanyo cy'isangano ry'umuhanda n'imodoka ebyiri",en:'Diagram of a crossroads with two cars',fr:"Schéma d'un carrefour avec deux voitures"})}"></div>`,
   run:()=>{ const b=document.getElementById('inDg'), sc=window.Diagrams&&Diagrams.get('right'); return b&&sc?Diagrams.mount(b,sc,()=>{}):null; }},
  {photo:'kigali',t:{rw:'Itegure gutwara mu mutekano.',en:'Prepare yourself for safer driving.',fr:'Préparez-vous à conduire plus sûrement.'},
   b:{rw:'Umaze gufungura porogaramu rimwe, wiga aho uri hose, nubwo nta interineti waba ufite.',en:'Once you have opened the app, you can learn anywhere, even without internet.',fr:"Une fois l'application ouverte, apprenez partout, même sans internet."}},
];
ACTIONS.replayIntro=()=>introScreen(()=>{ hideGate(); go('settings'); buildLang(); });
function introScreen(then,at){
  let i=at||0, m=null;
  const n=INTRO.length, stop=()=>{ if(m) m.stop(); m=null; };
  const done=async()=>{ stop(); if(!S.onboarded){ S.onboarded=true; await persist(); } then(); };
  const render=()=>{ const sl=INTRO[i], last=i===n-1; stop();
    gate(`<div class="in-dots" role="img" aria-label="${i+1} / ${n}">${INTRO.map((_,j)=>`<i class="${j===i?'on':''}"></i>`).join('')}</div>
      <h1>${loc(sl.t)}</h1><p class="g-lead">${loc(sl.b)}</p>
      <div class="in-nav">${i?`<button class="btn ghost" id="obBack">← ${loc({rw:'Inyuma',en:'Previous',fr:'Précédent'})}</button>`:`<button class="btn ghost" id="obSkip">${t('ob_skip')}</button>`}<button class="btn sign" id="obNext">${last?t('ob_start'):t('ob_next')} →</button></div>
      ${i&&!last?`<button class="g-link" id="obSkip">${t('ob_skip')}</button>`:''}`,{kind:'intro'+(sl.photo?' g-photo':''),stage:sl.pic?sl.pic():'',photo:sl.photo,again:render});
    if(sl.run){ m=sl.run(); if(m) m.play(); }
    document.getElementById('obNext').onclick=()=>{ if(last) done(); else { i++; render(); } };
    const b=document.getElementById('obBack'), sk=document.getElementById('obSkip');
    if(b) b.onclick=()=>{ i--; render(); }; if(sk) sk.onclick=done;
  };
  render();
}
function enterApp(){
  if(isOwner()){ S.name = (S.owner&&S.owner.name) || loc({rw:'Umwarimu',en:'Teacher',fr:'Enseignant'}); }
  else { const acc = accGet(S.currentPhone); S.name = acc ? acc.name : ''; }
  const k = sessionKey();
  S.progress[k] = S.progress[k] || { qstats:{}, history:[] };
  S.qstats = S.progress[k].qstats;
  S.history = S.progress[k].history;
  if(!S.onboarded){ S.onboarded=true; persist(); }   // someone with an account does not need the introduction
  hideGate();
  buildNav(); updateCandidateChip(); if(window.People) People.entered();
  if(!resumeExam()) go('home');
}
function logout(){ S.currentPhone=null; S.role='candidate'; persist(); loginScreen(); }

function applyTheme(){
  document.documentElement.setAttribute('data-theme', S.theme);
  document.getElementById('themeToggle').textContent = S.theme==='dark'?'☀️':'🌙';
}
function toggleTheme(){ S.theme = S.theme==='dark'?'light':'dark'; applyTheme(); persist(); }
function applyTextScale(){ document.documentElement.style.fontSize = Math.round((S.textScale||1)*16)+'px'; }

function reportQuestion(q){ Guide.report('question',q.id); }     // guide.js

function buildLang(){
  const el=document.getElementById('langSwitch'); el.innerHTML='';
  ['rw','en','fr'].forEach(l=>{
    const b=document.createElement('button'); b.className='lang-btn'+(S.lang===l?' active':'');
    b.textContent=l.toUpperCase(); b.onclick=()=>{ S.lang=l; persist(); buildNav(); buildLang(); go(current); };
    el.appendChild(b);
  });
}

// The menu hides itself. Computers and tablets: a narrow strip of icons that opens over the page when the mouse, the keyboard or the ☰ button asks for it
// and closes again; the ☰ button with a mouse keeps it open for good (remembered on this device). Every screen: reading downwards hides the bars, going up brings them back.
const AutoMenu=(()=>{
  const KEY='amg_menu', body=document.body, side=document.querySelector('.sidebar'), btn=document.getElementById('navBtn'), page=document.getElementById('view'), top=document.querySelector('.topbar'), low=document.getElementById('tabs');
  let keep=false, timer=0, last=0, quiet=0; try{ keep=localStorage.getItem(KEY)==='open'; }catch(e){}
  const isOpen=()=>body.classList.contains('nav-open');
  function open(on){ clearTimeout(timer); body.classList.toggle('nav-open',!!on&&!keep); words(); }
  function words(){ const s=keep||isOpen(), x=keep?loc({rw:'Hisha menyu',en:'Hide the menu by itself',fr:'Masquer le menu automatiquement'}):loc({rw:'Fungura menyu',en:'Open the menu',fr:'Ouvrir le menu'}); btn.title=x; btn.setAttribute('aria-label',x); btn.setAttribute('aria-expanded',s); btn.setAttribute('aria-controls','nav'); }
  function pin(on){ keep=on; try{ localStorage.setItem(KEY,on?'open':'auto'); }catch(e){} body.classList.toggle('nav-auto',!on); open(false); }
  function bars(on){ if(on===!body.classList.contains('bars-off')) return; quiet=Date.now()+320; if(!on){ top.style.setProperty('--h',top.offsetHeight+'px'); low.style.setProperty('--h',low.offsetHeight+'px'); } body.classList.toggle('bars-off',!on); }
  side.addEventListener('pointerenter',e=>{ if(e.pointerType==='touch'||!matchMedia('(any-hover: hover)').matches) return; clearTimeout(timer); timer=setTimeout(()=>open(true),140); });
  side.addEventListener('pointerleave',e=>{ if(e.pointerType==='touch') return; clearTimeout(timer); timer=setTimeout(()=>{ if(!side.contains(document.activeElement)||!document.activeElement.matches(':focus-visible')) open(false); },260); });
  side.addEventListener('focusin',e=>{ if(e.target.matches(':focus-visible')) open(true); });
  side.addEventListener('focusout',e=>{ if(!side.contains(e.relatedTarget)&&!side.matches(':hover')) open(false); });
  let kind=''; btn.addEventListener('pointerdown',e=>{ kind=e.pointerType; });
  btn.addEventListener('click',()=>{ if(keep) pin(false); else if(kind==='mouse') pin(true); else open(!isOpen()); kind=''; });
  document.addEventListener('pointerdown',e=>{ if(isOpen()&&!side.contains(e.target)&&!btn.contains(e.target)) open(false); },true);
  page.addEventListener('scroll',()=>{
    const y=page.scrollTop, d=y-last; if(Date.now()<quiet){ last=y; return; }
    if(y<12) bars(true); else if(d<-6) bars(true); else if(d>6&&y>90&&page.scrollHeight-page.clientHeight-y>150) bars(false); if(Math.abs(d)>6) last=y;
  },{passive:true});
  [top,low].forEach(x=>x.addEventListener('focusin',()=>bars(true)));
  body.classList.toggle('nav-auto',!keep);
  return { words, open, close:()=>open(false), bars, strip:()=>innerWidth>860&&!keep&&!isOpen() };
})();
// The rows and categories of the menu are in menu.js.
let current='home';
function buildNav(){
  Menu.build();
  const item=(key,ico,cls)=>{
    const b=document.createElement('button'), on=current===key; b.type='button'; b.className=cls+(on?' active':''); if(on) b.setAttribute('aria-current','page');
    b.innerHTML=`<span class="ni-ico">${ico}</span><span>${t(key)}</span>`;
    b.onclick=()=>{ if(key==='sim') SimView.leave(); if(key==='play')Play.leave(); if(key==='academy') Academy.at('home'); go(key); }; return b;
  };
  // phones: the five places people go most, always under the thumb; everything else is in the full menu
  AutoMenu.words();
  const tabs=document.getElementById('tabs'); if(!tabs) return; tabs.innerHTML='';
  [['home','🏠'],['academy','🚙'],['practice','🎯'],['exam','📝']].forEach(([key,ico])=>{ const b=item(key,ico,'tab'); if(key==='academy') b.lastChild.textContent=loc({rw:'Gutwara',en:'Drive',fr:'Conduire'}); if(key==='exam') b.lastChild.textContent=loc({rw:'Ikizamini',en:'Exam',fr:'Examen'}); tabs.appendChild(b); });
  const more=document.createElement('button'); more.type='button'; more.id='tabMore'; more.className='tab'+(tabs.querySelector('.active')?'':' active'); more.setAttribute('aria-expanded','false');
  more.innerHTML=`<span class="ni-ico">☰</span><span>${loc({rw:'Ibindi',en:'More',fr:'Plus'})}</span>`; more.onclick=()=>openMenu(!document.body.classList.contains('amg-nav-open')); tabs.appendChild(more);
}
function openMenu(on){
  document.body.classList.toggle('amg-nav-open',on);
  const m=document.getElementById('tabMore'); if(m) m.setAttribute('aria-expanded',on);
  const first=on&&Menu.first(); if(first) first.focus();
}
function go(key){
  // Strict exam: block navigating away while an exam is in progress - warn, save, end instead.
  if(EX && !EX.done && key!=='exam'){ confirmLeaveExam(); return; }
  if(key!=='legal') LEG=null;
  document.body.classList.remove('rd-full'); if(DG&&DG.m) DG.m.stop(); if(key!=='diagrams'&&key!=='legal') DG=null; if(window.SimView) SimView.leave(key); if(window.Play) Play.leave(key); if(window.Academy) Academy.leave(key);
  openMenu(false); AutoMenu.close(); AutoMenu.bars(true); current=key; buildNav(); document.getElementById('topTitle').textContent=t(key);
  VoiceView.leave();   // nothing of the last page goes on speaking
  if(window.People) People.opened(key);
  VIEWS[key] ? VIEWS[key]() : VIEWS.home(); nameFields(view()); pinEyes(view()); Menu.mark();
  document.getElementById('view').scrollTop=0;
}
const view=()=>document.getElementById('view');
// Ties the text above each field to the field, so screen readers say its name.
function nameFields(root){ root.querySelectorAll('.field').forEach(f=>{ const l=f.querySelector('label'), i=f.querySelector('input,select,textarea'); if(l&&i&&!l.contains(i)) i.setAttribute('aria-label',l.textContent); }); }
function updateCandidateChip(){
  const chip=document.getElementById('candidateChip');
  if(!S.name){ chip.innerHTML=''; return; }
  const badge = S.school.logo
    ? `<img src="${esc(S.school.logo)}" alt="" style="height:22px;max-width:60px;object-fit:contain;vertical-align:middle;margin-right:4px"/>`
    : '🏫 ';
  chip.innerHTML = `${S.school.name?`<span>${badge}${esc(S.school.name)}</span> · `:''}<span class="dot"></span>${esc(S.name)}${isOwner()?` <span style="background:var(--gold);color:#3a2a00;font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;margin-left:6px">${t('owner_badge')}</span>`:''}
    <button class="btn sm ghost" id="chipLogout" style="margin-left:10px">${t('logout')} →</button>`;
  document.getElementById('chipLogout').onclick=logout;
}

// ---------- helpers ----------
function el(html){ const d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstElementChild; }
function toast(msg){ const el=document.getElementById('toast'); el.textContent=msg; el.className='toast show'+(/^✓/.test(msg)?' is-ok':/^[⚠❌]/.test(msg)?' is-bad':''); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('show'),Math.min(7000,(/^[⚠❌]/.test(msg)?3500:1700)+msg.length*30)); }
// A friendly page for "nothing here yet": picture, title, one line, one button.
function emptyState(o){ return `<div class="es${o.photo?' has-photo':''}">${o.photo?`<div class="es-pic">${photo(o.photo)}</div>`:`<span class="es-ico">${o.ic}</span>`}<div class="es-t"><h2>${o.h}</h2>${o.p?`<p>${o.p}</p>`:''}${o.extra||''}${o.btn||''}</div></div>`; }
// Everything that is read aloud goes through voice.js, in the language of the app. role 'lesson': longer reading.
function speak(text,role){ if(text) VoiceView.read(text,role); }
function speakBtn(text,role,cls){ return `<button type="button" class="btn sm ghost ${cls||''}" aria-label="${t('listen')}" ${act('speak',text,role||'')}>🔊</button>`; }
// Audio-first Listen mode (#5): read the stem, then each option prefixed by its letter.
function speakQuestion(q,opts){
  speak(questionText(q,opts));
}
function questionText(q,opts){ return [loc(q.stem),...opts.map((o,i)=>{ const label=(o.image?'':(o[S.lang]||o.rw||'')).trim(); return label&&String.fromCharCode(65+i)+', '+label; })].filter(Boolean).join('\n'); }
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function correctOpt(q){ return q.options.find(o=>o.correct); }

// sign resolver for option text (mirrors Android SignBank.signForOptionText):
// only when the WHOLE option is a bare sign code (e.g. "Icyapa B5", "C.13a", "A22").
const CODE_ALIASES = { 'A.22':'A.22e' };
function byCode(code){ return DB.signs.find(s=>s.code===code) || null; }
function signForText(txt){
  if(!txt) return null;
  const cleaned = txt.trim().replace(/icyapa/ig,'').trim().replace(/\)+$/,'').trim();
  const m = cleaned.match(/^([A-Fa-f])\.?\s?(\d{1,2})([A-Za-z]?)$/);
  if(!m) return null;
  const code = `${m[1].toUpperCase()}.${m[2]}${(m[3]||'').toLowerCase()}`;
  return byCode(code) || (CODE_ALIASES[code] ? byCode(CODE_ALIASES[code]) : null);
}
function signImg(s,cls){
  if(!s) return '';
  return `<img alt="${esc(s.code)}" class="${cls||''}" src="assets/signs/images/${s.assetId}.png"/>`;
}
function signBig(s,px){
  return `<img alt="${esc(s.code)}" src="assets/signs/images/${s.assetId}.png" style="width:${px}px;height:${px}px;object-fit:contain;background:#fff;border-radius:14px;padding:10px"/>`;
}
// Downscale an uploaded image (data URL) to fit maxPx, keeping it small in the store.
function downscaleImage(dataUrl, maxPx){
  return new Promise(res=>{
    const img=new Image();
    img.onload=()=>{
      let {width:w,height:h}=img;
      if(w>maxPx||h>maxPx){ const s=maxPx/Math.max(w,h); w=Math.round(w*s); h=Math.round(h*s); }
      const c=document.createElement('canvas'); c.width=w; c.height=h;
      c.getContext('2d').drawImage(img,0,0,w,h);
      res(c.toDataURL('image/png'));
    };
    img.onerror=()=>res(dataUrl);
    img.src=dataUrl;
  });
}
// Resolve an image asset id to its file path. PDF-bank images live in /qimg, signs in /signs/images.
function assetUrl(a){
  if(!a) return '';
  if(/^PDF[QO]_/.test(a)) return `assets/qimg/${a}.png`;
  return `assets/signs/images/${a}.png`;
}
// A question can carry a picture in its stem (a sign, or a PDF-bank stem image).
function questionMedia(q){
  const a = q && q.media && q.media.assetId;
  if(!a) return '';
  const s = DB.signs.find(x=>x.assetId===a);
  const inner = s ? signBig(s,160)
    : `<img alt="${loc({rw:'Ishusho y\'ikibazo',en:'Picture for the question',fr:'Image de la question'})}" src="${assetUrl(a)}" style="max-width:280px;max-height:200px;object-fit:contain;background:#fff;border-radius:14px;padding:10px"/>`;
  return `<div style="text-align:center;margin:2px 0 18px">${inner}</div>`;
}

// ---------- Modal ----------
function modal(html){
  const r=document.getElementById('modalRoot');
  r.innerHTML=`<div class="modal"><button class="close">✕</button>${html}</div>`;
  r.classList.add('open');
  r.querySelector('.close').onclick=closeModal; r.querySelector('.close').setAttribute('aria-label',loc({rw:'Funga',en:'Close',fr:'Fermer'})); nameFields(r); pinEyes(r);
  r.onclick=e=>{ if(e.target===r) closeModal(); };
}
let ASK=null;
function closeAsk(v){ const b=document.getElementById('askBox'); if(b) b.remove(); if(ASK){ const f=ASK; ASK=null; f(!!v); } }
function ask(msg){
  closeAsk(false);
  return new Promise(res=>{ ASK=res;
    const b=document.createElement('div'); b.id='askBox'; b.className='modal-root open'; b.style.zIndex=300;
    b.innerHTML=`<div class="modal" role="alertdialog" aria-modal="true" aria-describedby="askMsg"><p id="askMsg" style="line-height:1.6;font-weight:600">${esc(msg)}</p>
      <div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn ghost" id="askNo">${loc({rw:'Oya',en:'No',fr:'Non'})}</button><button class="btn" id="askYes">${loc({rw:'Yego',en:'Yes',fr:'Oui'})}</button></div></div>`;
    document.body.appendChild(b);
    document.getElementById('askNo').onclick=()=>closeAsk(false); document.getElementById('askYes').onclick=()=>closeAsk(true);
    document.getElementById('askYes').focus();
  });
}
function closeModal(){ const r=document.getElementById('modalRoot'); if(r.classList.contains('open')) Voice.stop(); document.getElementById('modalRoot').classList.remove('open'); }

// ---------- Screens before the app: photo and brand on one side, one short form on the other ----------
let GATE=null;      // draws the current screen again, for a change of language
function photo(name){ return `<picture><source media="(min-width:861px)" srcset="assets/photos/${name}-1280.webp"/><img src="assets/photos/${name}-720.webp" alt="" decoding="async"/></picture>`; }
// o.kind: welcome | form | intro. o.again: the function that draws this screen. o.stage: a picture that takes the place of the headline.
function gate(html,o){
  o=o||{}; let g=document.getElementById('gate');
  if(!g){
    g=document.createElement('div'); g.id='gate'; g.setAttribute('role','dialog'); g.setAttribute('aria-modal','true'); g.setAttribute('aria-label',"Amategeko y'Umuhanda");
    g.innerHTML=`<div class="g-hero"><div class="g-pic"></div><div class="g-over"><div class="gate-brand"></div><div class="g-stage"></div></div></div>
      <div class="g-panel"><div class="gate-lang" id="gateLang" role="group" aria-label="Ururimi / Language / Langue"></div><div class="gate-card"></div></div>`;
    g.addEventListener('input',e=>{ e.target.removeAttribute('aria-invalid'); g.querySelectorAll('.err').forEach(x=>{ x.style.display='none'; x.textContent=''; }); });
    g.addEventListener('keydown',e=>{ if(e.key!=='Enter'||e.target.tagName!=='INPUT') return; const b=g.querySelector('[data-main]'); if(b){ e.preventDefault(); b.click(); } });
    document.body.appendChild(g); const app=document.getElementById('app'); if(app) app.inert=true;
  }
  GATE=o.again||null;
  g.className='g-'+(o.kind||'form')+(g.classList.contains('no-photo')?' no-photo':'');
  const pic=o.photo||'nyungwe', gp=g.querySelector('.g-pic');
  if(gp.dataset.n!==pic){ gp.dataset.n=pic; g.classList.remove('no-photo'); gp.innerHTML=photo(pic); gp.querySelector('img').addEventListener('error',()=>g.classList.add('no-photo')); }   // the drawn road behind it shows instead
  const own=S.school&&S.school.logo;
  g.querySelector('.gate-brand').innerHTML=`<div class="brand-badge brand-logo${own?' own':''}"><img src="${own?esc(S.school.logo):'assets/icons/app-192.png'}" alt=""/></div><div><b>Amategeko y'Umuhanda</b>${S.school&&S.school.name&&S.school.name!=="Amategeko y'Umuhanda"?`<span>${esc(S.school.name)}</span>`:''}</div>`;
  g.querySelector('.g-stage').innerHTML=o.stage||`<p class="g-head">${loc({rw:"Menya amategeko y'umuhanda. Twara ufite icyizere.",en:'Learn the rules. Drive with confidence.',fr:'Apprenez les règles. Conduisez avec confiance.'})}</p><p class="g-sub">${loc({rw:"Uruhushya rwo gutwara kuri buri Munyarwanda, binyuze mu bumenyi n'umutekano wo mu muhanda byo ku rwego rwo hejuru.",en:'Driving Licences for Every Rwandan, Through the Highest Standards of Knowledge and Road Safety.',fr:'Le permis de conduire pour chaque Rwandais, par le plus haut niveau de connaissances et de sécurité routière.'})}</p>`;
  const card=g.querySelector('.gate-card'); card.innerHTML=html;
  const gl=document.getElementById('gateLang'); gl.innerHTML='';
  [['rw','Kinyarwanda'],['en','English'],['fr','Français']].forEach(([l,name])=>{ const b=document.createElement('button'); b.type='button'; b.className='lang-btn'+(S.lang===l?' active':''); b.lang=l; b.textContent=name; b.setAttribute('aria-pressed',S.lang===l); b.onclick=()=>gateLang(l); gl.appendChild(b); });
  nameFields(card); pinEyes(card); g.scrollTop=0;
  const h=card.querySelector('h1'); if(h){ h.tabIndex=-1; h.focus({preventScroll:true}); }
  return g;
}
// Changing the language redraws the same screen and puts back everything already typed.
function gateLang(l){
  const keep=[...document.querySelectorAll('#gate input')].filter(i=>i.id&&!i.readOnly).map(i=>[i.id,i.value]);
  S.lang=l; persist(); (GATE||authGate)();
  keep.forEach(([id,v])=>{ const i=document.getElementById(id); if(i) i.value=v; });
  const b=document.querySelector('#gateLang .active'); if(b) b.focus({preventScroll:true});
}
function hideGate(){ const g=document.getElementById('gate'); if(g) g.remove(); GATE=null; const app=document.getElementById('app'); if(app) app.inert=false; }
function gateErr(id,msg,field){
  const e=document.getElementById(id); if(e){ e.setAttribute('role','alert'); e.classList.remove('is-wait'); e.textContent=msg; e.style.display=msg?'block':'none'; }
  const i=field&&document.getElementById(field); if(i){ i.setAttribute('aria-invalid','true'); i.setAttribute('aria-describedby',id); i.focus(); }
}
function gateWait(id,msg){ gateErr(id,msg); const e=document.getElementById(id); if(e){ e.classList.add('is-wait'); slowWait(e); } }
// The free server sleeps when nobody uses it. After a few seconds the message says what the wait is, if it is still the same wait.
function slowWait(e){ const was=e.textContent; setTimeout(()=>{ if(was&&e.isConnected&&e.textContent===was) e.textContent=loc({rw:'Turacyagerageza kugera kuri seriveri. Bishobora gufata umunota. Ntufunge iyi paji.',en:'Still reaching the server. It can take a minute. Keep this page open.',fr:'Connexion au serveur en cours. Cela peut prendre une minute. Gardez cette page ouverte.'}); },4000); }
// The main button of a screen: Enter presses it, and a second press while it works does nothing.
function gateGo(id,fn){
  const b=document.getElementById(id); b.dataset.main='1';
  b.onclick=async()=>{ if(b.getAttribute('aria-busy')) return; b.setAttribute('aria-busy','true'); try{ await fn(); } finally{ b.removeAttribute('aria-busy'); } };
}
// A show/hide button on every PIN box. PINs are hidden again each time a screen is drawn.
function pinEyes(root){
  root.querySelectorAll('input[type=password]').forEach(i=>{ if(i.closest('.pin-box')) return;
    const w=document.createElement('span'), b=document.createElement('button'); w.className='pin-box'; i.replaceWith(w); w.append(i,b); b.type='button'; b.className='pin-eye';
    const set=on=>{ i.type=on?'text':'password'; b.textContent=on?'🙈':'👁'; b.setAttribute('aria-pressed',on); b.setAttribute('aria-label',loc({rw:'Erekana PIN',en:'Show PIN',fr:'Afficher le PIN'})); };
    set(false); b.onclick=()=>{ set(i.type==='password'); i.focus(); };
  });
}
function gateTop(back,title,lead){ return `${back?`<button class="g-back" id="${back}">← ${t('back')}</button>`:''}<h1>${title}</h1>${lead?`<p class="g-lead">${lead}</p>`:''}`; }
const pinField=(id,label,help)=>`<div class="field"><label for="${id}">${label}</label><input id="${id}" class="pin-in" type="password" inputmode="numeric" maxlength="8"${help?` aria-describedby="${id}H"`:''}/>${help?`<small id="${id}H">${help}</small>`:''}</div>`;
const pinRule=()=>loc({rw:'Imibare 4 kugeza ku 8. Yibike ahantu hizewe.',en:'4 to 8 digits. Keep it somewhere safe.',fr:'4 à 8 chiffres. Gardez-le en lieu sûr.'});

function schoolSetup(){
  gate(`<h1>${t('school_setup')}</h1>
    <p class="g-lead">${loc({rw:"Uzuza amakuru y'ishuri rimwe mbere yo guha abanyeshuri iyi mudasobwa.",en:"Set up the school once before candidates use this computer.",fr:"Configurez l'école une fois avant que les candidats utilisent cet ordinateur."})}</p>
    <div class="field"><label>${t('school_name')}</label><input id="scName" value="${esc(S.school.name||'')}"/></div>
    <div class="field"><label>${t('location')}</label><input id="scLoc" value="${esc(S.school.location||'')}"/></div>
    <div class="field"><label>${t('contact')}</label><input id="scContact" value="${esc(S.school.contact||'')}"/></div>
    <div style="border-top:1px solid var(--border);margin:14px 0;padding-top:12px">
      <div style="font-weight:800;margin-bottom:8px">👤 ${t('owner_account')}</div>
      <p class="muted" style="font-size:13px;margin-bottom:10px">${t('owner_intro')}</p>
      <div class="field"><label>${t('owner_name')}</label><input id="scOwner" placeholder="${t('owner_name')}"/></div>
      ${pinField('scPin',t('owner_pin'),pinRule())}${pinField('scPin2',t('confirm_pin'))}
    </div>
    <div class="err" id="scErr"></div>
    <button class="btn wide" id="scSave">${t('save_continue')} →</button>
    ${window.Cloud?Cloud.gateLink():''}`,{again:schoolSetup});
  if(window.Cloud) Cloud.bindGateLink();
  gateGo('scSave',async()=>{
    const name=document.getElementById('scName').value.trim();
    if(!name) return gateErr('scErr', t('school_name'),'scName');
    const pin=document.getElementById('scPin').value, pin2=document.getElementById('scPin2').value;
    if(!validPin(pin)) return gateErr('scErr', t('invalid_pin'),'scPin');
    if(pin!==pin2) return gateErr('scErr', t('pin_mismatch'),'scPin2');
    S.school={ name, location:document.getElementById('scLoc').value.trim(), contact:document.getElementById('scContact').value.trim(), logo:S.school.logo||null, stamp:S.school.stamp||null };
    await ownerCreate(document.getElementById('scOwner').value, pin);
    await persist(); authGate();
  });
}

function loginScreen(){
  const cands=S.accounts; if(!cands.length) return welcomeScreen();
  gate(`${gateTop('',loc({rw:'Ongera wisange',en:'Welcome back',fr:'Bon retour'}),t('choose_candidate'))}
    <div class="cand-list">${cands.map(a=>`<button class="cand-btn" data-p="${esc(a.phone)}"><span class="av" aria-hidden="true">${esc(initials(a.name))}</span><span class="who"><b>${esc(a.name)}</b><small>${esc(a.phone)}</small></span><span class="go" aria-hidden="true">→</span></button>`).join('')}</div>
    <button class="btn ghost wide" id="toRegister">＋ ${t('create_account')}</button>
    ${window.Cloud?Cloud.gateLink():''}
    ${canTeach()?`<button class="g-link" id="toOwner">🏫 ${t('owner_login')}</button>`:''}`,{again:loginScreen});
  document.querySelectorAll('.cand-btn').forEach(b=>b.onclick=()=>pinPrompt(b.dataset.p));
  document.getElementById('toRegister').onclick=registerScreen;
  const ow=document.getElementById('toOwner'); if(ow) ow.onclick=ownerLogin;
  if(window.Cloud) Cloud.bindGateLink();
}
function initials(n){ const w=String(n||'').trim().split(/\s+/); return /^\d/.test(w[0]||'')?'#':((w[0]||'?')[0]+(w.length>1?w[w.length-1][0]:'')).toUpperCase(); }
// On the public website a teacher account can only be set up where a school code has unlocked the full version.
function canTeach(){ return !!S.owner || !window.api.canSetupOwner || window.api.canSetupOwner(); }
function ownerLogin(){
  if(!canTeach()) return loginScreen();
  if(!S.owner) return ownerSetup();   // legacy install without an owner yet
  gate(`${gateTop('owBack',t('owner_login'),esc(S.owner.name)+' · '+esc(S.school.name))}
    ${pinField('owPin',t('pin'))}
    <div class="err" id="owErr"></div>
    <button class="btn sign wide" id="owGo">${t('login')}</button>`,{again:ownerLogin});
  gateGo('owGo',async()=>{ const pin=document.getElementById('owPin').value; const bad=await guardedPin(OWNER_KEY,()=>ownerAuth(pin)); if(bad) return gateErr('owErr',bad,'owPin'); S.role='owner'; S.currentPhone=null; enterApp(); });
  document.getElementById('owBack').onclick=loginScreen;
  document.getElementById('owPin').focus();
}
function ownerSetup(){
  gate(`${gateTop('owsBack',t('owner_account'),t('owner_intro'))}
    <div class="field"><label for="owName">${t('owner_name')}</label><input id="owName"/></div>
    ${pinField('owP1',t('owner_pin'),pinRule())}${pinField('owP2',t('confirm_pin'))}
    <div class="err" id="owsErr"></div>
    <button class="btn sign wide" id="owsGo">${t('save')}</button>`,{again:ownerSetup});
  gateGo('owsGo',async()=>{
    const p1=document.getElementById('owP1').value, p2=document.getElementById('owP2').value;
    if(!validPin(p1)) return gateErr('owsErr', t('invalid_pin'),'owP1');
    if(p1!==p2) return gateErr('owsErr', t('pin_mismatch'),'owP2');
    await ownerCreate(document.getElementById('owName').value, p1);
    S.role='owner'; S.currentPhone=null; enterApp();
  });
  document.getElementById('owsBack').onclick=loginScreen;
}
// Backups hold no PINs, so an account that came from one gets a new PIN the first time it is opened here.
function newPinScreen(phone){
  const a=accGet(phone);
  gate(`${gateTop('npBack',t('new_pin'),`${esc(a.name)} · ${esc(a.phone)}<br>${loc({rw:'Iyi konti yavuye muri backup. Shyiraho PIN nshya.',en:'This account came from a backup. Set a new PIN for it.',fr:'Ce compte vient d\'une sauvegarde. Définissez un nouveau PIN.'})}`)}
    ${pinField('npPin',t('pin'),pinRule())}${pinField('npPin2',t('confirm_pin'))}
    <div class="err" id="npErr"></div>
    <button class="btn sign wide" id="npGo">${t('save')}</button>`,{again:()=>newPinScreen(phone)});
  document.getElementById('npBack').onclick=loginScreen;
  gateGo('npGo',async()=>{
    const p1=document.getElementById('npPin').value;
    if(!validPin(p1)) return gateErr('npErr',t('invalid_pin'),'npPin');
    if(p1!==document.getElementById('npPin2').value) return gateErr('npErr',t('pin_mismatch'),'npPin2');
    await setPin(a,p1); S.currentPhone=phone; await persist(); enterApp();
  });
}
function pinPrompt(phone){
  const a=accGet(phone); if(!a) return loginScreen();
  if(a.needsPin||!a.pinHash) return newPinScreen(phone);
  gate(`${gateTop('pinBack',t('enter_pin'))}
    <div class="g-who"><span class="av" aria-hidden="true">${esc(initials(a.name))}</span><span class="who"><b>${esc(a.name)}</b><small>${esc(a.phone)}</small></span></div>
    ${pinField('pinIn',t('pin'))}
    <div class="err" id="pinErr"></div>
    <button class="btn sign wide" id="pinGo">${t('login')}</button>
    <button class="g-link" id="pinHelp">${loc({rw:'Wibagiwe PIN?',en:'Forgot your PIN?',fr:'PIN oublié ?'})}</button>`,{again:()=>pinPrompt(phone)});
  gateGo('pinGo',async()=>{
    const pin=document.getElementById('pinIn').value;
    const bad=await guardedPin(phone,()=>accAuth(phone,pin));
    if(bad) return gateErr('pinErr',bad,'pinIn');
    S.currentPhone=phone; await persist(); enterApp();
  });
  document.getElementById('pinBack').onclick=loginScreen;
  document.getElementById('pinHelp').onclick=()=>pinHelp(()=>pinPrompt(phone));
  document.getElementById('pinIn').focus();
}
// Only what the system can really do: nobody can read a PIN; for an online account EduSmart Consult can give a temporary one after calling the registered number.
function pinHelp(back){
  gate(`${gateTop('phBack',loc({rw:'Wibagiwe PIN?',en:'Forgot your PIN?',fr:'PIN oublié ?'}))}
    <ol class="g-steps">
      <li><b>${loc({rw:'Banza ugerageze PIN zose ukunda gukoresha',en:'Try the PINs you usually use',fr:'Essayez vos PIN habituels'})}</b><span>${loc({rw:'Umaze kwibeshya inshuro 5, utegereza gato mbere yo kongera kugerageza.',en:'After 5 wrong tries you wait a little before trying again.',fr:"Après 5 erreurs, il faut patienter un peu avant de réessayer."})}</span></li>
      ${window.Cloud?`<li><b>${loc({rw:'Ufite konti kuri interineti?',en:'Do you have an online account?',fr:'Vous avez un compte en ligne ?'})}</b><span>${loc({rw:"Injira ukoresheje PIN yayo. Ni yo iki gikoresho gihita gikoresha.",en:'Sign in with its PIN. This device then uses that PIN too.',fr:"Connectez-vous avec son PIN. Cet appareil l'utilisera aussi."})}</span><button class="btn ghost sm" id="toCloud">☁ ${loc({rw:'Injira kuri interineti',en:'Sign in online',fr:'Se connecter en ligne'})}</button></li>`:''}
      <li><b>${loc({rw:'Wibagiwe PIN ya konti yo kuri interineti?',en:'Forgot the PIN of your online account?',fr:'PIN du compte en ligne oublié ?'})}</b><span>${loc({rw:"Vugisha EduSmart Consult: +250 786 880 880. Tuguhamagara kuri nimero wiyandikishijeho, tukaguha PIN y'agateganyo, ugahita uhitamo iyawe. Ntuzigere utubwira PIN yawe.",en:'Contact EduSmart Consult: +250 786 880 880. We call you on your registered number and give you a temporary PIN, and you choose your own at once. Never tell us your PIN.',fr:"Contactez EduSmart Consult : +250 786 880 880. Nous vous appelons à votre numéro enregistré et vous donnons un PIN temporaire, puis vous choisissez le vôtre. Ne nous dites jamais votre PIN."})}</span></li>
      <li><b>${loc({rw:'Nta na kimwe gikunze?',en:'Neither works?',fr:'Rien ne fonctionne ?'})}</b><span>${loc({rw:"PIN ya konti iri kuri iki gikoresho gusa ntishobora guhindurwa. Fungura konti nshya ukoresheje indi nimero; iyi igumana ibyayo.",en:'The PIN of an account that is only on this device cannot be reset. Create a new account with another number; this one keeps its data.',fr:"Le PIN d'un compte présent seulement sur cet appareil ne peut pas être réinitialisé. Créez un compte avec un autre numéro ; celui-ci garde ses données."})}</span><button class="btn ghost sm" id="phNew">＋ ${t('create_account')}</button></li>
    </ol>`,{again:()=>pinHelp(back)});
  document.getElementById('phBack').onclick=back; document.getElementById('phNew').onclick=registerScreen;
  if(window.Cloud) Cloud.bindGateLink();
}
// A new account is made online, step by step (people.js); without internet it is made on this device, as before.
function registerScreen(){ if(window.People&&People.can()) return People.register(); localRegister(); }
function localRegister(){
  gate(`${gateTop('rgBack',t('create_account'),loc({rw:'Konti ibikwa kuri iki gikoresho kugira ngo umenye aho ugeze.',en:'Your account is kept on this device so you can follow your progress.',fr:'Votre compte est gardé sur cet appareil pour suivre vos progrès.'}))}
    <div class="field"><label for="rgName">${t('name')}</label><input id="rgName" autocomplete="name"/></div>
    <div class="field"><label for="rgPhone">${t('phone10')}</label><input id="rgPhone" inputmode="numeric" maxlength="10" placeholder="07XXXXXXXX"/></div>
    ${pinField('rgPin',t('pin'),pinRule())}${pinField('rgPin2',t('confirm_pin'))}
    <div class="err" id="rgErr"></div>
    <button class="btn sign wide" id="rgGo">${t('register')}</button>
    <p class="g-alt">${loc({rw:'Usanzwe ufite konti?',en:'Already have an account?',fr:'Vous avez déjà un compte ?'})} <button class="g-link" id="rgIn">${t('login')}</button></p>`,{again:localRegister});
  gateGo('rgGo',async()=>{
    const name=document.getElementById('rgName').value.trim();
    const phone=document.getElementById('rgPhone').value.trim();
    const pin=document.getElementById('rgPin').value, pin2=document.getElementById('rgPin2').value;
    if(!validPhone(phone)) return gateErr('rgErr', t('invalid_phone'),'rgPhone');
    if(accGet(phone)) return gateErr('rgErr', t('phone_exists'),'rgPhone');
    if(!validPin(pin)) return gateErr('rgErr', t('invalid_pin'),'rgPin');
    if(pin!==pin2) return gateErr('rgErr', t('pin_mismatch'),'rgPin2');
    await accRegister(phone,name,pin);
    S.currentPhone=phone; await persist(); enterApp();
  });
  document.getElementById('rgBack').onclick=loginScreen;
  document.getElementById('rgIn').onclick=()=>S.accounts.length||!window.Cloud?loginScreen():Cloud.signInGate();
}

/* =========================================================
   VIEWS
   ========================================================= */
const VIEWS = {};

// ---- HOME ----
function ring(pct,cls){ return `<div class="ring ${cls||''}" style="--p:${pct}" role="img" aria-label="${pct}%"><span>${pct}<small>%</small></span></div>`; }
// The one thing worth doing now: repair mistakes, then review what is due, then new questions.
function nextStep(){
  const n=m=>practicePool(m,'').length, bad=n('mistakes'), due=n('due'), fresh=n('new'), seen=Object.values(S.qstats).some(x=>x.seen>0);
  if(!seen) return {m:'all',ic:'🎯',h:{rw:'Tangira umwitozo wa mbere',en:'Start your first session',fr:'Commencez votre première séance'},d:{rw:'Ibibazo 10, nta gihe ntarengwa.',en:'10 questions, with no time limit.',fr:'10 questions, sans limite de temps.'},len:10};
  if(bad) return {m:'mistakes',ic:'↻',h:{rw:'Kosora aho wibeshye',en:'Fix your mistakes',fr:'Corrigez vos erreurs'},d:{rw:`Ibibazo wibeshyeho: ${bad}`,en:`Questions to redo: ${bad}`,fr:`Questions à refaire : ${bad}`}};
  if(due) return {m:'due',ic:'📅',h:{rw:'Subiramo ibyo wize',en:'Review what you learned',fr:'Révisez vos acquis'},d:{rw:`Ibibazo byo gusubiramo uyu munsi: ${due}`,en:`Due for review today: ${due}`,fr:`À revoir aujourd'hui : ${due}`}};
  if(fresh) return {m:'new',ic:'🎯',h:{rw:"Komeza n'ibibazo bishya",en:'Continue with new questions',fr:'Continuez avec de nouvelles questions'},d:{rw:`Ibibazo utarabona: ${fresh}`,en:`Not seen yet: ${fresh}`,fr:`Pas encore vues : ${fresh}`}};
  return {m:'all',ic:'🎯',h:{rw:'Komeza imyitozo',en:'Keep practising',fr:'Continuez à vous entraîner'},d:{rw:'Ibibazo byose wabibonye.',en:'You have seen every question.',fr:'Vous avez vu toutes les questions.'}};
}
ACTIONS.nextStep=function(m,len){ PRACTICE.mode=m; PRACTICE.cat=''; if(len) PRACTICE.len=len; go('practice'); };
VIEWS.home = function(){
  const rd=Engine.readiness(DB.questions,S.qstats,S.history), ready=rd.pct, nx=nextStep();
  const groups=[
    ['g_learn',[
      ['lessons','📚',{rw:"Iga, hanyuma wisuzumishe",en:"Learn, then quiz yourself",fr:"Apprenez, puis testez-vous"}],
      ['sim','🛞',{rw:"Hitamo icyo ukora mu muhanda",en:"Decide what to do on the road",fr:"Décidez quoi faire sur la route"}],
      ['study','🔎',{rw:"Reba ibibazo n'ibisubizo byose",en:"Browse all questions & answers",fr:"Parcourir toutes les Q&R"}],
      ['flash','🃏',{rw:"Amakarita yo kwibuka ibyapa",en:"Sign memory flashcards",fr:"Cartes mémo pour les panneaux"}],
    ]],
    ['g_ref',[
      ['signs','🚸',{rw:"Menya ibyapa n'icyo bisobanura",en:"Learn the signs and what they mean",fr:"Apprenez les panneaux et leur sens"}],
      ['markings','🚦',{rw:"Imirongo yo mu muhanda, amatara, umupolisi",en:"Road markings, traffic lights, police",fr:"Marquages, feux, agent de police"}],
      ['diagrams','🛣',{rw:"Reba uko ibinyabiziga bigenda, intambwe ku yindi",en:'See how vehicles move, step by step',fr:'Voyez les véhicules bouger, étape par étape'}],
      ['practical','🚙',{rw:"Uko ikizamini gikorwa i Busanza",en:"How the road test works at Busanza",fr:"Le déroulement de l'examen à Busanza"}],
      ['legal','⚖️',{rw:"Soma amategeko nyayo (Igazeti ya Leta)",en:"Read the actual law (Official Gazette)",fr:"Lire la loi officielle"}],
      ['glossary','📖',{rw:"Ibisobanuro by'amagambo y'itegeko",en:"Definitions from the road code",fr:"Définitions du code de la route"}],
    ]],
    ['g_me',[
      ['progress','📈',{rw:"Ibyo wamenye n'ibyo ugomba kongera",en:"What you have mastered, and what to work on",fr:"Ce qui est acquis, ce qui reste à travailler"}],
      ['history','🕘',{rw:"Ibizamini wakoze n'uko wagiye witera imbere",en:"Past attempts and your trend",fr:"Vos tentatives et votre progression"}],
      ['revision','🖨',{rw:"Sohora impapuro zo kwiga (ibyapa, ibibazo)",en:"Print study sheets (signs, weak questions)",fr:"Imprimez des fiches (panneaux, questions)"}],
      ['cert','🏅',{rw:"Icyemezo cy'aho ugeze ku myitozo",en:"A certificate of your practice progress",fr:"Un certificat de votre progression"}],
    ]],
  ];
  view().innerHTML = `<div class="home">
    <header class="home-hi"><div><h1>${t('welcome')}${S.name?', '+esc(S.name):''}</h1><p class="muted">${t('tagline')}</p></div><button type="button" class="home-s" ${act('go','search')}><span>🔎</span> ${loc({rw:'Shakisha icyapa, itegeko, ijambo…',en:'Search signs, rules, words…',fr:'Chercher un panneau, une règle…'})}</button></header>
    ${assignmentBanner()}${window.People?People.home():''}
    <section class="now now-pic"><div class="now-bg" aria-hidden="true">${photo('nyungwe')}</div>
      <div class="now-main">
        <h2>${loc(nx.h)}</h2><p>${loc(nx.d)}</p>
        <div class="row"><button class="btn sign" ${act('nextStep',nx.m,nx.len||0)}>${nx.ic} ${t('start_practice')}</button>
          <button class="btn on-ink" ${act('go','exam')}>📝 ${t('start_exam')}</button></div>
      </div>
      <button type="button" class="now-ready" ${act('go','progress')}>${ring(ready)}<span><b>${t('readiness')}</b>
        <span>${loc({rw:`Ibibazo uzi neza: ${rd.known}/${rd.total}`,en:`Questions you know: ${rd.known} of ${rd.total}`,fr:`Questions acquises : ${rd.known} sur ${rd.total}`})}</span>
        <span>${loc({rw:`Ibizamini biheruka: ${rd.exams}/3`,en:`Recent exams counted: ${rd.exams} of 3`,fr:`Examens récents comptés : ${rd.exams} sur 3`})}</span></span></button>
    </section>
    ${driveHome()}
    ${Play.home()}
    ${window.People?People.nudge():''}
    ${Guide.plan({mistakes:'mistakes',due:'due',new:'new',all:'first'}[nx.m])}
    <div class="home-2"><div>${coachCard(ready)}${lawNotice()}</div>${signOfDayCard()}</div>
    ${groups.map(([g,items])=>`<h2 class="section-title">${t(g)}</h2>
    <div class="links">${items.map(([k,ic,ds])=>`<button type="button" class="link" ${act('go',k)}><span class="t-ico">${ic}</span><span class="link-t"><b>${t(k)}</b><span>${loc(ds)}</span></span></button>`).join('')}</div>`).join('')}</div>`; Play.live(view());
};

function avgAccuracy(){
  const vals=Object.values(S.qstats).filter(x=>x.seen>0);
  if(!vals.length) return 0;
  const tot=vals.reduce((a,x)=>a+x.correct,0), seen=vals.reduce((a,x)=>a+x.seen,0);
  return seen?tot/seen*100:0;
}

// Exam-date countdown + daily goal ring (#3). Owners don't sit the test, so it's candidates-only.
function coachCard(ready){
  if(isOwner()) return '';
  const days=daysUntilExam();
  const done=dailyCount(), goal=dailyGoal(), pct=Math.min(100,Math.round(done/Math.max(1,goal)*100));
  const goalMet=done>=goal;
  const countdown = days==null
    ? `<div style="flex:1"><div style="font-weight:800;font-size:16px">${loc({rw:'Ushyireho itariki y\'ikizamini',en:'Set your test date',fr:'Définir la date de l\'examen'})}</div>
         <div class="muted" style="font-size:13px">${loc({rw:'Turakwereka igihe gisigaye n\'uko witeguye.',en:'We\'ll show days left and how ready you are.',fr:'Nous afficherons le compte à rebours et votre préparation.'})}</div></div>
       <button class="btn accent sm" ${act('setTestDate')}>📅 ${loc({rw:'Shyiraho',en:'Set date',fr:'Définir'})}</button>`
    : `<div style="flex:1">
         <div style="font-weight:800;font-size:26px;color:${days<0?'var(--red)':'var(--blue-700)'}">${days>0?days:(days===0?'0':'')}<span style="font-size:14px;font-weight:700"> ${days<0?loc({rw:'itariki yashize',en:'test date passed',fr:'date passée'}):(days===1?loc({rw:'umunsi',en:'day left',fr:'jour'}):loc({rw:'iminsi',en:'days left',fr:'jours'}))}</span></div>
         <div class="muted" style="font-size:13px">${loc({rw:'Ikizamini',en:'Test',fr:'Examen'})}: ${new Date(sess().testDate).toLocaleDateString()} · ${ready}% ${loc({rw:'witeguye',en:'ready',fr:'prêt'})}
           <button class="btn ghost sm" style="margin-left:6px" ${act('setTestDate')}>✎</button></div></div>`;
  return `<div class="card" style="margin-top:12px">
    <div class="row" style="justify-content:space-between;align-items:center;gap:14px">${countdown}</div>
    <div style="margin-top:14px">
      <div class="row" style="justify-content:space-between;font-size:13px;margin-bottom:6px">
        <b>${goalMet?'✅ ':'🎯 '}${loc({rw:'Intego y\'uyu munsi',en:'Today\'s goal',fr:'Objectif du jour'})}</b>
        <span class="muted">${done}/${goal} ${t('questions')}</span></div>
      <div class="q-progress"><div style="width:${pct}%;background:${goalMet?'var(--green,#1B7A3D)':'var(--blue-600)'}"></div></div>
    </div></div>`;
}
window.setTestDate=function(){
  const cur=sess().testDate? new Date(sess().testDate).toISOString().slice(0,10) : '';
  modal(`<h2>📅 ${loc({rw:'Itariki y\'ikizamini',en:'Your test date',fr:'Date de l\'examen'})}</h2>
    <p class="muted" style="margin:8px 0">${loc({rw:'Hitamo itariki wateganyije gukorera ikizamini.',en:'Pick the day you plan to sit the test.',fr:'Choisissez le jour prévu de l\'examen.'})}</p>
    <input type="date" id="tdInput" value="${cur}" style="width:100%;padding:12px;font-size:16px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text)"/>
    <div class="field" style="margin-top:14px"><label>${loc({rw:'Intego ya buri munsi (ibibazo)',en:'Daily goal (questions)',fr:'Objectif quotidien (questions)'})}</label>
      <input type="number" id="tdGoal" min="5" max="200" value="${dailyGoal()}"/></div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      ${sess().testDate?`<button class="btn ghost" ${act('clearTestDate')} style="color:var(--red)">${loc({rw:'Siba',en:'Clear',fr:'Effacer'})}</button>`:''}
      <button class="btn accent" ${act('saveTestDate')}>✓ ${t('save')||loc({rw:'Bika',en:'Save',fr:'Enregistrer'})}</button></div>`);
};
window.saveTestDate=function(){
  const v=document.getElementById('tdInput').value;
  const g=parseInt(document.getElementById('tdGoal').value,10);
  const sp=sess();
  if(v){ const d=new Date(v+'T00:00:00'); sp.testDate=d.getTime(); }
  if(g>=5&&g<=200) sp.dailyGoal=g;
  saveProgress(); closeModal(); go('home');
};
window.clearTestDate=function(){ const sp=sess(); delete sp.testDate; saveProgress(); closeModal(); go('home'); };

// Sign of the day (#6): a 20-second daily recognition quiz, deterministic per date.
let SOD_STATE=null;
function seededShuffle(a,seed){ a=a.slice(); for(let i=a.length-1;i>0;i--){ seed=(seed*9301+49297)%233280; const j=Math.floor(seed/233280*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function signsForDaily(){ return DB.signs.filter(s=>loc(s.meaning)); }
function signOfDay(){ const pool=signsForDaily(); if(!pool.length) return null; const day=Math.floor(Date.now()/86400000); return pool[day%pool.length]; }
function signOfDayOptions(sign){ const day=Math.floor(Date.now()/86400000); const correct=loc(sign.meaning);
  const others=[...new Set(signsForDaily().filter(s=>s.code!==sign.code).map(s=>loc(s.meaning)).filter(m=>m&&m!==correct))];
  return seededShuffle([...seededShuffle(others,day).slice(0,3), correct], day+7);
}
function signOfDayCard(){
  if(isOwner()) return '';
  const sign=signOfDay(); if(!sign) return '';
  const key='sod-'+Math.floor(Date.now()/86400000);
  if(!SOD_STATE||SOD_STATE.key!==key) SOD_STATE={ key, pick:null, opts:signOfDayOptions(sign) };
  const correct=loc(sign.meaning), st=SOD_STATE;
  return `<div class="card" style="margin-top:12px">
    <b>🚸 ${loc({rw:'Icyapa cy\'uyu munsi',en:'Sign of the day',fr:'Panneau du jour'})}</b>
    <div class="row" style="gap:14px;align-items:center;margin-top:12px">
      ${signBig(sign,72)}
      <div style="flex:1;font-weight:600">${loc({rw:'Iki cyapa gisobanura iki?',en:'What does this sign mean?',fr:'Que signifie ce panneau ?'})}</div></div>
    <div style="margin-top:10px">${st.opts.map((o,i)=>{
      let cls=''; if(st.pick!=null){ if(o===correct) cls=' correct'; else if(o===st.pick) cls=' wrong'; }
      return `<div class="opt${cls}" ${st.pick==null?`${actBox('answerSOD',i)}`:'style="pointer-events:none"'}>
        <div class="k">${String.fromCharCode(65+i)}</div><div>${o}</div></div>`;}).join('')}</div>
    ${st.pick!=null?`<div class="explain" style="margin-top:8px"><b>${st.pick===correct?'✅ '+loc({rw:'Ni byo! Wamenye iki cyapa.',en:'Correct! You know this one.',fr:'Correct !'}):'❌ '+loc({rw:'Reba igisubizo nyacyo hepfo (kigaragara icyatsi).',en:'Not quite — the right answer is highlighted.',fr:'Pas tout à fait — voir la bonne réponse.'})}</b>
      <button class="btn sm ghost" style="margin-left:8px" ${act('go','signs')}>${loc({rw:'Menya byinshi',en:'Learn more',fr:'En savoir plus'})} →</button></div>`:''}
  </div>`;
}
window.answerSOD=function(i){ if(!SOD_STATE||SOD_STATE.pick!=null) return; SOD_STATE.pick=SOD_STATE.opts[i]; bumpDaily(); saveProgress(); go('home'); };

// Driving on the home page: the streets of Kigali, large, and the examination ground beside them.
ACTIONS.drivePage=function(at){ Academy.at(at); go('academy'); };
function driveHome(){
  const c=(at,img,h,d)=>`<button type="button" class="ac-kgl" ${act('drivePage',at)}><img alt="" src="assets/${img}"/><span><b>${loc(h)}</b><small>${loc(d)}</small></span></button>`;
  return `<section class="home-drive"><div class="pl-top"><h2 class="section-title">${loc({rw:'Gutwara',en:'Driving',fr:'Conduite'})}</h2><button type="button" class="btn sm ghost" ${act('drivePage','home')}>${loc({rw:'Reba byose',en:'See all',fr:'Tout voir'})} →</button></div>
    <div class="home-drive-g">${c('world','world/kigali-road.webp',{rw:'Tembera muri Kigali',en:'Drive in Kigali',fr:'Conduire dans Kigali'},{rw:'Gendera mu mihanda iteye nk’iyo ku ikarita nyayo.',en:'Streets laid out from the real map.',fr:'Des rues tracées d’après la vraie carte.'})}${c('busanza','play/academy.webp',{rw:'Ikizamini cya Busanza',en:'Busanza examination',fr:'Examen de Busanza'},{rw:'Itoze mu kibuga, ijwi rikuyobora.',en:'Practise on the ground, led by a voice.',fr:'Entraînez-vous sur la piste, guidé par une voix.'})}</div></section>`;
}
// The way into the driving academy from the page of the examination booklet.
function driveCard(){ return `<button type="button" class="link drive-card" ${act('go','academy')}><span class="t-ico">🚙</span><span class="link-t"><b>${loc({rw:'Fata isitiyari: itoze ikizamini cy’i Busanza',en:'Take the wheel: practise the Busanza examination',fr:'Prenez le volant : l’examen de Busanza'})}</b><span>${loc({rw:'Imodoka ya manuweri, iya otomatike na moto. Ni wowe utwara, ijwi rikuyobora.',en:'Manual, automatic and motorcycle. You drive, and a voice guides you.',fr:'Manuelle, automatique et moto. Vous conduisez, une voix vous guide.'})}</span></span></button>`; }
// Teacher assignment banner (#8): a candidate sees the topics their instructor asked them to drill.
function assignmentBanner(){
  if(isOwner()) return '';
  const a=sess().assignment, cats=(a&&a.cats)||[], ids=(a&&a.sims)||[];
  if(!cats.length&&!ids.length) return '';
  if(ids.length&&!SimView.data()) SimView.load(()=>{ const b=document.getElementById('asgBox'); if(b) b.outerHTML=assignmentBanner(); });
  if(ids.some(x=>/^_d_/.test(x))&&!Academy.ready()) Academy.load(()=>{ const b=document.getElementById('asgBox'); if(b) b.outerHTML=assignmentBanner(); });
  const name=id=>Play.title(id)||Academy.title(id)||SimView.title(id), sims=ids.filter(name), left=sims.filter(id=>!simDone(sess(),a,id)).length;
  return `<section class="card asg" id="asgBox"><h2>👩‍🏫 ${loc({rw:'Umwarimu yaguhaye umwitozo',en:'Your instructor set you a drill',fr:'Votre enseignant vous a assigné un exercice'})}</h2>
    ${a.note?`<p>“${esc(a.note)}”</p>`:''}
    ${cats.length?`<div class="asg-r"><span><b>${cats.map(c=>catLabel(c)).join(', ')}</b><small>${t('questions')}</small></span><button class="btn accent sm" ${act('drillWeak',cats)}>▶ ${loc({rw:'Tangira',en:'Start',fr:'Commencer'})}</button></div>`:''}
    ${sims.map(id=>{ const ok=simDone(sess(),a,id); return `<div class="asg-r${ok?' is-ok':''}"><span><b>${ok?'✓ ':''}${loc(name(id))}</b><small>${Play.title(id)?t('play'):Academy.title(id)?t('academy'):loc({rw:'Umwitozo wo mu muhanda',en:'Simulation',fr:'Simulation'})}${ok?' · '+loc({rw:'warawukoze',en:'done',fr:'terminé'}):''}</small></span><button class="btn ${ok?'ghost':'accent'} sm" ${Play.title(id)?act('play','intro',id.slice(3)):Academy.title(id)?act('academy','given',id):act('sim','open',id,'guided')}>${ok?'↻ '+loc({rw:'Ongera',en:'Again',fr:'Refaire'}):'▶ '+loc({rw:'Tangira',en:'Start',fr:'Commencer'})}</button></div>`; }).join('')}
    ${sims.length&&!left?`<p class="muted">${loc({rw:'Ibikorwa wahawe byose warabirangije.',en:'You have finished everything you were given.',fr:'Vous avez terminé tout ce qui était demandé.'})}</p>`:''}</section>`;
}
// Done means: the whole scenario was finished after the teacher gave it.
function simDone(p,a,id){ const r=(p.sims||{})[id]; return !!r&&(r.t||0)>(a.date||0); }

// ---- PRACTICE: short sessions, weakest questions first ----
let KEEP_PR=false;   // coming back from a diagram or the law continues the same session
let PR=null, PENDING_DRILL=null, PENDING_TOPIC=null;
const PRACTICE={mode:'all',len:20,cat:''};
const MODES={
  all:{rw:'Byose',en:'All',fr:'Toutes'}, new:{rw:'Bishya',en:'New',fr:'Nouvelles'}, due:{rw:'Gusubiramo',en:'To review',fr:'À revoir'},
  mistakes:{rw:'Nibeshyeho',en:'My mistakes',fr:'Mes erreurs'}, marks:{rw:'Nabitse',en:'Saved',fr:'Enregistrées'},
};
function marksOf(){ return sess().marks||{}; }
function isMarked(id){ return marksOf()[id]>0; }
function toggleMark(id){ const sp=sess(); sp.marks=sp.marks||{}; sp.marks[id]=isMarked(id)?-Date.now():Date.now(); saveProgress(); return isMarked(id); }
function inCat(cat){ return DB.questions.filter(q=>!cat||q.category===cat); }
function practicePool(mode,cat){ return Engine.pick(mode,inCat(cat),S.qstats,marksOf(),Date.now()); }
VIEWS.practice = function(){
  const cats = Object.keys(CAT_LABELS).filter(c=>DB.questions.some(q=>q.category===c));
  if(PENDING_TOPIC){ PRACTICE.cat=PENDING_TOPIC; PRACTICE.mode='all'; PENDING_TOPIC=null; }
  const listenLabel=()=>`${S.listenMode?'🔊':'🔇'} ${loc({rw:'Kumva',en:'Listen',fr:'Écoute'})}`;
  view().innerHTML = `<div class="split pr">
    ${S.lang!=='rw'&&t('trans_review')?`<div class="card note-card">ℹ️ ${t('trans_review')}</div>`:''}
    <aside class="side pr-side"><div class="chips" id="prModes" role="group" aria-label="${loc({rw:'Ibyo kwitoza',en:'What to practise',fr:'Quoi réviser'})}"></div>
    <div class="pr-pick">
      <label>${loc({rw:'Isomo',en:'Topic',fr:'Thème'})}
        <select id="prCat"><option value="">${t('all')}</option>${cats.map(c=>`<option value="${c}" ${PRACTICE.cat===c?'selected':''}>${catLabel(c)}</option>`).join('')}</select></label>
      <label>${loc({rw:'Umubare w\'ibibazo',en:'Questions',fr:'Questions'})}
        <select id="prLen">${[10,20,40,0].map(n=>`<option value="${n}" ${PRACTICE.len===n?'selected':''}>${n||t('all')}</option>`).join('')}</select></label>
      <button type="button" class="btn ${S.listenMode?'':'ghost'}" id="prListen" aria-pressed="${!!S.listenMode}" title="${loc({rw:'Ikibazo n\'ibisubizo bisomwa mu majwi',en:'Questions and answers are read aloud',fr:'Questions et réponses lues à voix haute'})}">${listenLabel()}</button>
    </div><div class="pr-extra">${ring(Engine.readiness(DB.questions,S.qstats,S.history).pct)}<span><b>${t('readiness')}</b><button type="button" class="g-link" ${act('go','progress')}>${loc({rw:'Reba aho ugeze',en:'See your progress',fr:'Voir vos progrès'})}</button></span></div></aside>
    <div id="prArea"></div></div>`;
  document.getElementById('prListen').onclick=e=>{ S.listenMode=!S.listenMode; persist();
    const b=e.currentTarget; b.className='btn '+(S.listenMode?'':'ghost'); b.setAttribute('aria-pressed',S.listenMode); b.innerHTML=listenLabel();
    if(S.listenMode){ if(PR&&PR.queue[PR.i]) speakQuestion(PR.queue[PR.i], PR._opts||Engine.orderOptions(PR.queue[PR.i])); }
    else Voice.stop(); };
  document.getElementById('prCat').onchange=e=>{ PRACTICE.cat=e.target.value; startPractice(); };
  document.getElementById('prLen').onchange=e=>{ PRACTICE.len=+e.target.value; startPractice(); };
  if(KEEP_PR&&PR){ KEEP_PR=false; drawModes(); renderPractice(); } else startPractice();
};
function drawModes(){
  const box=document.getElementById('prModes'); if(!box) return;
  box.innerHTML=Object.keys(MODES).map(m=>`<button type="button" class="chip ${!PR.drill&&PRACTICE.mode===m?'active':''}" aria-pressed="${!PR.drill&&PRACTICE.mode===m}" ${act('practiceMode',m)}>${loc(MODES[m])} <span class="chip-n">${practicePool(m,PRACTICE.cat).length}</span></button>`).join('');
}
ACTIONS.practiceMode=function(m){ PRACTICE.mode=m; startPractice(); };
// From the exam result or a teacher assignment: practise only the weak categories.
window.drillWeak=function(cats){ PENDING_DRILL=(cats||[]).slice(); go('practice'); };
function startPractice(){
  const drill=PENDING_DRILL; PENDING_DRILL=null;
  let queue;
  if(drill){ const set=new Set(drill); const pool=DB.questions.filter(q=>set.has(q.category)); queue=Engine.pick('focus',pool,S.qstats,{},Date.now()).slice(0,20); if(!queue.length) queue=Engine.pick('all',pool,S.qstats,{},Date.now()).slice(0,20); }
  else { queue=practicePool(PRACTICE.mode,PRACTICE.cat); if(PRACTICE.len) queue=queue.slice(0,PRACTICE.len); }
  PR={ queue, i:0, done:{}, drill };
  drawModes(); renderPractice();
}
ACTIONS.againPractice=function(){ startPractice(); };
ACTIONS.redoWrong=function(){ const wrong=PR.queue.filter(q=>PR.done[q.id]&&!PR.done[q.id].ok); PR={queue:shuffle(wrong),i:0,done:{},drill:null}; drawModes(); renderPractice(); };
function emptyPractice(){
  const m={ mistakes:{rw:'Nta kosa risigaye hano. Komereza aho!',en:'No mistakes left here. Well done!',fr:'Aucune erreur restante ici. Bravo !'},
    marks:{rw:'Kanda ☆ ku kibazo kugira ngo ukibike hano.',en:'Tap ☆ on a question to save it here.',fr:'Touchez ☆ sur une question pour l\'enregistrer ici.'},
    due:{rw:'Nta kibazo cyo gusubiramo uyu munsi.',en:'Nothing to review today.',fr:'Rien à revoir aujourd\'hui.'},
    new:{rw:'Ibibazo byose wabibonye.',en:'You have seen every question here.',fr:'Vous avez vu toutes les questions.'}}[PRACTICE.mode]||{rw:'Nta bibazo.',en:'No questions.',fr:'Aucune question.'};
  return `<div class="empty">${loc(m)}</div>`;
}
// After a practice session: activities on the topic that went least well.
function practicePlays(){
  const n={}; PR.queue.forEach(q=>{ const d=PR.done[q.id]; n[q.category]=(n[q.category]||0)+(d&&d.ok===false?10:1); });
  const c=Object.keys(n).sort((a,b)=>n[b]-n[a]).find(x=>Play.topic(x)); return c?`<h2 class="section-title">${loc({rw:'Bikore mu mukino',en:'Now do it in an activity',fr:'Passez à la pratique'})}: ${catLabel(c)}</h2><div class="links">${Play.topic(c)}</div>`:'';
}
function practiceSummary(){
  const all=Object.values(PR.done), ok=all.filter(x=>x.ok).length, wrong=all.length-ok;
  document.getElementById('prArea').innerHTML=`<div class="card done-card" id="prSummary">
    ${ring(all.length?Math.round(ok/all.length*100):0,'big')}<h2>${loc({rw:'Umwitozo urangiye',en:'Session finished',fr:'Séance terminée'})}</h2>
    <p class="done-n">${ok} / ${all.length} ${t('correct').toLowerCase()}</p>
    <div class="row" style="justify-content:center;margin-top:16px">
      ${wrong?`<button class="btn" ${act('redoWrong')}>↻ ${loc({rw:'Subiramo ibyo wibeshyeho',en:'Redo the ones I missed',fr:'Refaire mes erreurs'})} (${wrong})</button>`:''}
      <button class="btn ${wrong?'ghost':''}" ${act('againPractice')}>${loc({rw:'Undi mwitozo',en:'New session',fr:'Nouvelle séance'})}</button>
      <button class="btn ghost" ${act('go','exam')}>📝 ${t('start_exam')}</button></div></div>${practicePlays()}`;
  drawModes(); document.getElementById('view').scrollTop=0;
}
function markBtn(id){ const on=isMarked(id); return `<button type="button" class="btn sm ghost" id="prMark" aria-pressed="${on}" aria-label="${loc({rw:'Bika iki kibazo',en:'Save this question',fr:'Enregistrer cette question'})}">${on?'★':'☆'}</button>`; }
function renderPractice(){
  if(!PR.queue.length){ document.getElementById('prArea').innerHTML=emptyPractice(); return; }
  if(PR.i>=PR.queue.length) return practiceSummary();
  const q=PR.queue[PR.i], was=PR.done[q.id];
  const opts=was?was.opts:Engine.orderOptions(q); PR._opts=opts;
  PR.why=PR.why||{}; if(PR.why[q.id]===undefined) PR.why[q.id]=Guide.reason(q);
  document.getElementById('prArea').innerHTML = `
    ${PR.drill?`<div class="card" style="margin-bottom:10px;border-left:4px solid var(--blue-600)"><b>🎯 ${loc({rw:'Umwitozo w\'aho udahagaze neza',en:'Weak-topics drill',fr:'Exercice ciblé'})}</b> <span class="muted">· ${PR.drill.map(c=>catLabel(c)).join(', ')}</span></div>`:''}
    <article class="q-card">
      <div class="q-meta"><span>${t('question')} ${PR.i+1} ${t('of')} ${PR.queue.length}<span class="q-cat"> · ${catLabel(q.category)}</span>${PR.why[q.id]?`<span class="q-why">${PR.why[q.id]}</span>`:''}</span>
        <span class="q-tools">${markBtn(q.id)}<button type="button" class="btn sm ghost" id="prSpeak" aria-label="${t('listen')}">🔊</button>
        <button type="button" class="btn sm ghost" id="prReport" title="${t('report_q')}" aria-label="${t('report_q')}">⚠</button></span></div>
      <div class="q-progress"><div style="width:${PR.i/PR.queue.length*100}%"></div></div>
      <div class="q-stem" id="qStem">${loc(q.stem)}</div>
      ${heldNote(q)}
      ${questionMedia(q)}
      <div id="prOpts" role="group" aria-labelledby="qStem">${opts.map((o,i)=>optRow(o,i,q)).join('')}</div>
      <div id="prExplain" aria-live="polite"></div>
      <div class="q-actions">
        <button class="btn ghost" id="prPrev" ${PR.i?'':'disabled'}>← ${t('back')}</button>
        <button class="btn" id="prNext" disabled>${PR.i===PR.queue.length-1?t('finish'):t('next')} →</button>
      </div>
    </article>`;
  if(!(was||S.listenMode)) Voice.stop();
  document.getElementById('prSpeak').onclick=()=>speakQuestion(q,opts);
  document.getElementById('prReport').onclick=()=>reportQuestion(q);
  document.getElementById('prMark').onclick=e=>{ const on=toggleMark(q.id), b=e.currentTarget; b.textContent=on?'★':'☆'; b.setAttribute('aria-pressed',on); drawModes(); };
  document.getElementById('prPrev').onclick=()=>{ if(PR.i>0){ PR.i--; renderPractice(); } };
  document.getElementById('prNext').onclick=()=>{ PR.i++; renderPractice(); };
  document.querySelectorAll('#prOpts .opt').forEach(row=>row.onclick=()=>answerPractice(row,q));
  if(was) showAnswer(q,was.pick); else if(S.listenMode) speakQuestion(q,opts);   // audio-first: auto-read each new question
}
function heldNote(q){ return q.review&&q.review.status==='hold'?`<div class="card note-card">⚠ ${loc({rw:'Iki kibazo kirimo gusuzumwa. Ntigikoreshwa mu kizamini.',en:'This question is being checked. It is not used in exams.',fr:'Cette question est en cours de vérification. Elle n\'est pas utilisée aux examens.'})}</div>`:''; }
// The article of the decree that the answer comes from, quoted in the Kinyarwanda original whatever the app language is.
function refHtml(q){
  const r=q.ref; if(!r) return '';
  return `<div class="law-ref"><div class="law-ref-h">⚖️ ${loc({rw:`Ingingo ya ${r.article} y'Iteka rya Perezida n° 85/01 (2002)`,en:`Article ${r.article}, Presidential Decree 85/01 (2002), original Kinyarwanda`,fr:`Article ${r.article}, arrêté présidentiel 85/01 (2002), original en kinyarwanda`})}</div>
    <blockquote lang="rw">${esc(r.quote)}</blockquote>
    <button type="button" class="btn sm ghost" ${act('openLaw',r.doc,r.page)}>${loc({rw:'Soma mu itegeko',en:'Read in the document',fr:'Lire dans le document'})} (${t('page').toLowerCase()} ${r.page})</button></div>`;
}
// The same article, folded: for lists with many questions.
function lawFold(q){ const law=refHtml(q); return law?`<details class="law-fold"><summary>${loc({rw:'Reba ingingo y\'itegeko',en:'See the article',fr:'Voir l\'article'})}</summary>${law}</details>`:''; }
function optRow(o,i,q){
  return optBtn(o,i,`data-correct="${!!o.correct}"`,'');
}
function optBtn(o,i,attrs,cls){
  const letter=String.fromCharCode(65+i);
  // Picture-option question: the option IS an image (PDFO_*).
  if(o.image) return `<button type="button" class="opt${cls}" data-oid="${o.id}" ${attrs}><span class="k">${letter}</span><img class="opt-sign" src="${assetUrl(o.image)}" alt="${loc({rw:'Ishusho',en:'Picture',fr:'Image'})} ${letter}"/></button>`;
  const s=signForText(o[S.lang]||o.rw), label=(o[S.lang]||o.rw||'').trim();
  return `<button type="button" class="opt${cls}" data-oid="${o.id}" ${attrs}><span class="k">${letter}</span>${s?signImg(s,'opt-sign'):''}<span>${label}${s?` <span class="muted">(${s.code})</span>`:''}</span></button>`;
}
function answerPractice(row,q){
  if(PR.done[q.id]) return;
  const ok=row.dataset.correct==='true';
  PR.done[q.id]={pick:row.dataset.oid,ok,opts:PR._opts};
  recordAnswer(q.id, ok); showAnswer(q,row.dataset.oid);
}
function showAnswer(q,pick){
  let ok=false;
  document.querySelectorAll('#prOpts .opt').forEach(r=>{
    const right=r.dataset.correct==='true', mine=r.dataset.oid===pick;
    if(right) r.classList.add('correct'); else if(mine) r.classList.add('wrong');
    if(right&&mine) ok=true;
    r.setAttribute('aria-disabled','true'); r.style.cursor='default';
  });
  const exp=loc(q.explanation);
  document.getElementById('prExplain').innerHTML =
    `<div class="explain ${ok?'is-ok':'is-bad'}"><b>${ok?'✅ '+t('correct'):'❌ '+t('wrong')}.</b> ${exp||''}
     ${exp?`<button class="btn sm ghost" style="margin-left:8px" aria-label="${t('listen')}" ${act('speak',exp)}>🔊</button>`:''}${refHtml(q)}${Guide.why(q,pick)}${diagramBtn(q)}</div>`;
  document.getElementById('prNext').disabled=false;
  document.getElementById('prExplain').scrollIntoView({block:'nearest'});
}
function recordAnswer(id, ok, quiet){
  S.qstats[id]=Engine.record(S.qstats[id], ok, S.dev, Date.now()); bumpDaily(); if(!quiet) saveProgress();
}

// ---- MOCK EXAM ----
let EX=null, TIMER=null;
function stopTimer(){ if(TIMER){ clearInterval(TIMER); TIMER=null; } }
// The exam is saved after every answer. After a refresh or a closed tab it continues with its original end time.
function keepExam(){ const k=sessionKey(); if(!k) return; if(EX&&!EX.done) S.exams[k]=Engine.packExam(EX); else delete S.exams[k]; persist(); }
function resumeExam(){
  const k=sessionKey(), saved=S.exams[k]; EX=null;
  if(!saved) return false;
  const ex=Engine.reviveExam(saved, DB.questions);
  if(!ex){ delete S.exams[k]; persist(); toast(loc({rw:'Ikizamini cyari cyaratangiye ntigishobora gukomeza.',en:'The exam in progress could not be continued.',fr:'L\'examen en cours n\'a pas pu reprendre.'})); return false; }
  EX=ex; current='exam'; buildNav(); document.getElementById('topTitle').textContent=t('exam');
  if(ex.endAt<=Date.now()){ submitExam(); return true; }
  document.getElementById('app').classList.add('exam-active');
  renderExam(); startTimer();
  toast(loc({rw:'Komeza ikizamini wari watangiye.',en:'Your exam continues where you left it.',fr:'Votre examen reprend où vous l\'aviez laissé.'}));
  return true;
}
VIEWS.exam = function(){
  if(EX && !EX.done){ renderExam(); return; }
  const rules=[
    {rw:'Ibibazo 20, buri kimwe gifite ibisubizo 4; hitamo kimwe gusa.',en:'20 questions, each with 4 options; choose one only.',fr:'20 questions, 4 options chacune ; choisissez-en une.'},
    {rw:'Ufite iminota 20. Isaha ntihagarara kugeza usoje cyangwa usohotse.',en:'You have 20 minutes. The clock does not stop until you finish or leave.',fr:'Vous avez 20 minutes. Le chrono ne s\'arrête pas.'},
    {rw:'Iyo igihe kirangiye, ikizamini kabikwa cyikora (auto-submit).',en:'When time runs out, the exam is submitted automatically.',fr:'À la fin du temps, l\'examen est soumis automatiquement.'},
    {rw:'Ushobora gusubira inyuma no gukomeza mu kizamini, ndetse ushyire akamenyetso ku kibazo.',en:'You can move back and forward within the exam, and flag a question.',fr:'Vous pouvez naviguer et marquer une question.'},
    {rw:'Utsinda ku manota 12/20. Nta gihombo ku gisubizo kitari cyo, ahubwo subiza byose.',en:'Pass mark is 12/20. No penalty for a wrong answer, so answer them all.',fr:'Seuil 12/20. Aucune pénalité, répondez à tout.'},
    {rw:'Ikizamini gifata ecran yose; ntushobora kujya ku bindi. Nusohoka, amanota abikwa maze kirangire.',en:'The exam takes the full screen; you cannot open other sections. If you leave, your marks are saved and the exam ends.',fr:'L\'examen occupe tout l\'écran ; le quitter enregistre vos points et met fin à l\'examen.'},
  ];
  const fact=(ic,n,l)=>`<div class="fact"><span class="t-ico">${ic}</span><b>${n}</b><span>${loc(l)}</span></div>`;
  view().innerHTML=`<div class="ex-start">
    <section class="now now-pic ex-hero"><div class="now-bg" aria-hidden="true">${photo('nyungwe')}</div><div class="now-main"><h1>${t('exam')}</h1>
      <p>${loc({rw:'Soma amabwiriza mbere yo gutangira',en:'Read the instructions before you start',fr:'Lisez les consignes avant de commencer'})}</p>
      <div class="facts">${fact('📝',20,{rw:'ibibazo',en:'questions',fr:'questions'})}${fact('⏱',20,{rw:'iminota',en:'minutes',fr:'minutes'})}${fact('🏅','12/20',{rw:'amanota atsinda',en:'to pass',fr:'pour réussir'})}</div>
      <button class="btn sign wide" id="exStart">▶ ${loc({rw:'Nditeguye, tangira',en:"I'm ready, start",fr:'Je suis prêt, commencer'})}</button></div></section>
    <ol class="card rules">${rules.map(r=>`<li>${loc(r)}</li>`).join('')}</ol>
    ${trendChart()}
  </div>`;
  document.getElementById('exStart').onclick=beginExam;
};
function beginExam(){
  EX=Engine.reviveExam(Engine.newExam(DB.questions, Date.now()), DB.questions);
  if(!EX) return;
  keepExam();
  document.getElementById('app').classList.add('exam-active');   // distraction-free full window
  window.api.setFullscreen && window.api.setFullscreen(true);
  renderExam(); startTimer();
}
function endExamMode(){
  document.getElementById('app').classList.remove('exam-active');
  window.api.setFullscreen && window.api.setFullscreen(false);
}
// Strict: leaving mid-exam warns (by name), then saves marks and ends.
async function confirmLeaveExam(){
  if(!EX||EX.done) return;
  if(await ask(loc({
    rw:`${S.name}, urashaka gusohoka mu kizamini? Amanota wabonye kugeza ubu azabikwa, ikizamini kirangire.`,
    en:`${S.name}, leave the exam now? Your current marks will be saved and the exam will end.`,
    fr:`${S.name}, quitter l'examen ? Vos points actuels seront enregistrés et l'examen sera terminé.`}))) submitExam();
}
async function confirmSubmit(){
  const blank=EX.qs.filter(it=>!it.pick).length;
  if(await ask(blank?loc({rw:`Hari ibibazo ${blank} utarasubiza. Soza ikizamini?`,en:`${blank} question${blank>1?'s are':' is'} not answered yet. Submit the exam?`,fr:`${blank} question(s) sans réponse. Terminer l'examen ?`})
    :loc({rw:'Soza ikizamini?',en:'Submit the exam?',fr:'Terminer l\'examen ?'}))) submitExam();
}
function startTimer(){
  stopTimer();
  const tick=()=>{
    if(!EX||EX.done){ stopTimer(); return; }
    const left=Math.max(0,EX.endAt-Date.now());
    const el=document.getElementById('exTimer');
    if(el){ const m=Math.floor(left/60000),s=Math.floor(left%60000/1000);
      el.textContent=`${m}:${String(s).padStart(2,'0')}`; el.classList.toggle('warn',left<120000); }
    if(!EX.warned5 && left<=5*60*1000){ EX.warned5=true; VoiceView.read(t('five_min'),'',true); toast('⏱ '+t('five_min')); }
    if(left<=0){ stopTimer(); submitExam(); }
  };
  TIMER=setInterval(tick,500); tick();
}
function renderExam(){
  if(!EX||EX.done) return;
  const last=EX.qs.length-1;
  const item=EX.qs[EX.i], q=item.q, moved=EX.shown!==EX.i; EX.shown=EX.i;
  view().innerHTML=`
    <div class="exam-bar">
      <div class="ex-who"><b>${t('exam')}</b> <span class="muted">${esc(S.name)}</span></div>
      <span class="ex-clock" title="${loc({rw:'Isaha ntihagarara',en:'The clock keeps running',fr:'Le chrono continue'})}">⏱ <span class="timer" id="exTimer" role="timer"></span></span>
      <button class="btn ghost sm" id="exLeave">${loc({rw:'Sohoka mu kizamini',en:'Leave exam',fr:"Quitter l'examen"})}</button>
      <div class="ex-steps" id="exSteps" aria-hidden="true">${EX.qs.map((it,i)=>`<i class="${stepClass(it,i)}"></i>`).join('')}</div>
    </div>
    <div class="ex-body"><article class="q-card">
    <div class="q-meta"><span>${t('question')} ${EX.i+1} ${t('of')} ${EX.qs.length}</span>
      <button class="btn ghost sm" id="exFlag" title="(F)" aria-pressed="${!!item.flag}">${item.flag?'🚩 '+t('flagged'):'⚐ '+t('flag')}</button></div>
    <div class="q-stem" id="qStem">${loc(q.stem)}</div>
    ${questionMedia(q)}
    <div id="exOpts" role="group" aria-labelledby="qStem">${item.opts.map((o,i)=>optBtn(o,i,`aria-pressed="${item.pick===o.id}"`,item.pick===o.id?' sel':'')).join('')}</div>
    <div class="q-actions">
      <button class="btn ghost" id="exPrev" aria-label="${t('back')}" ${EX.i===0?'disabled':''}>← <span class="wide-only">${t('back')}</span></button>
      <button class="btn ghost" id="exNav" aria-label="${loc({rw:'Ibibazo byose',en:'All questions',fr:'Toutes les questions'})}">▤ <span id="exCount">${EX.qs.filter(x=>x.pick).length}/${EX.qs.length}</span></button>
      ${EX.i<last?`<button class="btn" id="exNext">${t('next')} →</button>`:`<button class="btn" id="exSubmit">${t('finish')} ✓</button>`}
    </div></article>
    <aside class="card ex-side" aria-label="${loc({rw:'Ibibazo byose',en:'All questions',fr:'Toutes les questions'})}"><b>${loc({rw:'Ibibazo byose',en:'All questions',fr:'Toutes les questions'})}</b><div id="exGrid">${examGrid()}</div></aside></div>`;
  if(moved) view().scrollTop=0;   // every new question starts at its top
  document.querySelectorAll('#exOpts .opt').forEach(r=>r.onclick=()=>{
    if(EX.done) return;
    item.pick=r.dataset.oid; keepExam(); document.querySelectorAll('#exOpts .opt').forEach(x=>{ x.classList.toggle('sel',x===r); x.setAttribute('aria-pressed',x===r); });
    document.getElementById('exSteps').children[EX.i].className=stepClass(item,EX.i); document.getElementById('exGrid').innerHTML=examGrid();
    document.getElementById('exCount').textContent=`${EX.qs.filter(x=>x.pick).length}/${EX.qs.length}`;
  });
  const prev=document.getElementById('exPrev'); if(prev) prev.onclick=()=>{ EX.i--; keepExam(); renderExam(); };
  const nx=document.getElementById('exNext'); if(nx) nx.onclick=()=>{ EX.i++; keepExam(); renderExam(); };
  const sb=document.getElementById('exSubmit'); if(sb) sb.onclick=confirmSubmit;
  const el=document.getElementById('exTimer'); if(el){ const left=Math.max(0,EX.endAt-Date.now()); el.textContent=Math.floor(left/60000)+':'+String(Math.floor(left%60000/1000)).padStart(2,'0'); }
  document.getElementById('exFlag').onclick=()=>{ item.flag=!item.flag; keepExam(); renderExam(); };
  document.getElementById('exNav').onclick=examNavigator;
  document.getElementById('exLeave').onclick=confirmLeaveExam;
}
function stepClass(it,i){ return (it.flag?'flag':it.pick?'done':'')+(i===EX.i?' here':''); }
function examGrid(){
  const st=it=>it.flag?t('flagged'):it.pick?loc({rw:'cyasubijwe',en:'answered',fr:'répondu'}):loc({rw:'ntikirasubizwa',en:'not answered',fr:'sans réponse'});
  return `<div class="ex-grid">${EX.qs.map((it,i)=>`<button type="button" class="${stepClass(it,i)}" ${act('examGo',i)} aria-label="${t('question')} ${i+1}, ${st(it)}"${i===EX.i?' aria-current="true"':''}>${i+1}</button>`).join('')}</div>
    <div class="ex-key"><span><i class="done"></i>${loc({rw:'Cyasubijwe',en:'Answered',fr:'Répondu'})}</span><span><i></i>${loc({rw:'Ntikirasubizwa',en:'Not answered',fr:'Sans réponse'})}</span><span><i class="flag"></i>${t('flagged')}</span></div>`;
}
function examNavigator(){
  if(!EX||EX.done) return;
  modal(`<h2>${loc({rw:'Ibibazo byose',en:'All questions',fr:'Toutes les questions'})}</h2>${examGrid()}`);
}
ACTIONS.examGo=function(i){ closeModal(); if(!EX||EX.done) return; EX.i=i; keepExam(); renderExam(); };
ACTIONS.retryExam=function(){ EX=null; go('exam'); };
// Shared "where your marks went" breakdown (exam result + history detail). `cats` = {cat:{correct,total}}.
function catBreakdownHtml(cats, opts){
  opts=opts||{};
  const rows=Object.entries(cats||{}).map(([c,v])=>({c,correct:v.correct,total:v.total,lost:v.total-v.correct}))
    .sort((a,b)=> (b.lost/b.total)-(a.lost/a.total) || b.lost-a.lost);
  if(!rows.length) return '';
  const weakCats=rows.filter(r=>r.lost>0).map(r=>r.c);
  return `<b>📊 ${loc({rw:'Aho amanota yagiye',en:'Where your marks went',fr:'Répartition de vos points'})}</b>
    <div style="margin-top:12px">${rows.map(r=>{const g=Math.round(r.correct/r.total*100);const col=g>=60?'var(--green,#1B7A3D)':'var(--red)';
      return `<div style="margin-bottom:10px"><div class="row" style="justify-content:space-between;font-size:13px;margin-bottom:4px">
        <span>${chipIcon(r.c)}${catLabel(r.c)}</span><b style="color:${col}">${r.correct}/${r.total}</b></div>
        <div class="q-progress"><div style="width:${g}%;background:${col}"></div></div></div>`;}).join('')}</div>
    ${opts.drill&&weakCats.length?`<button class="btn accent wide" style="margin-top:8px" ${act('drillWeak',weakCats)}>🎯 ${loc({rw:'Witoze aho udahagaze neza',en:'Drill my weak topics',fr:'Réviser mes points faibles'})}</button>`:''}`;
}
function submitExam(){
  if(!EX||EX.done) return;                       // one exam is marked once
  stopTimer(); EX.done=true; endExamMode(); closeModal(); closeAsk();
  const r=Engine.scoreExam(EX), {score,total,pct,passed,cats,missed}=r;
  EX.qs.forEach(it=>recordAnswer(it.q.id, !missed.includes(it.q.id), true));
  S.history.unshift({date:Date.now(),score,total,pct,passed,cats,missed}); if(S.history.length>50) S.history.length=50;
  delete S.exams[sessionKey()]; saveProgress();
  const msg=passed?loc({rw:`Wakoze neza ${S.name}! Watsinze.`,en:`Well done ${S.name}! You passed.`,fr:`Bravo ${S.name} !`})
                  :loc({rw:`Komeza witoze ${S.name}, urabishoboye!`,en:`Keep practising ${S.name}, you can do it!`,fr:`Continuez ${S.name} !`});
  // Per-category breakdown, weakest first: where the marks were actually lost (#2).
  const breakdown=`<div class="card">${catBreakdownHtml(cats,{drill:true})}</div>`;
  view().innerHTML=`<div class="split result${missed.length?'':' one'}"><div class="rs-l"><section class="card result-hero ${passed?'is-pass':'is-fail'}">
      ${ring(pct,'big')}
      <div><span class="pill ${passed?'pass':'fail'}">${passed?'✓ '+t('passed'):t('failed')}</span>
      <h1>${score} / ${total}</h1><p>${esc(msg)}</p><p class="muted">${loc({rw:'Amanota atsinda ni 12/20.',en:'The pass mark is 12/20.',fr:'Le seuil de réussite est 12/20.'})}</p></div>
      <div class="row"><button class="btn${missed.length?' ghost':''}" ${act('retryExam')}>↻ ${t('retry')}</button>
      ${passed?`<button class="btn ghost" ${act('go','cert')}>🏅 ${t('get_cert')}</button>`:''}
      <button class="btn ghost" ${act('go','history')}>🕘 ${t('history')}</button></div>
    </section>${examNext(missed)}${breakdown}</div>${missedHtml(missed,Object.fromEntries(EX.qs.map(it=>[it.q.id,it.pick])))}</div>`;
  view().scrollTop=0;
}
// What to do after an exam: the missed questions again, then the lesson and one activity of the topic that cost the most marks.
function examNext(missed){
  if(!missed.length) return '';
  const n={}; missed.forEach(id=>{ const q=DB.questions.find(x=>x.id===id); if(q) n[q.category]=(n[q.category]||0)+1; });
  const top=Object.keys(n).sort((a,b)=>n[b]-n[a])[0], lesson=(DB.lessons||[]).some(l=>l.category===top);
  return `<section class="card rs-next"><h2>${loc({rw:'Icyo wakora ubu',en:'What to do now',fr:'Que faire maintenant'})}</h2>
    <button type="button" class="btn wide" ${act('redoMissed')}>↻ ${loc({rw:'Subiramo ibyo wibeshyeho',en:'Redo the ones I missed',fr:'Refaire mes erreurs'})} (${missed.length})</button>
    ${lesson||Play.topic(top,1)?`<p class="muted">${loc({rw:'Aho wabuze amanota menshi',en:'Where you lost the most marks',fr:'Là où vous avez perdu le plus de points'})}: <b>${catLabel(top)}</b></p>
    <div class="links">${lesson?`<button type="button" class="link" ${act('lessonOf',top)}><span class="t-ico">📚</span><span class="link-t"><b>${loc({rw:'Soma isomo',en:'Read the lesson',fr:'Lisez la leçon'})}</b></span></button>`:''}${Play.topic(top,1)}</div>`:''}</section>`;
}
ACTIONS.redoMissed=function(){ const ids=(S.history[0]||{}).missed||[]; PR={queue:ids.map(id=>DB.questions.find(q=>q.id===id)).filter(Boolean),i:0,done:{},drill:null}; KEEP_PR=true; go('practice'); };
// picks: what the learner chose, when it is still known
function missedHtml(ids,picks){
  const list=(ids||[]).map(id=>DB.questions.find(q=>q.id===id)).filter(Boolean); if(!list.length) return '';
  return `<div><div class="section-title">${loc({rw:'Ibibazo wibeshyeho',en:'Questions you missed',fr:'Vos erreurs'})} (${list.length})</div>${list.map(q=>{ const c=correctOpt(q), mine=picks&&(picks[q.id]?q.options.find(o=>o.id===picks[q.id]):{none:1});
    return `<div class="card" style="margin-bottom:12px"><div class="q-say"><div style="font-weight:700;line-height:1.45">${loc(q.stem)}</div>${speakBtn(loc(q.stem)+'\n'+loc({rw:'Igisubizo',en:'Answer',fr:'Réponse'})+': '+loc(c))}</div>${questionMedia(q)}
      ${mine?`<div class="wrong-ans">✗ ${mine.none?loc({rw:'Ntiwasubije',en:'Not answered',fr:'Sans réponse'}):mine.image?`<img src="${assetUrl(mine.image)}" alt="" style="height:60px"/>`:loc(mine)}</div>`:''}
      <div class="right-ans">✓ ${c.image?`<img src="${assetUrl(c.image)}" alt="" style="height:60px"/>`:loc(c)}</div>${lawFold(q)}${diagramBtn(q)}</div>`; }).join('')}</div>`;
}

// true when every word typed is somewhere in the texts given (strings, or {rw,en,fr})
function has(q,...xs){ const all=Engine.fold(xs.map(x=>typeof x==='string'?x:[x.rw,x.en,x.fr].join(' ')).join(' ')); return Engine.fold(q).split(' ').every(w=>all.includes(w)); }
// ---- SIGNS ----
let SIGN_FILTER={fam:'',q:''};
VIEWS.signs = function(){
  const fams=[...new Set(DB.signs.map(s=>s.family))];
  view().innerHTML=`
    <input class="search" id="sgSearch" placeholder="${t('search_sign')}" value="${esc(SIGN_FILTER.q)}"/>
    <div class="chips" id="sgChips">
      <div class="chip ${SIGN_FILTER.fam===''?'active':''}" data-f="">${t('all')}</div>
      ${fams.map(f=>`<div class="chip ${SIGN_FILTER.fam===f?'active':''}" data-f="${f}">${loc(DB.signs.find(s=>s.family===f).familyLabel)}</div>`).join('')}
    </div>
    <div class="grid signs-grid" id="sgGrid"></div>`;
  const draw=()=>{
    const list=DB.signs.filter(s=>(!SIGN_FILTER.fam||s.family===SIGN_FILTER.fam)&&
      (!SIGN_FILTER.q||has(SIGN_FILTER.q,s.code,s.code.replace('.',''),s.meaning)));
    document.getElementById('sgGrid').innerHTML=list.length?list.map(s=>`
      <div class="sign-card" ${actBox('signDetail',s.code)}>
        ${signImg(s)}<div class="sc-t"><div class="fam"><b class="code">${s.code}</b> · ${loc(s.familyLabel)}</div><p>${loc(s.meaning)||s.intlName||''}</p></div></div>`).join(''):`<div class="empty">-</div>`;
  };
  document.getElementById('sgSearch').oninput=e=>{ SIGN_FILTER.q=e.target.value; draw(); };
  view().querySelectorAll('#sgChips .chip').forEach(c=>c.onclick=()=>{ SIGN_FILTER.fam=c.dataset.f;
    view().querySelectorAll('#sgChips .chip').forEach(x=>x.classList.remove('active')); c.classList.add('active'); draw(); });
  draw();
};
// Signs that are easy to mix up: the same number with another letter first, then the neighbouring numbers of the same family.
function similarSigns(s){
  const part=c=>{ const m=/^([A-Z])\.(\d+)/.exec(c)||[]; return [m[1],+m[2]]; }, [l,n]=part(s.code);
  return DB.signs.filter(x=>x!==s&&x.family===s.family&&part(x.code)[0]===l).map(x=>[Math.abs(part(x.code)[1]-n),x]).filter(x=>x[0]<=1).sort((a,b)=>a[0]-b[0]).slice(0,3).map(x=>x[1]);
}
function questionsWithSign(s){ return DB.questions.filter(q=>(q.media&&q.media.assetId===s.assetId)||q.options.some(o=>o.image===s.assetId||signForText(o.rw)===s)); }
window.signDetail=function(code){
  const s=DB.signs.find(x=>x.code===code); if(!s) return;
  const like=similarSigns(s), qs=questionsWithSign(s).length, mean=x=>loc(x.meaning)||x.intlName||'';
  modal(`<div class="sg-d"><div class="sg-pic">${signBig(s,170)}</div>
    <h2>${s.code}</h2><div class="muted">${loc(s.familyLabel)}</div>
    <p class="sg-mean">${mean(s)}</p>
    <div class="row"><button class="btn ghost" ${act('speak',mean(s))}>🔊 ${t('listen')}</button>
      ${qs?`<button class="btn" ${act('signPractice',s.code)}>🎯 ${loc({rw:`Ibibazo bifite iki cyapa: ${qs}`,en:`Questions with this sign: ${qs}`,fr:`Questions avec ce panneau : ${qs}`})}</button>`:''}</div>
    ${like.length?`<h3>${loc({rw:'Gereranya n\'ibiri hafi yacyo',en:'Compare with its neighbours',fr:'Comparez avec les panneaux voisins'})}</h3>
      <div class="sg-like">${like.map(x=>`<button type="button" ${act('signDetail',x.code)}>${signImg(x)}<span><b>${x.code}</b>${mean(x)}</span></button>`).join('')}</div>`:''}
    <button type="button" class="btn sm ghost" ${act('report','sign',s.code)}>⚠ ${loc({rw:'Menyesha ikosa',en:'Report a mistake',fr:'Signaler une erreur'})}</button>
    <p class="muted sg-src">${s.source&&s.source.document?`${loc({rw:'Aho byavuye',en:'Source',fr:'Source'})}: ${s.source.document}`:''}</p></div>`);
};
ACTIONS.signPractice=function(code){ const s=byCode(code); closeModal(); PR={queue:questionsWithSign(s),i:0,done:{},drill:null}; KEEP_PR=true; go('practice'); };

// ---- MARKINGS ----
VIEWS.markings = function(){
  view().innerHTML=`<div class="chips" id="mkTabs">${MK_GROUPS.map((g,i)=>`<div class="chip ${i===0?'active':''}" data-k="${g}">${loc(MK_GROUP_LABEL[g])}</div>`).join('')}</div><div class="mk-grid" id="mkGrid"></div>`;
  const draw=(g)=>{ document.getElementById('mkGrid').innerHTML=MARKINGS.filter(m=>m.group===g).map(m=>`
    <button type="button" class="mk-card" ${act('speak',mkName(m)+'. '+mkMeaning(m))}>
      ${mkArt(m.kind)}
      <span class="mk-t"><span class="mk-v">🔊</span><b>${mkName(m)}</b><span>${mkMeaning(m)}</span>${mkSource(m.kind)}</span></button>`).join(''); };
  view().querySelectorAll('#mkTabs .chip').forEach(c=>c.onclick=()=>{ view().querySelectorAll('#mkTabs .chip').forEach(x=>x.classList.remove('active')); c.classList.add('active'); draw(c.dataset.k); });
  draw('imirongo');
};

// ---- MOVING DIAGRAMS: think first, then watch the rule step by step (drawings and rules: diagrams.js) ----
let DG=null;   // {sc, m, pick, from}
VIEWS.diagrams = function(){
  if(DG&&DG.sc){ drawDiagram(); return; }
  view().innerHTML=`<p class="muted" style="max-width:640px;margin:0 0 18px">${loc({rw:'Hitamo itegeko, usubize ikibazo, hanyuma urebe uko ibinyabiziga bigenda.',en:'Choose a rule, answer the question, then watch the vehicles move.',fr:'Choisissez une règle, répondez à la question, puis regardez les véhicules bouger.'})}</p>
    <div class="dg-list">${Diagrams.list.map(d=>`<button type="button" class="dg-item" ${act('openDiagram',d.id)}><span class="dg-thumb" data-dg="${d.id}"></span><b>${loc(d.title)}</b><span class="muted">${loc({rw:'Ingingo ya',en:'Article',fr:'Article'})} ${d.art}</span></button>`).join('')}</div>${moreLinks(['sim','markings','signs','practice'])}`;
  view().querySelectorAll('.dg-thumb').forEach(x=>Diagrams.mount(x,Diagrams.get(x.dataset.dg),()=>{}).go(1));
};
ACTIONS.openDiagram=function(id){ if(EX&&!EX.done) return; closeModal(); const from=current==='diagrams'?null:current; DG={sc:Diagrams.get(id),from,pick:null}; go('diagrams'); };
window.simOfficer=k=>COP_POSE[k]?COP_BACK+Officer.svg(COP_POSE[k],{inner:1}):'';
VIEWS.status=()=>Guide.status(); VIEWS.search=()=>Guide.search(); Object.assign(ACTIONS,Guide.actions);   // guide.js: plan, search, reports
VIEWS.play=()=>Play.show(); ACTIONS.play=(...a)=>{ Play.act(...a); Menu.mark(); };   // learning activities: play.js (screens) and plays.js (the activities)
VIEWS.account=()=>People.account(); VIEWS.school=()=>People.portal(); ACTIONS.people=(...a)=>People.act(...a);   // the platform: people.js
VIEWS.voice=()=>VoiceView.show();   // voices, samples and settings: voice.js and voice-view.js
VIEWS.controls=()=>ControlsView.show();   // wheels, controllers, keys: controls.js and controls-view.js
VIEWS.academy=()=>Academy.show(); ACTIONS.academy=(...a)=>{ Academy.act(...a); Menu.mark(); }; ACTIONS.police=(...a)=>EnforceView.act(...a);   // the practical driving academy: academy.js, vehicle.js, ground3d.js, examiner.js
VIEWS.sim=()=>SimView.show(); ACTIONS.sim=(...a)=>{ SimView.act(...a); Menu.mark(); };   // the road safety simulator: simview.js, sim.js and data/sims.json
ACTIONS.closeDiagram=function(){ const back=DG&&DG.from; DG=null; if(back==='practice'&&PR&&PR.queue.length){ KEEP_PR=true; } backTo(back||'diagrams'); };
// Back from a diagram or the law to the page it was opened from; a lesson opens again where it was left.
function backTo(k){ const n=LESSON_AT; go(k); if(k==='lessons'&&n!=null) openLesson(n); }
let LESSON_AT=null;
function drawDiagram(){
  const d=DG.sc, a=d.ask;
  view().innerHTML=`<div class="dg-view">
    <button class="btn ghost sm" ${act('closeDiagram')}>← ${t('back')}</button>
    <h1>${loc(d.title)}</h1>
    <div class="dg-cols"><div class="dg-stage"><div id="dgBox"></div>
      <div class="dg-bar"><button type="button" class="btn ghost" id="dgPrev" aria-label="${loc({rw:'Intambwe ibanza',en:'Previous step',fr:'Étape précédente'})}">←</button>
        <button type="button" class="btn" id="dgPlay"></button>
        <button type="button" class="btn ghost" id="dgNext" aria-label="${loc({rw:'Intambwe ikurikira',en:'Next step',fr:'Étape suivante'})}">→</button></div><p id="dgNow" aria-live="polite" hidden></p></div>
    <div class="dg-side"><section class="card" id="dgAsk"><b id="dgQ">${loc(a.q)}</b><div role="group" aria-labelledby="dgQ">${a.o.map((o,i)=>`<button type="button" class="opt" data-n="${i}"><span class="k">${i+1}</span><span>${loc(o)}</span></button>`).join('')}</div><div id="dgSay" aria-live="polite"></div></section>
      ${speakBtn(d.steps.map(loc).join('\n'),'lesson','dg-say')}<ol class="dg-steps" id="dgSteps">${d.steps.map((x,i)=>`<li data-s="${i+1}">${loc(x)}</li>`).join('')}</ol></div></div>
    <section class="card dg-law"><b>⚖️ ${loc({rw:`Ingingo ya ${d.art} y'Iteka rya Perezida n° 85/01 (2002)`,en:`Article ${d.art}, Presidential Decree 85/01 (2002), original Kinyarwanda`,fr:`Article ${d.art}, arrêté présidentiel 85/01 (2002), original en kinyarwanda`})}</b>
      <blockquote lang="rw">${esc(d.quote)}</blockquote>
      <p class="muted">${loc({rw:'Iki gishushanyo gikozwe mu magambo y\'iyi ngingo. Ntikirasuzumwa n\'umunyamategeko cyangwa umwarimu wabigenewe.',en:'This diagram was drawn from the words of this article. A lawyer or qualified instructor has not checked it yet.',fr:'Ce schéma suit le texte de cet article. Aucun juriste ou moniteur qualifié ne l\'a encore vérifié.'})}</p>
      <button type="button" class="btn sm ghost" ${act('openLaw',d.doc,d.page)}>${loc({rw:'Soma mu itegeko',en:'Read in the document',fr:'Lire dans le document'})} (${t('page').toLowerCase()} ${d.page})</button></section></div>`;
  const $=id=>document.getElementById(id), n=d.steps.length;
  const show=(s,playing)=>{ if(!$('dgPlay')) return;
    $('dgPlay').innerHTML=playing?`⏸ ${loc({rw:'Hagarika',en:'Pause',fr:'Pause'})}`:s>=n?`↻ ${loc({rw:'Ongera urebe',en:'Replay',fr:'Revoir'})}`:`▶ ${loc({rw:'Tangira',en:'Play',fr:'Lire'})}`;
    $('dgPrev').disabled=s<1; $('dgNext').disabled=s>=n;
    $('dgNow').hidden=!s; if(s&&$('dgNow').dataset.s!==String(s)){ $('dgNow').dataset.s=s; $('dgNow').textContent=`${s}/${n}. ${loc(d.steps[s-1])}`; }
    $('dgSteps').querySelectorAll('li').forEach(li=>{ const on=+li.dataset.s===s; li.classList.toggle('on',on); if(on) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current'); }); };
  const m=DG.m=Diagrams.mount($('dgBox'),d,show); show(0,false);
  $('dgPlay').onclick=()=>m.playing?m.pause():m.play(); $('dgPrev').onclick=()=>m.go(m.step-1); $('dgNext').onclick=()=>m.go(m.step+1);
  const answer=i=>{ DG.pick=i; view().querySelectorAll('#dgAsk .opt').forEach((b,j)=>{ b.disabled=true; if(j===a.a) b.classList.add('correct'); else if(j===i) b.classList.add('wrong'); });
    $('dgSay').innerHTML=`<div class="explain ${i===a.a?'is-ok':'is-bad'}"><b>${i===a.a?'✅ '+t('correct'):'❌ '+t('wrong')}.</b> ${loc({rw:'Reba impamvu mu gishushanyo.',en:'Watch the diagram to see why.',fr:'Regardez le schéma pour comprendre.'})}</div>`; };
  view().querySelectorAll('#dgAsk .opt').forEach(b=>b.onclick=()=>{ answer(+b.dataset.n); m.play(); });
  if(DG.pick!=null) answer(DG.pick);
}
function diagramBtn(q){ const d=Diagrams.forQuestion(q.id); return d?`<div class="dg-link"><button type="button" class="btn sm ghost" ${act('openDiagram',d.id)}>🛣 ${loc({rw:'Reba igishushanyo',en:'See the diagram',fr:'Voir le schéma'})}: ${loc(d.title)}</button></div>`:''; }

// ---- PRACTICAL EXAM (continuous, zoomable document view of the 32 Busanza pages) ----
let PX={zoom:100};
VIEWS.practical = function(){
  const total=32;
  const pages=Array.from({length:total},(_,i)=>i+1);
  view().innerHTML=`${driveCard()}
    <div class="doc-toolbar">
      <label class="px-go"><span>${loc({rw:'Urupapuro',en:'Page',fr:'Page'})}</span><select id="pxGo">${pages.map(n=>`<option value="${n}">${n} / ${total}</option>`).join('')}</select></label><span class="muted px-src">${loc({rw:"Ikizamini cy'imikorere (RNP / Busanza)",en:'Practical test (RNP / Busanza)',fr:'Examen pratique (RNP / Busanza)'})}</span>
      <div class="row">
        <button class="btn ghost sm" id="pxOut">A−</button>
        <span id="pxZ" style="min-width:52px;text-align:center;font-weight:700">${PX.zoom}%</span>
        <button class="btn ghost sm" id="pxIn">A+</button>
        <button class="btn ghost sm" id="pxReset">${loc({rw:'Bisubize',en:'Reset',fr:'Réinit.'})}</button>
      </div>
    </div>
    <p class="muted">${loc({rw:'Izi mpapuro ntizahinduwe. Gutsinda bihera ku manota 80 ku 100, kandi ni ko bimeze no mu bizamini by’umwitozo byo muri iyi porogaramu.',en:'These pages are unchanged. The pass mark is 80 out of 100, and the practice examinations in this app use the same.',fr:'Ces pages sont inchangées. La note de réussite est de 80 sur 100, et les examens d’entraînement de cette application utilisent la même.'})}</p>
    <div class="doc-scroll" id="pxScroll">
      <div id="pxPages">${pages.map(n=>`
        <div class="doc-page" style="--z:${PX.zoom/100}">
          <div class="doc-pageno">${loc({rw:'Urupapuro',en:'Page',fr:'Page'})} ${n} / ${total}</div>
          <img alt="" src="assets/practical/p${String(n).padStart(2,'0')}.png" loading="lazy"
            style="cursor:zoom-in" ${actBox('pxZoom',n)}/>
        </div>`).join('')}</div>
    </div>`;
  const box=document.getElementById('pxScroll'), sel=document.getElementById('pxGo'), pgs=[...box.querySelectorAll('.doc-page')];
  sel.onchange=()=>{ box.scrollTop+=pgs[sel.value-1].getBoundingClientRect().top-box.getBoundingClientRect().top-4; };
  box.addEventListener('scroll',()=>{ const top=box.getBoundingClientRect().top+box.clientHeight/3, i=pgs.findIndex(p=>p.getBoundingClientRect().bottom>top); if(i>=0) sel.value=i+1; },{passive:true});
  const apply=()=>{ PX.zoom=Math.max(50,Math.min(200,PX.zoom)); document.getElementById('pxZ').textContent=PX.zoom+'%';
    document.querySelectorAll('#pxPages .doc-page').forEach(p=>p.style.setProperty('--z',PX.zoom/100)); };
  document.getElementById('pxIn').onclick=()=>{ PX.zoom+=15; apply(); };
  document.getElementById('pxOut').onclick=()=>{ PX.zoom-=15; apply(); };
  document.getElementById('pxReset').onclick=()=>{ PX.zoom=100; apply(); };
};
window.pxZoom=function(n){
  modal(`<img alt="" src="assets/practical/p${String(n).padStart(2,'0')}.png" style="width:100%;border-radius:8px"/>`);
};

// ---- GUIDED LESSONS (learn, then quiz) ----
// Pick a lesson field in the current language: French, then English, then Kinyarwanda fallback.
function lz(l,base){
  if(S.lang==='fr') return l[base+'Fr']||l[base+'Rw'];
  if(S.lang==='en') return l[base+'En']||l[base+'Rw'];
  return l[base+'Rw'];
}
// The picture on a lesson: real signs, one of the app's own diagrams, or a road photo. Other topics show their icon.
// A lesson can name its own moving diagram (dg) or road simulation (sim); without one it gets the picture of its topic.
function lessonPic(l){
  if(l.id&&l.dg&&Diagrams.get(l.dg)) return `<div class="la la-dg" data-dg="${l.dg}"></div>`;
  if(l.id&&l.sim) return `<div class="la la-dg la-sim" data-simpic="${l.sim}"></div>`;
  return lessonArt(l.category);
}
const LESSON_ART={ ibyapa:'signs', inzira:'right', imirongo:'lines', amatara:'lights', rusange:'kigali', umuvuduko:'nyungwe' };
function lessonArt(cat){
  const a=LESSON_ART[cat];
  if(a==='signs') return `<div class="la la-signs">${['A.1a','B.2a','C.1'].map(c=>DB.signs.find(s=>s.code===c)).filter(Boolean).map(s=>signImg(s)).join('')}</div>`;
  if(a==='kigali'||a==='nyungwe') return `<div class="la">${photo(a)}</div>`;
  if(a&&window.Diagrams) return `<div class="la la-dg" data-dg="${a}"></div>`;
  return `<div class="la la-ico">${catIcon(cat,72)}</div>`;
}
function drawArt(){ view().querySelectorAll('[data-dg]').forEach(b=>{ const sc=Diagrams.get(b.dataset.dg); if(sc) Diagrams.mount(b,sc,()=>{}).go(sc.id==='beam'?0:1); }); view().querySelectorAll('[data-simpic]').forEach(b=>SimView.pic(b,b.dataset.simpic)); }
function topicStats(cat){ const qs=DB.questions.filter(q=>q.category===cat); return { n:qs.length, known:qs.filter(q=>(S.qstats[q.id]||{}).box>=2).length, seen:qs.filter(q=>(S.qstats[q.id]||{}).seen>0).length }; }
VIEWS.lessons = function(){
  // only topics that have questions in the bank (mirrors Android)
  const cats = new Set(DB.questions.map(q=>q.category));
  const list = (DB.lessons||[]).filter(l=>cats.has(l.category)).map((l,i)=>[l,i]).sort((a,b)=>Object.keys(CAT_LABELS).indexOf(a[0].category)-Object.keys(CAT_LABELS).indexOf(b[0].category)||a[1]-b[1]).map(x=>x[0]);     // lessons on one topic follow each other
  view().innerHTML = `<p class="muted lead">${t('lessons_intro')}</p>
    <div class="ls-grid">${list.map((l,i)=>{ const s=topicStats(l.category), p=Math.round(s.known/Math.max(1,s.n)*100); return `
      <button type="button" class="ls-card" ${act('openLesson',i)}>${lessonPic(l)}
        <span class="ls-t"><b>${lz(l,'title')}</b><small>${l.id?catLabel(l.category)+' · ':''}${loc({rw:`Ibibazo ${s.n} · uzi neza ${s.known}`,en:`${s.n} questions · ${s.known} known`,fr:`${s.n} questions · ${s.known} acquises`})}</small>
        <span class="bar"><i style="width:${p}%"></i></span></span></button>`; }).join('')}</div>${moreLinks(['sim','signs','markings','diagrams','flash','glossary','practical'])}`;
  window.__lessonList=list; LESSON_AT=null; drawArt();
};
function moreLinks(keys){ const ic={signs:'🚸',markings:'🚦',diagrams:'🛣',sim:'🛞',play:'🧩',flash:'🃏',glossary:'📖',legal:'⚖️',lessons:'📚',practice:'🎯',study:'🔎',exam:'📝',progress:'📈',history:'🕘',practical:'🚙'};
  return `<h2 class="section-title">${loc({rw:'Komeza wige',en:'Keep learning',fr:'Pour continuer'})}</h2><div class="links more">${keys.map(k=>`<button type="button" class="link" ${act('go',k)}><span class="t-ico">${ic[k]}</span><span class="link-t"><b>${t(k)}</b></span></button>`).join('')}</div>`; }
const LESSON_MORE={ ibyapa:[['signs','🚸'],['sim','🛞'],['flash','🃏']], imirongo:[['sim','🛞'],['markings','🚦'],['diagrams','🛣']], amatara:[['sim','🛞'],['markings','🚦'],['diagrams','🛣']], inzira:[['sim','🛞'],['diagrams','🛣'],['signs','🚸']], umuvuduko:[['sim','🛞'],['legal','⚖️']], ibipimo:[['sim','🛞'],['legal','⚖️']] };
// Learn, watch, do: the diagram and the simulation that belong to a lesson, then the words of the law it rests on.
function lessonTry(l){
  const d=l.dg&&Diagrams.get(l.dg), b=(ic,h,s,a)=>`<button type="button" class="link" ${a}><span class="t-ico">${ic}</span><span class="link-t"><b>${h}</b><span>${s}</span></span></button>`;
  if(!d&&!l.sim) return '';
  return `<h2 class="section-title">${loc({rw:'Bibone, ubikore',en:'See it, then do it',fr:'Voir, puis faire'})}</h2><div class="links">${d?b('🛣',loc(d.title),loc({rw:'Igishushanyo kigenda, intambwe ku yindi',en:'Moving diagram, step by step',fr:'Schéma animé, étape par étape'}),act('openDiagram',l.dg)):''}${l.sim?b('🛞',loc({rw:'Bikore mu muhanda',en:'Practise it on the road',fr:'Exercez-vous sur la route'}),loc({rw:'Hitamo icyo ukora, urebe icyo bitera',en:'Choose what to do and see what happens',fr:'Choisissez et voyez ce qui se passe'}),act('sim','open',l.sim,'guided')):''}</div>`;
}
function lessonLaw(l){
  if(l.advice) return `<p class="ls-advice muted">💡 ${loc({rw:'Ibi ni inama z’umutekano, si amagambo y’itegeko. Bitegereje isuzuma ry’umwarimu wo gutwara.',en:'This is safety advice, not the wording of the law. Waiting for a driving instructor’s review.',fr:'Ce sont des conseils de sécurité, pas le texte de la loi. En attente de relecture par un moniteur.'})}</p>`;
  if(!l.law) return '';
  return `<h2 class="section-title">${loc({rw:'Icyo itegeko rivuga',en:'What the law says',fr:'Ce que dit la loi'})}</h2><div class="card ls-law">${l.law.map(r=>`<div><b>⚖️ ${loc({rw:`Ingingo ya ${r.art} y'Iteka rya Perezida n° 85/01 (2002)`,en:`Article ${r.art}, Presidential Decree 85/01 (2002), original Kinyarwanda`,fr:`Article ${r.art}, arrêté présidentiel 85/01 (2002), original en kinyarwanda`})}</b><blockquote lang="rw">${esc(r.quote)}</blockquote><button type="button" class="btn sm ghost" ${act('openLaw','po_85_01_2002',r.page)}>${loc({rw:'Soma mu itegeko',en:'Read in the document',fr:'Lire dans le document'})} (${t('page').toLowerCase()} ${r.page})</button></div>`).join('')}<p class="muted">${loc({rw:'Iri somo ntirirasuzumwa n’umunyamategeko.',en:'A lawyer has not reviewed this lesson yet.',fr:'Cette leçon n’a pas encore été relue par un juriste.'})}</p></div>`;
}
window.openLesson=function(i){
  const list=window.__lessonList, l=list[i]; if(!l) return; LESSON_AT=i;
  const intro=lz(l,'intro');
  const points=(S.lang==='fr'?(l.pointsFr||l.pointsRw):(S.lang==='en'?l.pointsEn:l.pointsRw))||[];
  const title=lz(l,'title'), next=list[i+1];
  view().innerHTML=`<div class="split ls"><div>
    <button class="g-back" ${act('go','lessons')}>← ${t('lessons')}</button>
    <div class="ls-cover">${lessonPic(l)}<div class="ls-h"><h1>${title}</h1><button class="btn sm on-ink" ${act('speak',[title,intro,...points].join('\n'),'lesson')}>🔊 ${t('listen')}</button></div></div>
    <p class="ls-intro">${intro}</p>
    <h2 class="section-title">${t('key_points')}</h2>
    <ol class="ls-points">${points.map(p=>`<li>${p}</li>`).join('')}</ol>${lessonTry(l)}${lessonLaw(l)}
    <button type="button" class="btn sm ghost" ${act('report','lesson',l.id||l.category)}>⚠ ${loc({rw:'Menyesha ikosa',en:'Report a mistake',fr:'Signaler une erreur'})}</button></div>
    <aside class="side"><div class="card"><b>${catLabel(l.category)}</b><p class="muted">${(s=>loc({rw:`Uzi neza ibibazo ${s.known} kuri ${s.n}`,en:`You know ${s.known} of ${s.n} questions`,fr:`${s.known} questions acquises sur ${s.n}`}))(topicStats(l.category))}</p><span class="bar"><i style="width:${(s=>Math.round(s.known/Math.max(1,s.n)*100))(topicStats(l.category))}%"></i></span>
    <button class="btn wide" ${act('practiseTopic',l.category)}>🎯 ${t('start_quiz')}</button></div>
    <h2 class="section-title">${loc({rw:'Komeza wige',en:'Keep learning',fr:'Pour continuer'})}</h2>
    <div class="links">${next?`<button type="button" class="link" ${act('openLesson',i+1)}><span class="t-ico">📚</span><span class="link-t"><b>${lz(next,'title')}</b><span>${loc({rw:'Isomo rikurikira',en:'Next lesson',fr:'Leçon suivante'})}</span></span></button>`:''}
      ${Play.topic(l.category)}${(LESSON_MORE[l.category]||[['legal','⚖️'],['glossary','📖']]).map(([k,ic])=>`<button type="button" class="link" ${act('go',k)}><span class="t-ico">${ic}</span><span class="link-t"><b>${t(k)}</b></span></button>`).join('')}</div></aside>
  </div>`;
  drawArt(); view().scrollTop=0;
};

// ---- STUDY MODE (browse every question with its answer) ----
let STU={q:'',cat:''};
VIEWS.study = function(){
  const cats=[...new Set(DB.questions.map(q=>q.category))];
  view().innerHTML=`<p class="muted" style="margin:0 0 12px">${t('study_intro')}</p>
    <input class="search" id="stuSearch" placeholder="${t('search_term')}" value="${esc(STU.q)}"/>
    <div class="chips" id="stuChips"><div class="chip ${STU.cat===''?'active':''}" data-c="">${t('all')}</div>
      ${cats.map(c=>`<div class="chip ${STU.cat===c?'active':''}" data-c="${c}">${chipIcon(c)}${catLabel(c)}</div>`).join('')}</div>
    <div id="stuList" class="st-list"></div>`;
  ACTIONS.studyMore=()=>{ STU.max=(STU.max||40)+40; draw(); };
  const draw=()=>{
    const list=DB.questions.filter(q=>(!STU.cat||q.category===STU.cat)&&
      (!STU.q||has(STU.q,q.id,q.stem,...q.options)));
    const max=STU.max||40;      // a cheap phone needs a moment to draw 300 questions: 40 at a time
    document.getElementById('stuList').innerHTML= list.length? list.slice(0,max).map(q=>{
      const media=q.media&&q.media.assetId?`<div style="margin:8px 0"><img alt="" src="${assetUrl(q.media.assetId)}" style="max-height:120px;max-width:180px;object-fit:contain;background:#fff;border-radius:8px;padding:6px"/></div>`:'';
      // Always show ALL 4 options with the correct one(s) highlighted - so options that refer to
      // others ("A na B ni ibisubizo by'ukuri", "Nta gisubizo cy'ukuri kirimo") make sense.
      const opts=q.options.map((o,i)=>{
        const on=o.correct;
        const s=signForText(o.rw);
        return `<div style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:9px;margin-top:6px;border:1px solid ${on?'var(--green)':'var(--border)'};background:${on?'rgba(29,185,84,.12)':'var(--surface-2)'}">
          <span class="k" style="width:26px;height:26px;flex:0 0 26px">${String.fromCharCode(65+i)}</span>
          ${o.image?`<img alt="" src="${assetUrl(o.image)}" style="width:44px;height:44px;object-fit:contain;background:#fff;border-radius:6px;padding:2px"/>`:''}
          ${s?signImg(s,'opt-sign'):''}
          <span style="flex:1${on?';font-weight:800':''}">${o[S.lang]||o.rw||''}</span>
          ${on?'<span style="color:var(--green);font-weight:800">✓</span>':''}</div>`;
      }).join('');
      return `<div class="card" style="margin-bottom:12px">
        <div class="q-say"><div style="font-weight:700;line-height:1.4">${loc(q.stem)}</div>${speakBtn(loc(q.stem)+'\n'+loc({rw:'Igisubizo',en:'Answer',fr:'Réponse'})+': '+loc(correctOpt(q)))}</div>${media}
        <div style="margin-top:6px">${opts}</div>${heldNote(q)}${lawFold(q)}</div>`;
    }).join('')+(list.length>max?`<button type="button" class="btn ghost wide" ${act('studyMore')}>${loc({rw:'Erekana ibindi',en:'Show more',fr:'Afficher plus'})} (${list.length-max})</button>`:'') : emptyState({ic:'🔎',h:loc({rw:'Nta kibazo kibonetse',en:'No question found',fr:'Aucune question trouvée'})});
  };
  document.getElementById('stuSearch').oninput=e=>{STU.q=e.target.value;STU.max=0;clearTimeout(STU.w);STU.w=setTimeout(()=>document.getElementById('stuList')&&draw(),160);};
  view().querySelectorAll('#stuChips .chip').forEach(ch=>ch.onclick=()=>{STU.cat=ch.dataset.c;STU.max=0;
    view().querySelectorAll('#stuChips .chip').forEach(x=>x.classList.remove('active'));ch.classList.add('active');draw();});
  draw();
};

// ---- DOCUMENT LIBRARY: four sections, facts about every document, and a reader that works on phones ----
let LEG=null, REG=null, LIB={q:'',st:''};
const LIB_SECTIONS=[
  ['law',{rw:"Amategeko n'amabwiriza agenga umuhanda",en:'Road traffic laws and rules',fr:'Lois et règles de circulation'}],
  ['signs',{rw:"Ibyapa n'ibimenyetso byo mu muhanda",en:'Road signs and signals',fr:'Panneaux et signaux'}],
  ['licence',{rw:'Uruhushya rwo gutwara ibinyabiziga',en:'Driving licence',fr:'Permis de conduire'}],
  ['other',{rw:"Inyandiko z'inyongera",en:'Supplementary documents',fr:'Documents complémentaires'}],
];
const LIB_STATUS={
  in_force:{c:'ok',t:{rw:'Rirakurikizwa',en:'In force',fr:'En vigueur'}},
  review:{c:'warn',t:{rw:"Bitegereje isuzuma ry'umunyamategeko",en:'Needs a legal check',fr:'À vérifier par un juriste'}},
  unofficial:{c:'bad',t:{rw:'Si inyandiko ya Leta',en:'Not an official document',fr:'Document non officiel'}},
};
const LANG_NAMES={rw:'Ikinyarwanda',en:'English',fr:'Français'};
function gTitle(g){ return (S.lang==='en'?g.titleEn:S.lang==='fr'?(g.titleFr||g.titleEn):g.titleRw)||g.titleRw; }
function dmy(d){ const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||''); return m?`${m[3]}/${m[2]}/${m[1]}`:'-'; }
function lawNotice(){
  return `<div class="card note-card" id="lawNotice">⚖️ <b>${loc({rw:'Itegeko rishya ry\'umuhanda n° 014/2026',en:'New road traffic law n° 014/2026',fr:'Nouvelle loi sur la circulation n° 014/2026'})}</b>
    <p>${loc({rw:'Ryatangiye gukurikizwa ku wa 10/03/2026. Ibibazo by\'iyi porogaramu bishingiye ku Iteka n° 85/01 ryo mu 2002 n\'impinduka zaryo, kandi umunyamategeko ntarabisuzuma ahereye ku itegeko rishya.',en:'In force since 10/03/2026. The questions in this app follow Decree 85/01 of 2002 and its amendments, and no lawyer has checked them against the new law yet.',fr:"En vigueur depuis le 10/03/2026. Les questions suivent l'arrêté 85/01 de 2002 et ses modifications ; aucun juriste ne les a encore vérifiées au regard de la nouvelle loi."})}</p>
    <button type="button" class="btn sm ghost" ${act('openLaw','law_014_2026',1)}>${loc({rw:'Soma itegeko rishya',en:'Read the new law',fr:'Lire la nouvelle loi'})}</button></div>`;
}
const COPY_TEXT={
  identical_to_official:{rw:'Ni imwe n\'iyasohowe na Leta (byagenzuwe)',en:'Identical to the official file (checked)',fr:'Identique au fichier officiel (vérifié)'},
  official_publication:{rw:'Igazeti ya Leta',en:'Official Gazette file',fr:'Fichier du Journal officiel'},
  not_compared:{rw:'Ntiragereranywa n\'umwimerere wa Leta',en:'Not compared with an official original',fr:'Non comparé à un original officiel'},
  not_official:{rw:'Si inyandiko ya Leta',en:'Not an official document',fr:'Document non officiel'},
};
const REL_TEXT={amends:{rw:'Rihindura',en:'Amends',fr:'Modifie'},amended_by:{rw:'Ryahinduwe na',en:'Amended by',fr:'Modifié par'},repeals:{rw:'Rivanaho itegeko',en:'Repeals law',fr:'Abroge la loi'}};
function relHtml(r){ const g=r.file&&(DB.gazette||[]).find(x=>x.file===r.file), at=r.where?` (${r.where.art?loc({rw:'ingingo ya',en:'Art.',fr:'art.'})+' '+r.where.art+', ':''}${t('page').toLowerCase()} ${r.where.page})`:'';
  return `<div>${loc(REL_TEXT[r.type])}: ${g?`<button type="button" class="linkish" ${act('openLaw',g.file,1)}>${esc(g.ref)}</button>`:esc(r.ref)}${at}</div>`; }
VIEWS.legal = function(){
  if(LEG&&LEG.open){ renderGazette(); return; }
  if(!REG) window.api.loadRegister().then(r=>{ REG=(r&&r.documents)||{}; if(current==='legal'&&!(LEG&&LEG.open)) VIEWS.legal(); });
  const docs=DB.gazette||[], fact=(k,v)=>v?`<div><dt>${k}</dt><dd>${v}</dd></div>`:'';
  const cited=f=>DB.questions.filter(q=>q.ref&&q.ref.doc===f).length;
  const card=(g,i)=>{ const st=LIB_STATUS[g.status], r=(REG||{})[g.file], n=cited(g.file), last=(S.reading[g.file]||{}).last;
    return `<article class="card lib-doc"><h3>${esc(gTitle(g))}</h3>${st?`<span class="lib-st ${st.c}">${loc(st.t)}</span>`:''}
      <p class="lib-ref">${esc(g.ref||g.descRw)}</p>
      ${g.note?`<p class="lib-note">${esc(loc(g.note))}</p>`:''}
      <div class="row"><button class="btn sm" ${act('openGazette',i)}>📖 ${last>1?`${loc({rw:'Komeza ku rupapuro',en:'Continue at page',fr:'Reprendre à la page'})} ${last}`:t('open_law')}</button><a class="btn sm ghost" href="${esc(window.api.gazettePath(g.file))}" download>⬇ PDF</a>
        ${n&&(g.section||'law')==='law'?`<button class="btn sm ghost" ${act('docPractice',g.file)}>🎯 ${t('questions')}: ${n}</button>`:''}</div>
      <details class="lib-more"><summary>${loc({rw:'Ibiranga iyi nyandiko',en:'Facts about this document',fr:'Détails du document'})}</summary><dl class="lib-facts">
        ${fact(loc({rw:'Urwego rwayisohoye',en:'Issued by',fr:'Émetteur'}),esc(loc(g.issuer)))}
        ${fact(loc({rw:'Itariki yasohokeyeho',en:'Published',fr:'Publié le'}),g.published?dmy(g.published):loc({rw:'Ntizwi',en:'Unknown',fr:'Inconnue'}))}
        ${fact(loc({rw:'Ururimi',en:'Language',fr:'Langue'}),(g.lang||[]).map(l=>LANG_NAMES[l]).join(', '))}
        ${r&&r.relations.length?fact(loc({rw:'Isano n\'izindi',en:'Related documents',fr:'Documents liés'}),r.relations.map(relHtml).join('')):''}
        ${fact(loc({rw:'Aho yavuye',en:'Source',fr:'Source'}),/^https:\/\//.test(g.url||'')?`<a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer">minijust.gov.rw ↗</a>`:loc({rw:'Nta murongo wa Leta wabonetse',en:'No official link found',fr:'Aucun lien officiel trouvé'}))}
        ${r?fact(loc({rw:'Iyi kopi',en:'This copy',fr:'Cette copie'}),loc(COPY_TEXT[r.copy])):''}
        ${r?fact(loc({rw:'Umunyamategeko wayisuzumye',en:'Checked by a lawyer',fr:'Vérifié par un juriste'}),r.legalReviewer?esc(r.legalReviewer):loc({rw:'Nta we urabikora',en:'Nobody yet',fr:'Personne pour l\'instant'})):''}
        ${fact(loc({rw:'Yagenzuwe bwa nyuma',en:'Last checked',fr:'Dernière vérification'}),dmy(g.checked))}
        ${r?fact('SHA-256',`<code>${r.sha256}</code>`):''}
      </dl></details></article>`; };
  view().innerHTML=`<p class="muted" style="max-width:680px;margin:0 0 16px">${t('legal_intro')} <button type="button" class="linkish" ${act('go','status')}>${loc({rw:'Reba ibyasuzumwe n’ibitarasuzumwa',en:'See what has been checked and what has not',fr:'Voir ce qui est vérifié et ce qui ne l’est pas'})}</button></p>${lawNotice()}
    <div class="lib-find"><input class="search" id="libQ" type="search" value="${esc(LIB.q)}" placeholder="${loc({rw:'Shakisha izina, nimero cyangwa umwaka',en:'Search by title, number or year',fr:'Chercher par titre, numéro ou année'})}" aria-label="${loc({rw:'Shakisha inyandiko',en:'Search documents',fr:'Chercher un document'})}"/>
      <div class="chips" id="libSt" role="group">${[['',{rw:'Byose',en:'All',fr:'Tous'}],...Object.keys(LIB_STATUS).map(k=>[k,LIB_STATUS[k].t])].map(([k,l])=>`<button type="button" class="chip ${LIB.st===k?'active':''}" aria-pressed="${LIB.st===k}" data-k="${k}">${loc(l)}</button>`).join('')}</div></div>
    <div id="libList"></div>`;
  const plain=x=>String(x||'').toLowerCase().replace(/[’‘`]/g,"'").normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const draw=()=>{ const q=plain(LIB.q).trim(), hit=g=>(!LIB.st||g.status===LIB.st)&&(!q||plain([g.titleRw,g.titleEn,g.titleFr,g.ref,g.published,loc(g.issuer)].join(' ')).includes(q));
    const html=LIB_SECTIONS.map(([k,l])=>{ const list=docs.map((g,i)=>[g,i]).filter(([g])=>(g.section||'law')===k&&hit(g));
      return list.length?`<h2 class="section-title">${loc(l)}</h2><div class="lib-grid">${list.map(([g,i])=>card(g,i)).join('')}</div>`:''; }).join('');
    document.getElementById('libList').innerHTML=html||`<div class="empty">${loc({rw:'Nta nyandiko ibonetse.',en:'No document found.',fr:'Aucun document trouvé.'})}</div>`; };
  document.getElementById('libQ').oninput=e=>{ LIB.q=e.target.value; draw(); };
  document.querySelectorAll('#libSt .chip').forEach(c=>c.onclick=()=>{ LIB.st=c.dataset.k; document.querySelectorAll('#libSt .chip').forEach(x=>{ x.classList.toggle('active',x===c); x.setAttribute('aria-pressed',x===c); }); draw(); });
  draw();
};
ACTIONS.docPractice=function(file){ PR={queue:shuffle(DB.questions.filter(q=>q.ref&&q.ref.doc===file)).slice(0,20),i:0,done:{},drill:null}; KEEP_PR=true; go('practice'); };
function openLaw(file,page){
  const g=(DB.gazette||[]).find(x=>x.file===file); if(!g) return;
  if(EX&&!EX.done) return;
  closeModal(); const from=current; LEG={open:g,page:page||g.start||1,q:'',from:from==='legal'?null:from}; go('legal');
}
window.openGazette=function(i){ const g=DB.gazette[i]; if(!g) return; LEG={open:g,page:(S.reading[g.file]||{}).last||g.start||1,q:'',from:null}; renderGazette(); document.getElementById('view').scrollTop=0; };
// The last page read and the pages kept, for each document, on this device.
function readingOf(file){ return S.reading[file]=S.reading[file]||{last:0,marks:[]}; }
function drawMarks(){
  const box=document.getElementById('rdMarks'), b=document.getElementById('rdMark'); if(!box||!LEG) return;
  const m=readingOf(LEG.open.file).marks, on=m.includes(LEG.page);
  b.setAttribute('aria-pressed',on); b.innerHTML=on?'★':'☆';
  box.innerHTML=m.length?`<span class="muted">${loc({rw:'Impapuro wabitse',en:'Saved pages',fr:'Pages enregistrées'})}:</span> ${m.slice().sort((x,y)=>x-y).map(p=>`<button type="button" class="chip ${p===LEG.page?'active':''}" ${act('legGo',p)}>${p}</button>`).join('')}`:'';
}
function readerFull(on){ document.body.classList.toggle('rd-full',on); const b=document.getElementById('rdFull'); if(b){ b.setAttribute('aria-pressed',on); b.innerHTML=on?'✕':'⛶'; } }

function renderGazette(){
  const g=LEG.open;
  view().innerHTML=`<div class="rd" id="reader">
    <div class="rd-top"><button class="btn ghost sm" ${act('closeGazette')}>← ${t('back')}</button><b>${esc(gTitle(g))}</b></div>
    <input class="search" id="legSearch" type="search" placeholder="${t('search_law')}" aria-label="${t('search_law')}" value="${esc(LEG.q)}"/>
    <div id="legHits" class="rd-hits" aria-live="polite"></div>
    <div class="rd-bar" role="toolbar">
      <button class="btn ghost sm" id="rdPrev" aria-label="${loc({rw:'Urupapuro rubanza',en:'Previous page',fr:'Page précédente'})}">‹</button>
      <label class="rd-no"><span class="sr">${t('page')}</span><input id="rdNo" inputmode="numeric" value="${LEG.page}"/> / <span id="rdN">${g.pages||''}</span></label>
      <button class="btn ghost sm" id="rdNext" aria-label="${loc({rw:'Urupapuro rukurikira',en:'Next page',fr:'Page suivante'})}">›</button>
      <button class="btn ghost sm" id="rdOut" aria-label="${loc({rw:'Gabanya',en:'Zoom out',fr:'Réduire'})}">−</button>
      <button class="btn ghost sm" id="rdIn" aria-label="${loc({rw:'Ongera',en:'Zoom in',fr:'Agrandir'})}">+</button>
      <button class="btn ghost sm" id="rdMark" aria-label="${loc({rw:'Bika uru rupapuro',en:'Save this page',fr:'Enregistrer cette page'})}">☆</button>
      <button class="btn ghost sm" id="rdFull" aria-label="${loc({rw:'Uzuza ecran',en:'Full screen',fr:'Plein écran'})}">⛶</button>
      <a class="btn ghost sm" href="${esc(window.api.gazettePath(g.file))}" target="_blank" rel="noopener" aria-label="${loc({rw:'Fungura PDF uyisohore ku rupapuro',en:'Open the PDF to print it',fr:'Ouvrir le PDF pour l\'imprimer'})}">🖨</a>
      <a class="btn ghost sm" href="${esc(window.api.gazettePath(g.file))}" download>⬇ PDF</a></div>
    <div id="rdMarks" class="rd-marks"></div>
    <div class="rd-page" id="rdPage" tabindex="0"><div class="empty">…</div></div></div>`;
  const R=Reader.open({ url:window.api.gazettePath(g.file), page:LEG.page, box:document.getElementById('rdPage'),
    onPage:(n,total)=>{ if(!LEG) return; LEG.page=n; const no=document.getElementById('rdNo'); if(!no) return; no.value=n; document.getElementById('rdN').textContent=total; document.getElementById('rdPrev').disabled=n<=1; document.getElementById('rdNext').disabled=n>=total; readingOf(g.file).last=n; persist(); drawMarks(); },
    onError:()=>{ const b=document.getElementById('rdPage'); if(b) b.innerHTML=`<div class="empty">${loc({rw:'Inyandiko ntifungutse. Reba interineti, cyangwa ukande ⬇ PDF.',en:'The document did not open. Check your connection, or tap ⬇ PDF.',fr:'Le document ne s\'ouvre pas. Vérifiez la connexion ou touchez ⬇ PDF.'})}</div>`; } });
  LEG.reader=R; drawMarks();
  document.getElementById('rdMark').onclick=()=>{ const r=readingOf(g.file), i=r.marks.indexOf(LEG.page); if(i>=0) r.marks.splice(i,1); else r.marks.push(LEG.page); persist(); drawMarks(); };
  document.getElementById('rdFull').onclick=()=>readerFull(!document.body.classList.contains('rd-full'));
  document.getElementById('rdPrev').onclick=()=>R.step(-1); document.getElementById('rdNext').onclick=()=>R.step(1);
  document.getElementById('rdNo').onchange=e=>R.go(parseInt(e.target.value,10)||LEG.page);
  document.getElementById('rdIn').onclick=()=>R.zoom(1.25); document.getElementById('rdOut').onclick=()=>R.zoom(.8);
  document.getElementById('rdPage').onkeydown=e=>{ if(e.key==='ArrowRight'||e.key==='PageDown') R.step(1); if(e.key==='ArrowLeft'||e.key==='PageUp') R.step(-1); };
  const plain=x=>String(x||'').toLowerCase().replace(/[’‘`‟]/g,"'").replace(/\s+/g,' ');
  let idx=null, wait=null;
  const drawHits=async()=>{
    const q=plain(LEG.q).trim(), box=document.getElementById('legHits'); if(!box) return;
    if(q.length<3){ box.innerHTML=''; return; }
    if(!idx) idx=((await window.api.gazetteIndex(g.file))||[]).map(plain);
    if(!LEG||q!==plain(LEG.q).trim()) return;
    const hits=[]; idx.forEach((txt,p)=>{ const at=txt.indexOf(q); if(at>=0) hits.push([p+1,txt.slice(Math.max(0,at-50),at),txt.slice(at,at+q.length),txt.slice(at+q.length,at+q.length+70)]); });
    box.innerHTML=hits.length?`<div class="muted" style="font-size:13px">${loc({rw:`Impapuro ${hits.length}`,en:`${hits.length} page(s)`,fr:`${hits.length} page(s)`})}</div>`+hits.slice(0,40).map(([p,a,m,b])=>`<button type="button" class="rd-hit" ${act('legGo',p)}><b>${t('page')} ${p}</b> …${esc(a)}<mark>${esc(m)}</mark>${esc(b)}…</button>`).join('')
      :`<span class="muted" style="font-size:13px">${loc({rw:'Nta cyabonetse.',en:'Nothing found.',fr:'Aucun résultat.'})}</span>`;
  };
  document.getElementById('legSearch').oninput=e=>{ LEG.q=e.target.value; clearTimeout(wait); wait=setTimeout(drawHits,200); };
  drawHits();
}
window.legGo=function(p){ if(LEG&&LEG.reader){ LEG.reader.go(p); const b=document.querySelector('.rd-bar'); if(b) b.scrollIntoView({block:'start'}); } };

// ---- FLASHCARDS: "I knew it" / "not yet"; cards not known yet come first and come back in the same session ----
let FC=null, FC_FAM='';
function fcBox(code){ const c=(sess().cards||{})[code]; return c?c[0]:0; }
function fcDeck(){ return shuffle(DB.signs.filter(s=>(!FC_FAM||s.family===FC_FAM)&&loc(s.meaning))).sort((a,b)=>fcBox(a.code)-fcBox(b.code)).slice(0,20); }
VIEWS.flash = function(){
  FC={deck:fcDeck(),i:0,flip:false,known:0}; drawFlash();
};
function drawFlash(){
  const fams=[...new Set(DB.signs.map(s=>s.family))], pool=DB.signs.filter(s=>!FC_FAM||s.family===FC_FAM), known=pool.filter(s=>fcBox(s.code)>=2).length;
  const s=FC.deck[FC.i];
  view().innerHTML=`<div class="split fc"><aside class="side"><div class="pr-pick"><label>${loc({rw:'Umuryango w\'ibyapa',en:'Sign family',fr:'Famille de panneaux'})}<select id="fcFam"><option value="">${t('all')}</option>${fams.map(f=>`<option value="${f}" ${FC_FAM===f?'selected':''}>${loc(DB.signs.find(x=>x.family===f).familyLabel)}</option>`).join('')}</select></label></div>
    <div class="fc-top"><span>${s?`${FC.i+1} ${t('of')} ${FC.deck.length}`:''}</span><span>${loc({rw:'Uzi',en:'Known',fr:'Acquis'})}: ${known}/${pool.length}</span></div>
    <div class="bar"><i style="width:${Math.round((s?FC.i:FC.deck.length)/Math.max(1,FC.deck.length)*100)}%"></i></div></aside><div class="fc-main">
    ${s?`<button type="button" class="card fc-card${FC.flip?' is-back':''}" id="fcCard" aria-live="polite">${FC.flip?`<div>${signBig(s,110)}<small>${s.code} · ${loc(s.familyLabel)}</small><p class="fc-m">${loc(s.meaning)||s.intlName}</p></div>`:`<div>${signBig(s,210)}<p class="muted">${loc({rw:'Iki cyapa gisobanura iki? Kanda urebe.',en:'What does it mean? Tap to see.',fr:'Que signifie-t-il ? Touchez pour voir.'})}</p></div>`}</button>
    <div class="fc-btns">${FC.flip?`<button class="btn ghost" id="fcNo">✗ ${loc({rw:'Sindakizi',en:'Not yet',fr:'Pas encore'})}</button><button class="btn" id="fcYes">✓ ${loc({rw:'Narikizi',en:'I knew it',fr:'Je le savais'})}</button>`:`<button class="btn" id="fcFlip">↻ ${t('flip')}</button>`}</div>`
    :emptyState({photo:'kigali',h:loc({rw:'Amakarita arangiye',en:'Cards finished',fr:'Cartes terminées'}),p:loc({rw:`Ibyapa uzi: ${known} kuri ${pool.length}.`,en:`Signs you know: ${known} of ${pool.length}.`,fr:`Panneaux acquis : ${known} sur ${pool.length}.`}),btn:`<button class="btn" ${act('go','flash')}>${loc({rw:'Andi makarita',en:'More cards',fr:'Encore des cartes'})}</button>`})}
  </div></div>`;
  document.getElementById('fcFam').onchange=e=>{ FC_FAM=e.target.value; go('flash'); };
  if(!s) return;
  const flip=()=>{ FC.flip=!FC.flip; drawFlash(); };
  document.getElementById('fcCard').onclick=flip; const f=document.getElementById('fcFlip'); if(f) f.onclick=flip;
  const rate=ok=>{ const sp=sess(); sp.cards=sp.cards||{}; sp.cards[s.code]=[ok?Math.min(5,fcBox(s.code)+1):0,Date.now()]; bumpDaily(); saveProgress(); if(!ok) FC.deck.push(s); FC.i++; FC.flip=false; drawFlash(); };
  if(FC.flip){ document.getElementById('fcNo').onclick=()=>rate(false); document.getElementById('fcYes').onclick=()=>rate(true); }
}

// ---- GLOSSARY ----
VIEWS.glossary = function(){
  const items=DB.glossary.map(g=>({g,n:loc(g.term)})).sort((a,b)=>a.n.localeCompare(b.n,S.lang)), let1=n=>(n.trim()[0]||'#').normalize('NFD')[0].toUpperCase();
  view().innerHTML=`<div class="gl"><input class="search" id="glSearch" type="search" aria-label="${t('search_term')}" placeholder="${t('search_term')}"/>
    <nav class="gl-az" aria-label="A-Z">${[...new Set(items.map(x=>let1(x.n)))].map(l=>`<button type="button" ${act('glJump',l)}>${l}</button>`).join('')}</nav>
    <p class="muted gl-n" id="glN" role="status"></p><div id="glList"></div></div>`;
  const draw=(q='')=>{
    const list=items.filter(x=>!q||has(q,x.g.term,x.g.definition)); let last='';
    document.getElementById('glN').textContent=loc({rw:`Amagambo: ${list.length}`,en:`Terms: ${list.length}`,fr:`Termes : ${list.length}`});
    document.querySelector('.gl-az').style.display=q?'none':'';
    document.getElementById('glList').innerHTML=list.length?list.map(({g,n})=>{ const l=let1(n), h=l!==last&&!q?`<h2 class="gl-l" id="gl-${l}">${l}</h2>`:''; last=l;
      return `${h}<div class="term"><div class="t"><span>${n}</span><button class="btn sm ghost" aria-label="${t('listen')}: ${esc(n)}" ${act('speak',n+'. '+loc(g.definition))}>🔊</button></div>
      <div class="d">${loc(g.definition)}</div>
      ${g.source&&g.source.document?`<div class="src">⚖️ ${g.source.document}${g.source.article?' · '+loc({rw:'Ingingo ya',en:'Art.',fr:'Art.'})+' '+g.source.article:''}</div>`:''}</div>`; }).join('')
      :emptyState({ic:'🔎',h:loc({rw:'Nta jambo ribonetse',en:'No term found',fr:'Aucun terme trouvé'}),p:loc({rw:'Gerageza irindi jambo cyangwa inyuguti nke.',en:'Try another word or fewer letters.',fr:'Essayez un autre mot ou moins de lettres.'})});
  };
  document.getElementById('glSearch').oninput=e=>draw(e.target.value);
  draw();
};
ACTIONS.glJump=l=>{ const h=document.getElementById('gl-'+l); if(h){ h.scrollIntoView({block:'start'}); h.tabIndex=-1; h.focus({preventScroll:true}); } };

// ---- PROGRESS ----
// Exam scores over time, oldest on the left, with the pass mark. Drawn from the person's own exams only.
function trendChart(){
  const h=S.history.slice().sort((a,b)=>a.date-b.date).slice(-12); if(h.length<2) return '';
  const X=i=>34+i*(306/(h.length-1)), Y=p=>12+(100-p)*1.16, pts=h.map((x,i)=>X(i).toFixed(1)+','+Y(x.pct).toFixed(1));
  const say=loc({rw:'Amanota y\'ibizamini uko byakurikiranye',en:'Exam scores in order',fr:'Notes des examens dans l\'ordre'});
  return `<div class="card trend"><div class="trend-h"><b>${say}</b><span class="muted">${loc({rw:'Utsinda kuri 60%',en:'Pass mark 60%',fr:'Réussite à 60 %'})}</span></div>
    <svg viewBox="0 0 352 150" role="img" aria-label="${say}: ${h.map(x=>x.pct+'%').join(', ')}">${[0,50,100].map(v=>`<line x1="34" x2="346" y1="${Y(v)}" y2="${Y(v)}" class="tg"/><text x="28" y="${Y(v)+3.5}" text-anchor="end">${v}</text>`).join('')}
      <line x1="34" x2="346" y1="${Y(60)}" y2="${Y(60)}" class="tp"/><polyline points="${pts.join(' ')}" class="tl"/>${h.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x.pct)}" r="4.5" class="${x.passed?'ok':'no'}"/>`).join('')}
      <text x="34" y="146">${new Date(h[0].date).toLocaleDateString()}</text><text x="346" y="146" text-anchor="end">${new Date(h[h.length-1].date).toLocaleDateString()}</text></svg></div>`;
}
// the simulator and the sign cards belong to the same learning record as the questions
function simProgress(){
  const b=sess().sims||{}, list=SimView.data()||[], done=list.filter(s=>b[s.id]), cards=Object.values(sess().cards||{}).filter(c=>c[0]>=3).length;
  if(!done.length&&!cards) return '';
  return `<div class="card pg-more">${done.length?`<button type="button" class="linkish" ${act('go','sim')}>🛞 ${loc({rw:'Imyitozo yo mu muhanda',en:'Road simulations',fr:'Simulations'})}: <b>${done.length}/${list.length}</b>, ${loc({rw:'ibyemezo bikwiye',en:'right decisions',fr:'bonnes décisions'})} <b>${done.reduce((a,s)=>a+(b[s.id].ok||0),0)}/${done.reduce((a,s)=>a+(b[s.id].all||0),0)}</b></button>`:''}
    ${cards?`<button type="button" class="linkish" ${act('go','flash')}>🃏 ${loc({rw:'Ibyapa uzi ku makarita',en:'Signs known on cards',fr:'Panneaux connus (cartes)'})}: <b>${cards}/${DB.signs.length}</b></button>`:''}</div>`;
}
VIEWS.progress = function(){
  const rd=Engine.readiness(DB.questions,S.qstats,S.history), seen=Object.values(S.qstats).filter(x=>x.seen>0).length;
  const acc=Math.round(avgAccuracy());
  const cats=Object.keys(CAT_LABELS).map(c=>{ const s=topicStats(c); if(!s.n) return null; let ok=0,n=0; DB.questions.forEach(q=>{ const st=S.qstats[q.id]; if(q.category===c&&st&&st.seen){ ok+=st.correct; n+=st.seen; } }); return Object.assign(s,{c,p:n?Math.round(ok/n*100):null}); }).filter(Boolean)
    .sort((a,b)=>(a.p==null)-(b.p==null)||a.p-b.p);
  view().innerHTML=`<div class="pg">
    <section class="now pg-now"><div class="now-ready">${ring(rd.pct)}<span><b>${t('readiness')}</b><span>${loc({rw:`Ibibazo uzi neza: ${rd.known}/${rd.total}`,en:`Questions you know: ${rd.known} of ${rd.total}`,fr:`Questions acquises : ${rd.known} sur ${rd.total}`})}</span><span>${loc({rw:`Ibizamini biheruka: ${rd.exams}/3`,en:`Recent exams counted: ${rd.exams} of 3`,fr:`Examens récents comptés : ${rd.exams} sur 3`})}</span></span></div>
      <dl><div><dt>${loc({rw:'Ibibazo wabonye',en:'Questions seen',fr:'Questions vues'})}</dt><dd>${seen}</dd></div><div><dt>${loc({rw:'Ibisubizo by\'ukuri',en:'Correct answers',fr:'Bonnes réponses'})}</dt><dd>${acc}%</dd></div><div><dt>${t('attempts')}</dt><dd>${S.history.length}</dd></div></dl></section>
    ${seen?'':emptyState({ic:'🎯',h:loc({rw:'Tangira kwimenyereza',en:'Start practising',fr:'Commencez à vous entraîner'}),p:loc({rw:'Umaze gusubiza ibibazo bike, urabona aho ugeze kuri buri somo.',en:'After a few questions you will see how you do on each topic.',fr:'Après quelques questions, vous verrez vos résultats par thème.'}),btn:`<button class="btn" ${act('go','practice')}>🎯 ${t('start_practice')}</button>`})}
    <p class="muted pg-note">${loc({rw:'Iki ni ikigereranyo gishingiye ku myitozo yawe hano. Si icyemezo cya Polisi, kandi ntikwizeza gutsinda.',en:'This is only an estimate from your practice here. It is not an official result and does not promise a pass.',fr:'Simple estimation d’après vos exercices ici. Ce n’est pas un résultat officiel et cela ne garantit pas la réussite.'})}</p>
    ${Guide.plan('')}${simProgress()}${Guide.milestones()}
    <div class="two">${trendChart()}
    ${seen?`<div><h2 class="section-title">${loc({rw:'Uko uhagaze kuri buri somo',en:'How you do on each topic',fr:'Vos résultats par thème'})}</h2>
    <div class="card pg-cats">${cats.map(x=>`<button type="button" ${act('practiseTopic',x.c)}><span class="pg-c"><b>${catLabel(x.c)}</b><small>${loc({rw:`wabonye ${x.seen}/${x.n}`,en:`${x.seen} of ${x.n} seen`,fr:`${x.seen} vues sur ${x.n}`})}</small></span><span class="bar${x.p!=null&&x.p<60?' low':''}"><i style="width:${x.p||0}%"></i></span><span class="pg-p">${x.p==null?'–':x.p+'%'}</span><span aria-hidden="true" class="muted">→</span></button>`).join('')}</div></div>`:''}</div></div>`;
};

// ---- HISTORY ----
VIEWS.history = function(){
  if(!S.history.length){ view().innerHTML=emptyState({ic:'🕘',h:t('no_history'),p:loc({rw:'Ibizamini uzakora bizagaragara hano, hamwe n\'amanota yabyo.',en:'The exams you take will appear here with their scores.',fr:'Vos examens apparaîtront ici avec leurs notes.'}),btn:`<button class="btn" ${act('go','exam')}>📝 ${t('start_exam')}</button>`}); return; }
  const best=Math.max(...S.history.map(h=>h.pct));
  const avg=Math.round(S.history.reduce((a,h)=>a+h.pct,0)/S.history.length);
  view().innerHTML=`<div class="pg"><div class="grid stat-tiles">
      <div class="stat"><div class="n">${S.history.length}</div><div class="l">${t('attempts')}</div></div>
      <div class="stat"><div class="n">${best}%</div><div class="l">${t('best')}</div></div>
      <div class="stat"><div class="n">${avg}%</div><div class="l">${t('avg')}</div></div>
    </div>
    <div class="two">${trendChart()}
    <div><h2 class="section-title">${t('history')}</h2>
    <div class="card hs">${S.history.map((h,i)=>{ const more=h.cats&&Object.keys(h.cats).length;
      return `<div class="hs-r" ${more?actBox('histDetail',i):''}><b class="hs-p">${h.pct}%</b><span class="hs-t"><span>${h.score}/${h.total}</span><small>${new Date(h.date).toLocaleDateString()}${more?' · '+loc({rw:'reba aho amanota yagiye',en:'view breakdown',fr:'voir le détail'}):''}</small></span><span class="pill ${h.passed?'pass':'fail'}">${h.passed?t('passed'):t('failed')}</span>${more?'<span aria-hidden="true" class="muted">→</span>':''}</div>`; }).join('')}</div></div></div></div>`;
};
window.histDetail=function(i){
  const h=S.history[i]; if(!h||!h.cats) return;
  modal(`<div style="max-width:520px">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px">
      <div><span class="pill ${h.passed?'pass':'fail'}">${h.pct}% · ${h.score}/${h.total}</span></div>
      <span class="muted" style="font-size:12px">${new Date(h.date).toLocaleString()}</span></div>
    ${catBreakdownHtml(h.cats,{drill:true})}${missedHtml(h.missed)}</div>`);
};

// ---- CERTIFICATE ----
function certSerial(passed){
  const src=`${S.school.name||''}|${S.name||''}|${passed.score}|${passed.date}|${S.currentPhone||''}`;
  let h=0x811c9dc5; for(let i=0;i<src.length;i++){ h^=src.charCodeAt(i); h=(h*0x01000193)>>>0; }
  const b=h.toString(36).toUpperCase().padStart(7,'0').slice(0,7);
  return 'AMH-'+b.slice(0,4)+'-'+b.slice(4);
}
VIEWS.cert = function(){
  const passed=S.history.find(h=>h.passed);
  if(!passed){ const best=S.history.length?Math.max(...S.history.map(h=>Math.round(h.pct/5))):0; view().innerHTML=emptyState({photo:'dusk',h:t('cert_locked'),
    extra:`<div class="es-bar"><span>${loc({rw:'Amanota yawe meza',en:'Your best score',fr:'Votre meilleure note'})}</span><b>${best}/20</b></div><div class="bar"><i style="width:${Math.min(100,best/12*100)}%"></i></div>`,
    btn:`<button class="btn" ${act('go','exam')}>📝 ${t('start_exam')}</button>`}); return; }
  const sc=S.school||{};
  const serial=certSerial(passed);
  view().innerHTML=`<div class="split ct">
    <div id="certSheet" style="max-width:720px;margin:0 auto;background:#fff;color:#12213f;border:10px solid var(--blue-700);border-radius:16px;padding:40px 44px;text-align:center;box-shadow:var(--shadow)">
      <div style="display:flex;align-items:center;justify-content:center;gap:14px;min-height:56px">
        ${sc.logo?`<img alt="" src="${esc(sc.logo)}" style="max-height:56px;max-width:110px;object-fit:contain"/>`:''}
        <div>
          <div style="font-size:13px;letter-spacing:3px;color:#1c3aa9;font-weight:800">AMATEGEKO Y'UMUHANDA</div>
          ${sc.name?`<div style="font-weight:800;font-size:16px;color:#12276b">${esc(sc.name)}</div>`:''}
          ${sc.location||sc.contact?`<div style="font-size:11px;color:#5a6b8c">${esc([sc.location,sc.contact].filter(Boolean).join(' · '))}</div>`:''}
        </div>
      </div>
      <div style="font-size:38px;margin-top:10px">🏅</div>
      <h1 style="font-size:28px;margin:6px 0">${loc({rw:"ICYEMEZO CY'IMYITOZO",en:"CERTIFICATE OF PRACTICE",fr:"CERTIFICAT D'ENTRAÎNEMENT"})}</h1>
      <p style="color:#5a6b8c">${loc({rw:"Iki cyemezo kigaragaza ko",en:"This certifies that",fr:"Ce certificat atteste que"})}</p>
      <div style="font-size:26px;font-weight:800;margin:8px 0;color:#12276b">${esc(S.name||'Umukandida')}</div>
      <p style="color:#5a6b8c;max-width:460px;margin:10px auto;line-height:1.5">${loc({rw:`Watsinze ikizamini cy'imyitozo abona amanota ${passed.score}/20 (arenga 12/20 bisabwa).`,en:`Passed the practice mock exam with ${passed.score}/20 (above the 12/20 pass mark).`,fr:`A réussi l'examen blanc avec ${passed.score}/20 (au-dessus de 12/20).`})}</p>
      <div style="margin-top:22px;display:flex;justify-content:space-between;align-items:flex-end;font-size:12px;color:#5a6b8c">
        <div style="text-align:left">${new Date(passed.date).toLocaleDateString()}<br><span style="font-size:10px">${loc({rw:"Itariki",en:"Date",fr:"Date"})}</span><br><span style="font-size:10px;font-family:monospace">${t('cert_serial')}: ${serial}</span></div>
        <div style="text-align:center">
          ${sc.stamp?`<img alt="" src="${esc(sc.stamp)}" style="max-height:70px;max-width:120px;object-fit:contain"/>`:'<div style="height:40px"></div>'}
          <div style="border-top:1px solid #9fb0d0;padding-top:3px;min-width:120px">${loc({rw:"Kashe n'umukono",en:"Stamp and signature",fr:"Cachet et signature"})}</div>
        </div>
      </div>
    </div>
    <aside class="side"><div class="card"><b>${loc({rw:'Icyemezo cyawe',en:'Your certificate',fr:'Votre certificat'})}</b><dl class="kv"><div><dt>${loc({rw:'Amanota',en:'Score',fr:'Note'})}</dt><dd>${passed.score}/20</dd></div><div><dt>${loc({rw:'Itariki',en:'Date',fr:'Date'})}</dt><dd>${new Date(passed.date).toLocaleDateString()}</dd></div><div><dt>${t('cert_serial')}</dt><dd>${serial}</dd></div></dl>
      <button class="btn wide" ${act('printCert')}>🖨 ${t('print')}</button><button class="btn ghost wide" ${act('go','history')}>🕘 ${t('history')}</button></div></aside></div>`;
};
// Print the certificate alone (the sheet is fully inline-styled), via the shared print overlay.
window.printCert=function(){ const c=document.getElementById('certSheet'); if(c) printHtml(`<div style="padding:10px">${c.outerHTML}</div>`); };

// ---- PRINTABLE REVISION SHEETS (#7) ----
// Render an off-screen sheet, print it, then clean up. @media print hides the app and shows #printRoot.
function printHtml(inner){
  document.querySelectorAll('#printRoot').forEach(n=>n.remove());
  const root=document.createElement('div'); root.id='printRoot'; root.innerHTML=inner;
  document.body.appendChild(root);
  const done=()=>{ root.remove(); window.removeEventListener('afterprint',done); };
  window.addEventListener('afterprint',done);
  setTimeout(()=>{ if(document.body.contains(root)){ try{ window.print(); }catch(e){} } }, 30);
  setTimeout(()=>{ if(document.body.contains(root)) done(); }, 120000);
}
function sheetHead(title, sub){
  const sc=S.school||{};
  return `<div class="sheet"><h1>${title}</h1>
    <div class="sheet-sub">${esc([sc.name,sub,new Date().toLocaleDateString()].filter(Boolean).join(' · '))}</div>`;
}
function signsSheet(fam){
  const list=DB.signs.filter(s=>!fam||s.family===fam);
  const title=loc({rw:"Ibyapa by'umuhanda",en:'Road signs cheat-sheet',fr:'Fiche des panneaux'});
  return sheetHead(title, `${list.length} ${t('signsN')}`)+
    `<div class="sheet-grid">${list.map(s=>`<div class="sheet-cell">${signImg(s)}<div class="sc-code">${s.code}</div><div class="sc-mean">${loc(s.meaning)||s.intlName||''}</div></div>`).join('')}</div></div>`;
}
function weakQuestionsSheet(){
  const scored=DB.questions.map(q=>{const st=S.qstats[q.id]||{seen:0,correct:0,wrong:0,box:0};return {q,st};})
    .filter(x=>x.st.seen>0)
    .sort((a,b)=>(a.st.correct-a.st.wrong)-(b.st.correct-b.st.wrong) || a.st.box-b.st.box);
  const weak=scored.filter(x=>x.st.wrong>0 || x.st.box<=1).slice(0,80);
  const title=loc({rw:'Ibibazo ukwiye kongera',en:'Questions to review',fr:'Questions à revoir'});
  if(!weak.length) return sheetHead(title)+`<p style="color:#3a4a68">${loc({rw:'Banza wimenyereze ibibazo kugira ngo tumenye aho udahagaze neza.',en:'Practise some questions first so we can find your weak spots.',fr:'Entraînez-vous d\'abord pour identifier vos points faibles.'})}</p></div>`;
  return sheetHead(title, `${weak.length} ${t('questions')}`)+weak.map(({q})=>{
    const c=correctOpt(q); const ans=c?(c.image?'🖼':(c[S.lang]||c.rw||'')):'';
    return `<div class="sheet-q"><div class="sq-stem">${loc(q.stem)}</div>
      <div class="sq-ans">✓ ${ans}</div>${loc(q.explanation)?`<div class="sq-exp">${loc(q.explanation)}</div>`:''}</div>`;}).join('')+`</div>`;
}
function glossarySheet(){
  const title=loc({rw:"Amagambo y'itegeko",en:'Road-code glossary',fr:'Glossaire du code'});
  return sheetHead(title, `${DB.glossary.length} ${t('terms')}`)+
    DB.glossary.map(g=>`<div class="sheet-term"><b>${loc(g.term)}</b> — <span>${loc(g.definition)}</span></div>`).join('')+`</div>`;
}
window.printSheet=function(kind,arg){
  if(kind==='signs') printHtml(signsSheet(arg));
  else if(kind==='weak') printHtml(weakQuestionsSheet());
  else if(kind==='glossary') printHtml(glossarySheet());
};
VIEWS.revision = function(){
  const fams=[...new Set(DB.signs.map(s=>s.family))];
  const card=(icon,title,desc,btns,art)=>`<div class="card rv"><div class="rv-art" aria-hidden="true">${art}</div><h2>${title}</h2><p class="muted">${desc}</p><div class="row">${btns}</div></div>`;
  view().innerHTML=`
    <p class="muted" style="margin-bottom:16px">${loc({rw:'Sohora impapuro (🖨) uzige nta mudasobwa, cyangwa uzihe abanyeshuri.',en:'Print sheets to study away from the computer, or hand them to a class.',fr:'Imprimez des fiches pour réviser sans ordinateur, ou à distribuer en classe.'})}</p>
<div class="rv-grid">    ${card('🚸', loc({rw:"Ibyapa byose",en:'All road signs',fr:'Tous les panneaux'}),
        loc({rw:`Impapuro z'ibyapa ${DB.signs.length} n'icyo bisobanura.`,en:`A cheat-sheet of all ${DB.signs.length} signs and their meanings.`,fr:`Fiche des ${DB.signs.length} panneaux et leur sens.`}),
        `<button class="btn accent" ${act('printSheet','signs')}>🖨 ${loc({rw:'Sohora byose',en:'Print all',fr:'Tout imprimer'})}</button>`+
        `<select id="revFam" aria-label="${loc({rw:'Umuryango w\'ibyapa',en:'Sign family',fr:'Famille de panneaux'})}" class="btn ghost" style="padding:8px">${['',...fams].map(f=>`<option value="${f}">${f?loc(DB.signs.find(s=>s.family===f).familyLabel):loc({rw:'…cyangwa umuryango',en:'…or by family',fr:'…ou par famille'})}</option>`).join('')}</select>`+
        `<button class="btn ghost" ${act('printFamily')}>🖨 ${loc({rw:'Umuryango',en:'Family',fr:'Famille'})}</button>`, `<div class="rv-signs">${DB.signs.filter(s=>s.assetId).slice(0,8).map(s=>signImg(s)).join('')}</div>`)}
    ${card('🎯', loc({rw:'Ibibazo ukwiye kongera',en:'My weak questions',fr:'Mes questions faibles'}),
        loc({rw:'Ibibazo wibeshyeho, hamwe n\'igisubizo nyacyo n\'ibisobanuro.',en:'The questions you got wrong, with the correct answer and explanation.',fr:'Vos erreurs, avec la bonne réponse et l\'explication.'}),
        `<button class="btn accent" ${act('printSheet','weak')}>🖨 ${loc({rw:'Sohora',en:'Print',fr:'Imprimer'})}</button>`, `<div class="rv-q"><i></i><span>A</span><span class="on">B ✓</span><span>C</span></div>`)}
    ${card('📖', loc({rw:"Amagambo y'itegeko",en:'Glossary',fr:'Glossaire'}),
        loc({rw:`Ibisobanuro by'amagambo ${DB.glossary.length}.`,en:`Definitions of all ${DB.glossary.length} terms.`,fr:`Définitions des ${DB.glossary.length} termes.`}),
        `<button class="btn accent" ${act('printSheet','glossary')}>🖨 ${loc({rw:'Sohora',en:'Print',fr:'Imprimer'})}</button>`, `<div class="rv-g">${DB.glossary.slice(0,3).map(g=>`<b>${loc(g.term)}</b>`).join('')}</div>`)}</div>`;
};

// ---- TEACHER / OWNER DASHBOARD (candidate stats, reports, backup) ----
function candidateStats(phone){ return Engine.overview(S.progress[phone],DB.questions,Date.now()); }
const activeOn=s=>s.last?new Date(s.last).toLocaleDateString():'–';
// "Ready" needs two passes in the last three exams: one lucky exam is not enough.
function helpReason(s){
  if(!s.last) return loc({rw:'Ntaratangira',en:'Has not started',fr:'N’a pas commencé'});
  if(s.quiet) return loc({rw:'Amaze iminsi 14 atiga',en:'No practice for 14 days',fr:'Aucun exercice depuis 14 jours'});
  if(s.weak[0]) return loc({rw:'Agira intege nke mu isomo',en:'Weak topic',fr:'Point faible'})+': '+catLabel(s.weak[0].cat)+' '+Math.round(s.weak[0].acc*100)+'%';
  if(!s.exams) return loc({rw:'Ntarakora ikizamini',en:'No exam yet',fr:'Aucun examen'});
  return '';
}
function classWeak(){                                    // topics that several learners find hard, from questions they really answered
  const by={}; S.accounts.forEach(a=>Engine.topics(DB.questions,(S.progress[a.phone]||{}).qstats||{}).forEach(r=>{ if(r.seen<4) return; const x=by[r.cat]=by[r.cat]||{cat:r.cat,n:0,low:0,right:0,asked:0}; x.n++; if(r.acc<.7) x.low++; x.right+=r.right; x.asked+=r.asked; }));
  return Object.values(by).filter(x=>x.low).sort((a,b)=>b.low-a.low||a.right/a.asked-b.right/b.asked);
}
function classWeakHtml(){
  const w=classWeak(); if(!w.length) return '';
  return `<div class="card db-w"><b>${loc({rw:'Ibyo ishuri ryose rikwiye gusubiramo',en:'What the class should review',fr:'À revoir avec la classe'})}</b><ul>${w.slice(0,4).map(x=>`<li>${catLabel(x.cat)}: ${loc({rw:`abakandida ${x.low} kuri ${x.n} bari munsi ya 70%`,en:`${x.low} of ${x.n} learners under 70%`,fr:`${x.low} apprenants sur ${x.n} sous 70 %`})}</li>`).join('')}</ul></div>`;
}
// Instructor drill-down (#8): one candidate's trend, weak topics, and an assign-practice control.
window.candidateDetail=function(phone){
  const a=accGet(phone); if(!a) return;
  const p=S.progress[phone]||{qstats:{},history:[]};
  const hist=(p.history||[]).slice(0,8);
  const assigned=new Set((p.assignment&&p.assignment.cats)||[]);
  const weak=weakCatsFrom(p.qstats||{}, DB.questions).filter(w=>w.total>0).filter((w,i)=>i<6||assigned.has(w.cat));   // a topic already given always shows, so saving keeps it
  const trend=hist.length? hist.map(h=>`<span class="pill ${h.passed?'pass':'fail'}" style="font-size:11px">${h.pct}%</span>`).reverse().join(' ') : `<span class="muted">${t('no_history')}</span>`;
  const weakRows=weak.map(w=>{const g=w.seen?Math.round(w.acc*100):0;const col=w.seen&&g>=70?'var(--green,#1B7A3D)':'var(--red)';
    return `<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:8px">
      <div style="flex:1"><div style="font-size:13px">${chipIcon(w.cat)}${catLabel(w.cat)} <span class="muted">${w.seen?g+'%':loc({rw:'ntibarakoze',en:'not practised',fr:'non pratiqué'})}</span></div>
        <div class="q-progress"><div style="width:${g}%;background:${col}"></div></div></div>
      <label class="row" style="gap:6px;font-size:12px;margin-left:12px;cursor:pointer"><input type="checkbox" class="asgChk" value="${w.cat}" ${assigned.has(w.cat)?'checked':''}/> ${loc({rw:'Umwitozo',en:'Assign',fr:'Assigner'})}</label>
    </div>`;}).join('');
  const given=new Set((p.assignment&&p.assignment.sims)||[]);
  const simRows=(list=SimView.data()||[])=>list.map(x=>{ const r=(p.sims||{})[x.id], ok=given.has(x.id)&&simDone(p,p.assignment,x.id);
    return `<label class="asg-s"><input type="checkbox" class="asgSim" value="${x.id}" ${given.has(x.id)?'checked':''}/><span><b>${loc(x.title)}</b><small>${ok?'✓ '+loc({rw:'yawukoze',en:'done',fr:'terminé'})+' · ':''}${r?loc({rw:/^_d_/.test(x.id)?`amanota y’imyitozo ${r.last[0]}/${r.last[1]}`:`ibyemezo bikwiye ${r.last[0]}/${r.last[1]}`,en:`${r.last[0]} of ${r.last[1]} ${/^_d_/.test(x.id)?'points (training)':'decisions right'}`,fr:/^_d_/.test(x.id)?`${r.last[0]} points sur ${r.last[1]} (entraînement)`:`${r.last[0]} bonnes décisions sur ${r.last[1]}`}):loc({rw:'ntarawukora',en:'not tried yet',fr:'pas encore essayée'})}</small></span></label>`; }).join('');
  if(!SimView.data()) SimView.load(()=>{ const b=document.getElementById('asgSims'); if(b){ b.innerHTML=simRows(); b.dataset.ready=1; } });
  if(!Academy.ready()) Academy.load(()=>{ const b=document.getElementById('asgDrive'); if(b){ b.innerHTML=simRows(Academy.list()); b.dataset.ready=1; } });
  modal(`<div style="max-width:520px">
    <h2 style="margin-bottom:2px">${esc(a.name)}</h2><div class="muted" style="font-size:12px">${esc(a.phone)}</div>
    <div style="margin:14px 0"><b style="font-size:13px">${t('history')}</b><div style="margin-top:6px">${trend}</div></div>
    <div><b style="font-size:13px">${loc({rw:'Aho adahagaze neza',en:'Weak topics',fr:'Points faibles'})}</b>
      <div style="margin-top:10px">${weakRows||`<span class="muted">-</span>`}</div></div>
    <details class="asg-d" ${[...given].some(id=>!/^_/.test(id))?'open':''}><summary>🛞 ${loc({rw:'Tanga umwitozo wo mu muhanda',en:'Assign a simulation',fr:'Assigner une simulation'})}</summary><div id="asgSims" ${SimView.data()?'data-ready="1"':''}>${simRows()}</div></details>
    <details class="asg-d" ${[...given].some(id=>Play.title(id))?'open':''}><summary>🧩 ${loc({rw:'Tanga igikorwa cyo muri "Kina wige"',en:'Assign an activity',fr:'Assigner une activité'})}</summary><div id="asgPlays">${simRows(Play.shown().map(g=>({id:Play.key(g),title:Play.title(Play.key(g))})))}</div></details>
    <details class="asg-d" ${[...given].some(id=>/^_d_/.test(id))?'open':''}><summary>🚙 ${loc({rw:'Tanga umwitozo wo gutwara',en:'Assign a driving exercise or test',fr:'Assigner un exercice ou un test de conduite'})}</summary><div id="asgDrive" ${Academy.ready()?'data-ready="1"':''}>${simRows(Academy.list())}</div></details>
    <div class="field" style="margin-top:10px"><label>${loc({rw:'Ubutumwa (si ngombwa)',en:'Note (optional)',fr:'Note (facultatif)'})}</label>
      <input id="asgNote" value="${esc((p.assignment&&p.assignment.note)||'')}" placeholder="${loc({rw:'urugero: witoze ibyapa mbere y\'ejo',en:'e.g. focus on signs before Friday',fr:'ex : réviser les panneaux'})}"/></div>
    <div class="row" style="margin-top:16px;justify-content:flex-end">
      <button class="btn ghost" ${act('closeModal')}>${t('cancel')||loc({rw:'Reka',en:'Cancel',fr:'Annuler'})}</button>
      <button class="btn ghost" ${act('printCandidate',phone)}>🖨 ${loc({rw:'Raporo',en:'Report',fr:'Rapport'})}</button>
      <button class="btn accent" ${act('assignDrill',phone)}>✓ ${loc({rw:'Emeza umwitozo',en:'Save assignment',fr:'Enregistrer'})}</button>
    </div></div>`);
};
window.assignDrill=function(phone){
  const cats=[...document.querySelectorAll('.asgChk:checked')].map(c=>c.value);
  const note=(document.getElementById('asgNote').value||'').trim();
  const p=S.progress[phone]||(S.progress[phone]={qstats:{},history:[]});
  const old=p.assignment||{}, box=document.getElementById('asgSims');
  const sims=box&&box.dataset.ready?[...box.querySelectorAll('.asgSim:checked')].map(c=>c.value):(old.sims||[]).filter(x=>!/^_/.test(x));   // the list may not have loaded: keep what was given
  sims.push(...[...document.querySelectorAll('#asgPlays .asgSim:checked')].map(c=>c.value));
  const dv=document.getElementById('asgDrive'); sims.push(...(dv&&dv.dataset.ready?[...dv.querySelectorAll('.asgSim:checked')].map(c=>c.value):(old.sims||[]).filter(x=>/^_d_/.test(x))));
  const any=cats.length||sims.length, same=any&&old.date&&String(cats.slice().sort())===String((old.cats||[]).slice().sort())&&String(sims.slice().sort())===String((old.sims||[]).slice().sort());
  if(any) p.assignment={cats,sims,note,date:same?old.date:Date.now(),by:(S.owner&&S.owner.name)||'Teacher'};   // changing only the note keeps what is already done
  else delete p.assignment;
  persist(); closeModal(); toast(any?loc({rw:'✓ Umwitozo watanzwe',en:'✓ Drill assigned',fr:'✓ Exercice assigné'}):loc({rw:'Umwitozo wakuweho',en:'Assignment cleared',fr:'Exercice retiré'})); go('dashboard');
};
const DASH={q:'',show:'all',sort:'last'};
function dashList(){
  const key={last:x=>-(x.s.last||0),name:x=>x.a.name.toLowerCase(),best:x=>-x.s.best,low:x=>x.s.avg}[DASH.sort];
  return S.accounts.map(a=>({a, s:candidateStats(a.phone)})).filter(({a,s})=>{
    if(DASH.q&&!(a.name+' '+a.phone).toLowerCase().includes(DASH.q.toLowerCase())) return false;
    return DASH.show==='ready'?s.ready:DASH.show==='not'?!s.ready:DASH.show==='quiet'?s.quiet:DASH.show==='help'?!!helpReason(s):true;
  }).sort((x,y)=>{ const p=key(x), q=key(y); return p<q?-1:p>q?1:0; });
}
function classReport(){
  const list=dashList();
  return sheetHead(loc({rw:"Raporo y'abakandida",en:'Class report',fr:'Rapport de classe'}),`${list.length} ${t('candidates').toLowerCase()}`)+
    `<table class="sheet-table"><thead><tr><th>${t('name')}</th><th>${t('phone')}</th><th>${t('exams_taken')}</th><th>${t('best_score')}</th><th>${t('avg_score')}</th><th>${loc({rw:'Ibibazo azi neza',en:'Questions known',fr:'Questions acquises'})}</th><th>${loc({rw:'Icyo gukora',en:'Needs attention',fr:'À suivre'})}</th><th>${t('last_active')}</th><th></th></tr></thead><tbody>
    ${list.map(({a,s})=>`<tr><td>${esc(a.name)}</td><td>${esc(a.phone)}</td><td>${s.exams}</td><td>${s.best}%</td><td>${s.avg}%</td><td>${s.known}/${s.total}</td><td>${helpReason(s)||'-'}</td><td>${activeOn(s)}</td><td>${s.ready?t('exam_ready'):t('not_ready')}</td></tr>`).join('')}</tbody></table></div>`;
}
function candidateReport(phone){
  const a=accGet(phone), p=S.progress[phone]||{qstats:{},history:[]}, s=candidateStats(phone);
  return sheetHead(esc(a.name),a.phone)+`<p>${t('exams_taken')}: <b>${s.exams}</b> · ${t('best_score')}: <b>${s.best}%</b> · ${t('avg_score')}: <b>${s.avg}%</b> · ${s.ready?t('exam_ready'):t('not_ready')}</p>
    <p>${loc({rw:'Ibibazo azi neza',en:'Questions known',fr:'Questions acquises'})}: <b>${s.known}/${s.total}</b> · ${loc({rw:'Ibibazo by’iminsi 7 ishize',en:'Questions in the last 7 days',fr:'Questions des 7 derniers jours'})}: <b>${s.week}</b> · ${loc({rw:'Imyitozo yo mu muhanda',en:'Road simulations',fr:'Simulations'})}: <b>${s.sims}</b> · ${t('last_active')}: <b>${activeOn(s)}</b></p>${helpReason(s)?`<p><b>${loc({rw:'Icyo gukora',en:'Needs attention',fr:'À suivre'})}:</b> ${helpReason(s)}</p>`:''}
    <p class="muted">${loc({rw:'“Yiteguye” bivuga ko yatsinze ibizamini 2 muri 3 biheruka hano. Si icyemezo cya Leta.',en:'“Ready” means 2 passes in the last 3 exams in this app. It is not an official result.',fr:'« Prêt » : 2 réussites aux 3 derniers examens ici. Ce n’est pas un résultat officiel.'})}</p>
    <h2 class="sheet-h2">${loc({rw:'Uko ahagaze mu masomo',en:'Results by topic',fr:'Résultats par thème'})}</h2>
    <table class="sheet-table"><tbody>${weakCatsFrom(p.qstats||{},DB.questions).map(w=>`<tr><td>${catLabel(w.cat)}</td><td>${w.seen?Math.round(w.acc*100)+'%':loc({rw:'ntibarakoze',en:'not practised',fr:'non pratiqué'})}</td></tr>`).join('')}</tbody></table>
    <h2 class="sheet-h2">${t('history')}</h2>
    <table class="sheet-table"><tbody>${(p.history||[]).slice(0,20).map(h=>`<tr><td>${new Date(h.date).toLocaleDateString()}</td><td>${h.score}/${h.total}</td><td>${h.passed?t('passed'):t('failed')}</td></tr>`).join('')||`<tr><td>${t('no_history')}</td></tr>`}</tbody></table></div>`;
}
ACTIONS.printCandidate=function(phone){ closeModal(); printHtml(candidateReport(phone)); };
VIEWS.dashboard = function(){
  if(!isOwner()){ return go('home'); }
  const total=S.accounts.length;
  const drawRows=()=>{ const cands=dashList(); document.getElementById('dbRows').innerHTML = !total?emptyState({ic:'👤',h:t('no_candidates')}):!cands.length?`<div class="empty">${loc({rw:'Nta mukandida ubonetse.',en:'No candidate matches.',fr:'Aucun candidat.'})}</div>`: cands.map(({a,s})=>{
    const pr=S.progress[a.phone]||{}, g=pr.assignment, gs=(g&&g.sims)||[], assigned=g&&(g.cats||[]).length+gs.length, gd=gs.filter(id=>simDone(pr,g,id)).length;
    return `
    <div class="card db-r" ${actBox('candidateDetail',a.phone)}>
      <div class="db-n"><span class="av" aria-hidden="true">${esc(initials(a.name))}</span>
        <div class="who"><b>${esc(a.name)}</b><small>${esc(a.phone)}</small>${assigned?` <span class="pill" style="background:var(--gold,#E0A500);color:#3a2a00">👩‍🏫 ${loc({rw:'yahawe umwitozo',en:'assigned',fr:'assigné'})}${gs.length?` · 🛞 ${gd}/${gs.length}`:''}</span>`:''}</div>
        <span class="pill ${s.ready?'pass':'fail'}">${s.ready?t('exam_ready'):t('not_ready')}</span>
      </div>${helpReason(s)?`<p class="db-why">⚠ ${helpReason(s)}</p>`:''}
      <dl class="db-d"><div><dt>${t('exams_taken')}</dt><dd>${s.exams}</dd></div><div><dt>${t('best_score')}</dt><dd>${s.best}%</dd></div><div><dt>${t('avg_score')}</dt><dd>${s.avg}%</dd></div><div><dt>${loc({rw:'Ibibazo azi neza',en:'Questions known',fr:'Questions acquises'})}</dt><dd>${s.known}/${s.total}</dd></div><div><dt>${loc({rw:'Iyi minsi 7',en:'Last 7 days',fr:'7 derniers jours'})}</dt><dd>${s.week}</dd></div><div><dt>${loc({rw:'Umuhanda w’imyitozo',en:'Simulations',fr:'Simulations'})}</dt><dd>${s.sims}</dd></div><div><dt>${t('last_active')}</dt><dd>${activeOn(s)}</dd></div></dl>
    </div>`;}).join(''); };
  const all=S.accounts.map(a=>candidateStats(a.phone)), took=all.filter(s=>s.exams), sum=[[total,t('candidates')],[all.filter(s=>s.ready).length,t('exam_ready')],[total-took.length,loc({rw:'Batarakora ikizamini',en:'No exam yet',fr:'Aucun examen'})],[took.length?Math.round(took.reduce((a,s)=>a+s.avg,0)/took.length)+'%':'–',t('avg_score')]];
  view().innerHTML=`
    ${total?`<div class="grid stat-tiles">${sum.map(([n,l])=>`<div class="stat"><div class="n">${n}</div><div class="l">${l}</div></div>`).join('')}</div>`:''}
    ${classWeakHtml()}
    <div class="db-h">
      <h2 class="section-title">${t('candidates')} (${total})</h2>
      <div class="row"><button class="btn ghost sm" id="dbPrint">🖨 ${loc({rw:'Raporo',en:'Report',fr:'Rapport'})}</button><button class="btn ghost sm" id="dbCsv">📄 ${t('export_csv')}</button>
        <button class="btn ghost sm" id="dbBackup">💾 ${t('backup')}</button>
        <button class="btn ghost sm" id="dbRestore">↺ ${t('restore')}</button>
        <button class="btn ghost sm" id="dbUndo" style="display:none">↶ ${loc({rw:'Subiza uko byari',en:'Undo restore',fr:'Annuler la restauration'})}</button></div>
    </div>
    <div class="pr-pick"><label>${loc({rw:'Shakisha',en:'Search',fr:'Rechercher'})}<input id="dbQ" type="search" value="${esc(DASH.q)}"/></label>
      <label>${loc({rw:'Erekana',en:'Show',fr:'Afficher'})}<select id="dbShow">${[['all',{rw:'Bose',en:'Everyone',fr:'Tous'}],['ready',{rw:'Biteguye',en:'Ready',fr:'Prêts'}],['not',{rw:'Batariteguye',en:'Not ready',fr:'Pas prêts'}],['quiet',{rw:'Bamaze iminsi 14 batiga',en:'No practice in 14 days',fr:'Aucun exercice en 14 jours'}],['help',{rw:'Bakeneye ubufasha',en:'Need help',fr:'À aider'}]].map(([k,l])=>`<option value="${k}" ${DASH.show===k?'selected':''}>${loc(l)}</option>`).join('')}</select></label>
      <label>${loc({rw:'Tondeka',en:'Sort by',fr:'Trier par'})}<select id="dbSort">${[['last',{rw:'Baherutse gukora',en:'Last active',fr:'Dernière activité'}],['name',{rw:'Izina',en:'Name',fr:'Nom'}],['best',{rw:'Amanota menshi',en:'Best score',fr:'Meilleur score'}],['low',{rw:'Bakeneye ubufasha',en:'Need help first',fr:'À aider en premier'}]].map(([k,l])=>`<option value="${k}" ${DASH.sort===k?'selected':''}>${loc(l)}</option>`).join('')}</select></label></div>
    <div id="dbRows"></div>
    ${Guide.reports()}`;
  drawRows();
  document.getElementById('dbQ').oninput=e=>{ DASH.q=e.target.value; drawRows(); };
  document.getElementById('dbShow').onchange=e=>{ DASH.show=e.target.value; drawRows(); };
  document.getElementById('dbSort').onchange=e=>{ DASH.sort=e.target.value; drawRows(); };
  document.getElementById('dbPrint').onclick=()=>printHtml(classReport());
  document.getElementById('dbCsv').onclick=exportCandidatesCsv;
  document.getElementById('dbBackup').onclick=backupData;
  document.getElementById('dbRestore').onclick=restoreData;
  Promise.resolve(window.api.getUndo&&window.api.getUndo()).then(u=>{ const b=document.getElementById('dbUndo'); if(u&&b){ b.style.display=''; b.onclick=undoRestore; } });
};
function csvCell(v){ v=String(v==null?'':v); if(/^[=+\-@\t\r]/.test(v)&&!/^-?\d+(\.\d+)?$/.test(v)) v="'"+v; return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v; }
async function exportCandidatesCsv(){
  const head=['Name','Phone','Exams','Best %','Average %','Questions seen','Exam-ready','Last active'];
  const lines=[head.join(',')];
  for(const a of S.accounts){ const s=candidateStats(a.phone);
    lines.push([a.name,a.phone,s.exams,s.best,s.avg,s.seen,s.ready?'Yes':'No',s.last?new Date(s.last).toISOString().slice(0,10):''].map(csvCell).join(',')); }
  const r=await window.api.saveText({ defaultName:(S.school.name||'school').replace(/\W+/g,'_')+'_candidates.csv', content:'﻿'+lines.join('\r\n'), filters:[{name:'CSV',extensions:['csv']}] });
  if(r&&r.ok) toast('✓ CSV');
}
// A backup holds names, phones and progress, but no PINs.
async function backupData(){
  const payload={ format:'amategeko-backup-v2', date:Date.now(), counts:{ accounts:S.accounts.length },
    school:S.school, accounts:S.accounts.map(a=>({ phone:a.phone, name:a.name, createdAt:a.createdAt })), progress:S.progress, reports:S.reports };
  const r=await window.api.saveText({ defaultName:(S.school.name||'school').replace(/\W+/g,'_')+'_backup.json', content:JSON.stringify(payload), filters:[{name:'JSON',extensions:['json']}] });
  if(r&&r.ok) toast('✓ '+t('backup_done'));
}
async function restoreData(){
  const r=await window.api.openText({ filters:[{name:'JSON',extensions:['json']}] });
  if(!r||!r.ok) return;
  const c=Engine.checkBackup(r.content);
  if(!c.ok) return toast('⚠ '+t('restore_bad')+'. '+loc({rw:'Nta cyahindutse.',en:'Nothing was changed.',fr:'Rien n\'a été modifié.'}));
  const d=c.data, when=d.date?new Date(d.date).toLocaleDateString():'?';
  if(!await ask(loc({rw:`Garura abakandida ${d.accounts.length} bo muri backup yo ku wa ${when}? Abakandida ${S.accounts.length} bariho ubu barasimburwa. Ushobora kubisubiza uko byari.`,
    en:`Restore ${d.accounts.length} candidate(s) from the backup of ${when}? They replace the ${S.accounts.length} here now. You can undo this afterwards.`,
    fr:`Restaurer ${d.accounts.length} candidat(s) de la sauvegarde du ${when} ? Ils remplacent les ${S.accounts.length} actuels. Vous pourrez annuler.`}))) return;
  // keep a copy of what is here now; without room for it, stop
  const undo={ date:Date.now(), school:S.school, accounts:S.accounts, progress:S.progress, reports:S.reports };
  if(await window.api.setUndo(undo)===false) return toast('⚠ '+loc({rw:'Nta mwanya wo kubika kopi. Nta cyahindutse.',en:'No room to keep an undo copy. Nothing was changed.',fr:'Pas de place pour une copie. Rien n\'a été modifié.'}));
  const here=new Map(S.accounts.map(a=>[a.phone,a]));
  S.accounts=d.accounts.map(a=>{ const h=here.get(a.phone); return h&&h.pinHash?Object.assign({},h,{name:a.name}):Object.assign({},a,{needsPin:true}); });   // people already here keep their PIN
  S.school=d.school.name?d.school:S.school; S.progress=d.progress; S.reports=d.reports;
  await persist(); toast('✓ '+t('restore_done')); updateCandidateChip(); go('dashboard');
}
async function undoRestore(){
  const u=await window.api.getUndo(); if(!u) return;
  if(!await ask(loc({rw:'Subiza amakuru uko yari mbere yo kugarura backup?',en:'Put the data back as it was before the restore?',fr:'Remettre les données d\'avant la restauration ?'}))) return;
  S.school=u.school; S.accounts=u.accounts; S.progress=u.progress; S.reports=u.reports;
  await persist(); await window.api.setUndo(null); updateCandidateChip(); toast('✓'); go('dashboard');
}

// ---- SETTINGS ----
VIEWS.settings = function(){
  view().innerHTML=`<div class="st"><div class="card">
    <div class="st-me"><span class="av" aria-hidden="true">${esc(initials(S.name))}</span><div><b>${esc(S.name||'')}</b><small>${esc(isOwner()?S.school.name:S.currentPhone||'')}</small></div></div>
    <b>${t('my_details')}${isOwner()?` <span style="background:var(--gold);color:#3a2a00;font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;margin-left:6px">${t('owner_badge')}</span>`:''}</b>
    <div class="field" style="margin-top:10px"><label>${t('name')}</label><input id="stName" value="${esc(S.name||'')}"/></div>
    ${isOwner()?'':`<div class="field"><label>${t('phone')}</label><input value="${esc(S.currentPhone||'')}" disabled style="opacity:.7"/></div>`}
    <div class="row" style="margin-bottom:14px">
      <button class="btn ghost sm" id="stPin">🔑 ${t('change_pin')}</button>
      <button class="btn ghost sm" id="stLogout">${t('logout')} →</button>
    </div>
    <div class="field"><label>${t('language')}</label>
      <select id="stLang">${['rw','en','fr'].map(l=>`<option value="${l}" ${S.lang===l?'selected':''}>${{rw:'Kinyarwanda',en:'English',fr:'Français'}[l]}</option>`).join('')}</select></div>
    <div class="field"><label>${t('theme')}</label>
      <select id="stTheme"><option value="light" ${S.theme==='light'?'selected':''}>${loc({rw:'Urumuri',en:'Light',fr:'Clair'})}</option><option value="dark" ${S.theme==='dark'?'selected':''}>${loc({rw:'Umwijima',en:'Dark',fr:'Sombre'})}</option></select></div>
    <div class="field"><label>${t('font_size')}</label>
      <div class="row"><button class="btn ghost sm" id="fsDown">A−</button>
        <span id="fsVal" style="min-width:56px;text-align:center;font-weight:700">${Math.round((S.textScale||1)*100)}%</span>
        <button class="btn ghost sm" id="fsUp">A+</button></div></div>
    <div class="field"><label>${t('voice')}</label><button type="button" class="btn ghost wide" ${act('go','voice')}>🔊 ${loc({rw:'Hitamo ijwi, umuvuduko n\'ingano',en:'Choose a voice, speed and volume',fr:'Choisir la voix, la vitesse et le volume'})}</button></div>
    <div class="field"><label>${t('controls')}</label><button type="button" class="btn ghost wide" ${act('go','controls')}>${loc({rw:'Isitiyari, pedali, manete na kibodi',en:'Steering wheel, pedals, controller and keyboard',fr:'Volant, pédales, manette et clavier'})}</button></div>
    <button class="btn wide" id="stSave">${t('save')}</button>
    <button class="btn ghost wide" id="stReset" style="margin-top:10px;color:var(--red)">🗑 ${t('reset')}</button>
  </div>
  ${isOwner()?`<div class="card">
    <b>🏫 ${t('school_info')}</b>
    <div class="field" style="margin-top:10px"><label>${t('school_name')}</label><input id="stSchool" value="${esc(S.school.name||'')}"/></div>
    <div class="field"><label>${t('location')}</label><input id="stLoc" value="${esc(S.school.location||'')}"/></div>
    <div class="field"><label>${t('contact')}</label><input id="stContact" value="${esc(S.school.contact||'')}"/></div>
    <div class="row" style="gap:16px;margin-top:6px">
      <div style="flex:1">
        <label style="display:block;font-weight:700;font-size:13px;margin-bottom:6px;color:var(--muted)">${t('school_logo')}</label>
        <div id="logoPrev" class="img-slot">${S.school.logo?`<img alt="" src="${esc(S.school.logo)}"/>`:'<span class="muted">-</span>'}</div>
        <div class="row" style="margin-top:6px"><button class="btn ghost sm" id="pickLogo">📷 ${t('upload')}</button>${S.school.logo?`<button class="btn ghost sm" id="rmLogo" style="color:var(--red)">✕</button>`:''}</div>
      </div>
      <div style="flex:1">
        <label style="display:block;font-weight:700;font-size:13px;margin-bottom:6px;color:var(--muted)">${t('school_stamp')}</label>
        <div id="stampPrev" class="img-slot">${S.school.stamp?`<img alt="" src="${esc(S.school.stamp)}"/>`:'<span class="muted">-</span>'}</div>
        <div class="row" style="margin-top:6px"><button class="btn ghost sm" id="pickStamp">📷 ${t('upload')}</button>${S.school.stamp?`<button class="btn ghost sm" id="rmStamp" style="color:var(--red)">✕</button>`:''}</div>
      </div>
    </div>
    <button class="btn ghost wide" id="stSchoolSave" style="margin-top:12px">${t('save')} 🏫</button>
  </div>
  <div class="card" style="${window.AMG_PLATFORM==='web'?'display:none':''}">
    <b>🔄 ${t('cu_title')}</b>
    <p class="muted" style="margin-top:8px;line-height:1.5" id="cuStatus">${CONTENT_VERSION>0?loc({rw:`Ivugurura ririho: verisiyo ${CONTENT_VERSION}`,en:`Update installed: version ${CONTENT_VERSION}`,fr:`Mise à jour installée : version ${CONTENT_VERSION}`}):t('cu_none')}</p>
    <div class="row" style="margin-top:10px">
      <button class="btn ghost" id="cuImport" style="flex:1">⬆ ${t('cu_import')}</button>
      ${CONTENT_VERSION>0?`<button class="btn ghost" id="cuRemove" style="flex:1;color:var(--red)">🗑 ${t('cu_remove')}</button>`:''}
    </div>
  </div>`:`<div class="card">
    <b>🏫 ${esc(S.school.name||'')}</b>
    <div class="muted" style="margin-top:6px;font-size:13px">${esc([S.school.location,S.school.contact].filter(Boolean).join(' · '))}</div>
    <p class="muted" style="font-size:12px;margin-top:10px">${loc({rw:"Amakuru y'ishuri ahindurwa n'umwarimu/nyir'ishuri gusa.",en:'Only the school owner/teacher can edit school details.',fr:"Seul le propriétaire/enseignant peut modifier l'école."})}</p>
  </div>`}
  ${(!isOwner()&&window.Cloud)?Cloud.settingsCard():''}
  ${window.Offline&&Offline.available?`<div class="card">
    <b>📥 ${loc({rw:'Gukoresha nta interineti',en:'Use without internet',fr:'Utiliser hors connexion'})}</b>
    <p class="muted" style="margin:8px 0;line-height:1.5">${loc({rw:'Ibibazo birabitswe. Kanda hano ubike n\'amashusho n\'inyandiko zose (hafi MB 28).',en:'Questions are already saved. Tap to also save every picture and document (about 28 MB).',fr:'Les questions sont déjà enregistrées. Touchez pour garder aussi toutes les images et documents (environ 28 Mo).'})}</p>
    <button class="btn ghost" id="stOffline">${loc({rw:'Bika byose',en:'Save everything',fr:'Tout enregistrer'})}</button> <span class="muted" id="stOffMsg" role="status"></span></div>`:''}
  <div class="card">
    <b>Amategeko y'Umuhanda</b> <span class="muted">${window.AMG_BUILD||''}</span>
    <p class="muted" style="margin-top:8px;line-height:1.6">${loc({rw:"Porogaramu yo kwitegura ikizamini cy'uruhushya rw'agateganyo. Umaze kuyifungura rimwe ufite interineti, ishobora gukora nta yo. Amakuru yawe abikwa kuri iki gikoresho; ajya kuri interineti ari uko winjiye kuri konti.",en:"Provisional driving-licence theory practice. After one visit with internet, it also opens without it. Your data stays on this device unless you sign in to a cloud account.",fr:"Préparation à l'examen théorique du permis provisoire. Après une première visite en ligne, elle s'ouvre aussi hors connexion. Vos données restent sur cet appareil, sauf si vous vous connectez au compte en ligne."})}</p>
    <div class="muted" style="margin-top:10px;font-size:13px">Jean Paul Ingabire · Kigali<br>
      <a href="tel:+250786880880" style="color:var(--blue-500)">+250 786 880 880</a> ·
      <a href="mailto:eribangi@gmail.com" style="color:var(--blue-500)">eribangi@gmail.com</a></div>
    <p class="muted" style="font-size:12px;margin-top:10px">Icons: Lucide (ISC). Kinyarwanda voices: Kinya-Flex-TTS by C4IR Rwanda and KiNLP (CC BY 4.0). Photos: Faustin T, Payam Moin Afshari, Jean Claude Akarikumutima (Unsplash). Signs: Vienna Convention (1968). Pass mark 12/20 (theory).</p>
  </div>
  <div class="card">
    <b>📖 ${loc({rw:'Ubufasha',en:'Help',fr:'Aide'})}</b>
    <p class="muted" style="margin:8px 0 12px">${loc({rw:'Ongera urebe uko porogaramu ikora mu ntambwe enye.',en:'See again how the app works, in four short steps.',fr:"Revoyez le fonctionnement de l'application en quatre étapes."})}</p>
    <button class="btn ghost" ${act('go','status')}>🔎 ${t('status')}</button>
    <button class="btn ghost" ${act('report','app','')}>⚠ ${loc({rw:'Menyesha ikibazo',en:'Report a problem',fr:'Signaler un problème'})}</button>
    <button class="btn ghost" ${act('replayIntro')}>${loc({rw:'Reba uko porogaramu ikora',en:'See how the app works',fr:"Voir comment fonctionne l'application"})}</button>
  </div></div>`;
  document.getElementById('stSave').onclick=()=>{
    S.name=document.getElementById('stName').value.trim()||S.name;
    if(isOwner()){ if(S.owner) S.owner.name=S.name; }
    else { const acc=accGet(S.currentPhone); if(acc) acc.name=S.name; }   // rename the account
    S.lang=document.getElementById('stLang').value; S.theme=document.getElementById('stTheme').value;
    applyTheme(); buildLang(); buildNav(); updateCandidateChip(); persist(); toast('✓ '+t('save')); go('settings');
  };
  const fsSet=(d)=>{ S.textScale=Math.max(0.85,Math.min(1.4,Math.round(((S.textScale||1)+d)*100)/100)); applyTextScale(); document.getElementById('fsVal').textContent=Math.round(S.textScale*100)+'%'; persist(); };
  document.getElementById('fsUp').onclick=()=>fsSet(0.1);
  document.getElementById('fsDown').onclick=()=>fsSet(-0.1);
  const sss=document.getElementById('stSchoolSave');
  if(sss) sss.onclick=()=>{
    S.school.name=document.getElementById('stSchool').value.trim()||S.school.name;
    S.school.location=document.getElementById('stLoc').value.trim();
    S.school.contact=document.getElementById('stContact').value.trim();
    persist(); updateCandidateChip(); toast('✓ '+t('save'));
  };
  async function pickInto(which){
    const r=await window.api.pickImage();
    if(!r||!r.dataUrl){ if(r&&r.error==='too_big') toast('⚠ '+loc({rw:'Ishusho iraremereye',en:'Image too large',fr:'Image trop grande'})); return; }
    S.school[which]=await downscaleImage(r.dataUrl, 320);
    await persist(); go('settings');
  }
  const pl=document.getElementById('pickLogo'); if(pl) pl.onclick=()=>pickInto('logo');
  const ps=document.getElementById('pickStamp'); if(ps) ps.onclick=()=>pickInto('stamp');
  const rl=document.getElementById('rmLogo'); if(rl) rl.onclick=()=>{ S.school.logo=null; persist(); go('settings'); };
  const rs=document.getElementById('rmStamp'); if(rs) rs.onclick=()=>{ S.school.stamp=null; persist(); go('settings'); };
  if(!isOwner()&&window.Cloud) Cloud.bindCard();
  const so=document.getElementById('stOffline'); if(so) so.onclick=()=>{ const m=document.getElementById('stOffMsg'); so.disabled=true;
    Offline.saveAll((d,n)=>{ m.textContent=`${d}/${n}`; }).then(bad=>{ so.disabled=false; m.textContent=bad?'⚠ '+loc({rw:`Hasigaye ${bad}. Ongera ugerageze.`,en:`${bad} could not be saved. Try again.`,fr:`${bad} non enregistrés. Réessayez.`}):'✓ '+loc({rw:'Byose birabitswe',en:'Everything is saved',fr:'Tout est enregistré'}); })
      .catch(()=>{ so.disabled=false; m.textContent='⚠ '+loc({rw:'Reba interineti',en:'Check your connection',fr:'Vérifiez la connexion'}); }); };
  document.getElementById('stLogout').onclick=logout;
  document.getElementById('stPin').onclick=()=>{
    modal(`<h2>${t('change_pin')} 🔑</h2>
      <div class="field"><label>${t('old_pin')}</label><input id="cpOld" type="password" inputmode="numeric" maxlength="8"/></div>
      <div class="field"><label>${t('new_pin')}</label><input id="cpNew" type="password" inputmode="numeric" maxlength="8"/></div>
      <div class="err" id="cpErr"></div>
      <button class="btn wide" id="cpGo">${t('save')}</button>`);
    document.getElementById('cpGo').onclick=async()=>{
      const oldP=document.getElementById('cpOld').value, newP=document.getElementById('cpNew').value;
      let ok;
      if(isOwner()){ if(await ownerAuth(oldP) && validPin(newP)){ await ownerCreate(S.owner.name,newP); ok=true; } else ok=false; }
      else {
        if(!validPin(newP)) return gateErr('cpErr', t('invalid_pin'));
        // The cloud copy changes first. If it cannot, nothing changes, so the two PINs never differ.
        if(window.Cloud&&Cloud.ownsPhone(S.currentPhone)){ const msg=await Cloud.changePin(oldP,newP); if(msg) return gateErr('cpErr',msg); await setPin(accGet(S.currentPhone),newP); await persist(); ok=true; }
        else ok=await accChangePin(S.currentPhone, oldP, newP);
      }
      if(ok){ closeModal(); toast('✓ '+t('save')); } else gateErr('cpErr', t('wrong_pin')+' / '+t('invalid_pin'));
    };
  };
  document.getElementById('stReset').onclick=async()=>{
    if(await ask(loc({rw:'Siba amateka yose n\'iterambere by\'uyu mukandida?',en:'Erase this candidate\'s progress and history?',fr:'Effacer la progression de ce candidat ?'}))){
      const sp=sess(); sp.resetAt=Date.now(); delete sp.daily; delete sp.marks; delete sp.cards; delete sp.sims; S.qstats={}; S.history=[]; saveProgress(); toast('✓'); go('home');
    }
  };
  const cuImp=document.getElementById('cuImport');
  if(cuImp) cuImp.onclick=async()=>{
    const r=await window.api.importContentUpdate();
    if(r&&r.ok){ CONTENT_BUNDLE=await window.api.loadContentUpdate(); applyContent();
      toast(loc({rw:`Ivugurura ryinjijwe (verisiyo ${r.version})`,en:`Update installed (version ${r.version})`,fr:`Mise à jour installée (v${r.version})`})); go('settings'); }
    else if(r&&!r.canceled){ toast('⚠ '+(r.error||loc({rw:'Ivugurura ntiryemewe',en:'Update rejected',fr:'Mise à jour refusée'}))); }
  };
  const cuRm=document.getElementById('cuRemove');
  if(cuRm) cuRm.onclick=async()=>{ await window.api.clearContentUpdate(); CONTENT_BUNDLE=null; applyContent(); toast('✓ '+t('cu_removed')); go('settings'); };
};

Object.assign(ACTIONS,{ go, speak, closeModal, signDetail, openLesson, pxZoom, openGazette, legGo, histDetail, printSheet, printCert, candidateDetail, assignDrill, 
  setTestDate, clearTestDate, saveTestDate, answerSOD,
  drillWeak(c){ closeModal(); drillWeak(c); },
  practiseTopic(c){ PENDING_TOPIC=c; go('practice'); },
  closeGazette(){ readerFull(false); const back=LEG&&LEG.from; LEG=null; KEEP_PR=back==='practice'; backTo(back||'legal'); }, openLaw,
  printFamily(){ printSheet('signs',document.getElementById('revFam').value); } });

// external links
document.addEventListener('click',e=>{
  const a=e.target.closest('a'); if(a&&/^(https?|mailto|tel):/.test(a.href)){ e.preventDefault(); window.api.openExternal(a.href); }
});

// ---- Keyboard support (desktop): 1-4 / A-D select, Enter next/submit, ←/→ navigate, Esc close ----
document.addEventListener('keydown',e=>{
  const modalOpen=document.getElementById('modalRoot').classList.contains('open');
  if(ASK){ if(e.key==='Escape') closeAsk(false); return; }
  if((e.key==='Enter'||e.key===' ')&&e.target.getAttribute&&e.target.getAttribute('role')==='button'&&e.target.tagName!=='BUTTON'){ e.preventDefault(); e.target.click(); return; }
  if(e.key==='Escape'){ if(modalOpen) closeModal(); else { openMenu(false); AutoMenu.close(); readerFull(false); } return; }
  const tag=(e.target.tagName||'').toLowerCase();
  if(tag==='input'||tag==='textarea'||tag==='select'||modalOpen) return;
  const click=id=>{ const el=document.getElementById(id); if(el && !el.disabled){ el.click(); return true; } return false; };
  const pickOpt=(sel)=>{ const opts=[...document.querySelectorAll(sel)]; let i=-1;
    if(/^[1-4]$/.test(e.key)) i=+e.key-1; else if(/^[a-dA-D]$/.test(e.key)) i=e.key.toLowerCase().charCodeAt(0)-97;
    if(i>=0 && opts[i]){ opts[i].click(); return true; } return false; };
  if(current==='practice'){
    if(pickOpt('#prOpts .opt')) { e.preventDefault(); return; }
    if(e.key==='Enter'||e.key==='ArrowRight'){ if(click('prNext')) e.preventDefault(); return; }
    if(e.key==='ArrowLeft'){ if(click('prPrev')) e.preventDefault(); return; }
  } else if(current==='exam' && EX && !EX.done){
    if(pickOpt('#exOpts .opt')){ e.preventDefault(); return; }
    if(e.key==='Enter'||e.key==='ArrowRight'){ if(!click('exNext')) click('exSubmit'); e.preventDefault(); return; }
    if(e.key==='ArrowLeft'){ if(click('exPrev')) e.preventDefault(); return; }
    if(e.key==='f'||e.key==='F'){ if(click('exFlag')) e.preventDefault(); return; }
  }
});

boot();
