// HORIZON — tout le contenu réel de la maquette, vérifié dans le registre du portfolio (src/registre).
// Les « fils » des salles sont des reconstitutions animées : ils racontent le fonctionnement décrit dans le registre,
// sans données réelles. Chaque salle le dit à l'écran.
import { LIEUX, V } from './formes.js';
import { trad } from './traduction.js';

export const CONTACT = {
  email: 'johannepamegne@gmail.com',
  telephone: '+33749163792', telephoneLisible: '07 49 16 37 92',
  linkedin: 'https://www.linkedin.com/in/johanne-pamegne-2672b63b4',
  github: 'https://github.com/Johnnyrayane237',
  cv: '/media/cv-johanne-pamegne.pdf',
  whatsapp: '33749163792',
  reception: '', // l'adresse qui recevrait les messages directement (son n8n) ; vide : ils partent de l'application du visiteur
};

export const WORKFLOWS = [
  ['01-standardiste-vocal', 'Standardiste vocal IA', 'Relation client'],
  ['02-accueil-sms', 'Accueil client par SMS', 'Relation client'],
  ['03-devis-ia-relance', 'Devis IA et relance', 'Gestion'],
  ['04-zero-doublon-synchronisation', 'Zéro doublon · synchronisation', 'Données'],
  ['05-zero-doublon-controle-de-nuit', 'Zéro doublon · contrôle de nuit', 'Données'],
  ['06-aiguilleur-ia', 'Aiguilleur IA', 'Tri des e-mails'],
  ['07-aiguilleur-tour-de-controle', 'Aiguilleur · tour de contrôle', 'Tri des e-mails'],
  ['08-aiguilleur-prise-en-charge', 'Aiguilleur · prise en charge', 'Tri des e-mails'],
  ['09-aiguilleur-chien-de-garde', 'Aiguilleur · chien de garde', 'Surveillance'],
  ['10-aiguilleur-relance-urgences', 'Aiguilleur · relance des urgences', 'Tri des e-mails'],
  ['11-aiguilleur-rapport-du-lundi', 'Le rapport du lundi', 'Gestion'],
  ['12-aiguilleur-corrections', 'Aiguilleur · corrections', 'Fiabilité'],
  ['13-aiguilleur-banc-essai', 'Aiguilleur · banc d\'essai', 'Tests'],
  ['14-encaisse-2-rhonda-et-ses-agents', 'Encaisse 2 · Rhonda et ses six agents', 'Équipe d\'agents'],
  ['15-encaisse-2-controle-qualite', 'Encaisse 2 · contrôle qualité', 'Équipe d\'agents'],
  ['16-radar-rhonda-agents', 'Le Radar · Rhonda et ses agents', 'Équipe d\'agents'],
  ['17-radar-orchestrateur', 'Le Radar · orchestrateur', 'Équipe d\'agents'],
  ['18-radar-agent-publieur', 'Le Radar · agent publieur', 'Équipe d\'agents'],
  ['19-eclaireur-rhonda', 'L\'Éclaireur · Rhonda', 'Audit de sites'],
  ['20-eclaireur-pipeline', 'L\'Éclaireur · la chaîne d\'audit', 'Audit de sites'],
  ['21-eclaireur-reperage', 'L\'Éclaireur · repérage', 'Audit de sites'],
];

// les captures des projets Microsoft Power Platform (l'aile Lumen) : de vrais écrans, adresses masquées, entreprise fictive
export const CAPTURES_LUMEN = [["lumen-guichet-reponse-sourcee","Le Guichet · une réponse sourcée","Copilot Studio"],["lumen-guichet-ticket","Le Guichet · le récapitulatif avant le ticket","Copilot Studio"],["lumen-guichet-tickets-numerotes","Le Guichet · les tickets numérotés","SharePoint"],["lumen-guichet-flux","Le Guichet · le flux qui numérote","Power Automate"],["lumen-guichet-rib","Le Guichet · facture bloquée, RIB refusé","Copilot Studio"],["lumen-guichet-consignes","Le Guichet · consignes, outils et documents","Copilot Studio"]];
export const CAPTURE = (f) => WORKFLOWS.find((w) => w[0] === f) ?? CAPTURES_LUMEN.find((w) => w[0] === f);

export const SITES = [
  ['horizon', 'HORIZON', 'johanne.vorchex.tech'],
  ['marianne', 'L\'Exposé Marianne', 'expose.vorchex.tech'],
  ['tour', 'Tour de contrôle d\'Encaisse 2', 'tour.vorchex.tech'],
];

export const FILMS = [
  { f: 'plaq-30', t: 'PLAQ Chocolat', d: 'Pub 30 s · maquette personnelle, non commandée par la marque', pos: [2.3, 0.2, -3.5], ry: -0.3 },
  { f: 'meilleur-des-mondes-extrait', t: 'Le Meilleur des mondes', d: 'Court métrage, 4 min 05 · avec Donald et Yvan', pos: [1.2, 1.05, -6.6], ry: -0.1 },
  { f: 'sessile-15', t: 'Sessile', d: 'Pub 15 s · maquette personnelle, non commandée par la marque', pos: [2.6, -0.7, -9.6], ry: -0.4 },
  { f: 'radar-60', t: 'Le Radar', d: 'Film du projet, 60 s', pos: [1.0, -0.95, -12.8], ry: 0.05 },
  { f: 'millenium-btp-30', t: 'MILLENIUM BTP', d: 'Spot 30 s · apporteurs d\'affaires, réalisé pour l\'entreprise', pos: [2.5, 0.75, -15.8], ry: -0.35 },
  { f: 'lucie-film', t: 'Lucie · un appel, une action', d: 'Le standardiste vocal raconté en film', pos: [1.3, -0.4, -19.0], ry: -0.15 },
  { f: 'plaq-making-of', t: 'PLAQ · making-of', d: 'Comment la pub est construite, en code', pos: [2.4, 0.5, -22.2], ry: -0.3 },
];

const RECONSTITUTION = 'Reconstitution animée du fonctionnement réel';

// ---------------------------------------------------------------- les dix-sept plans du film
export const PLANS = [
  {
    id: 'ouverture', forme: 'sphere', chapitre: 'Ouverture', carton: 'SCÈNE 01 — L\'ORIGINE', mouvement: 'PLAN FIXE · TRAVELLING AVANT',
    lumiere: ['sphere', 'centre', 0.45],
    panneau: {
      sur: '<span class="pastille"></span>Disponible · alternance en automatisation & IA · Île-de-France',
      h1: true, titre: '<span class="l">Johanne</span><span class="l">Pamegne</span>',
      texte: 'Je construis les systèmes qui travaillent à votre place&nbsp;: <em>automatisation et IA</em>, sites web, films publicitaires.',
      trois: true,
      actions: [{ type: 'filmAuto', t: '▶ Regarder le film · 3 min' }, { type: 'recruteur', t: 'Lecture recruteur · 30 s', fantome: true }],
      defiler: true,
    },
  },
  {
    id: 'encaisse', forme: 'rhonda', chapitre: 'Rhonda et ses agents', carton: 'ACTE I — L\'AUTOMATISATION ET L\'IA', mouvement: 'ZOOM ÉCLAIR, PUIS ORBITE À 360°',
    lumiere: ['rhonda', 'rhonda', 0.55], entree: 'zoom',
    panneau: {
      sur: '01 — Équipe d\'agents · Encaisse 2', titre: 'Une cheffe d\'orchestre, six agents, <em>et un humain qui valide.</em>',
      texte: 'Rhonda confie le travail à six agents&nbsp;: l\'argent rapproché au centime, les relances, le stock avant Noël, les messages des clients, la prospection et la veille. Les calculs sont du code testé&nbsp;; rien ne part vers un client sans un clic de la fondatrice.',
      chiffres: [['134', 'tests automatiques, rejouables dans le dépôt'], ['7/7', 'au contrôle qualité de Rhonda, dont 3 pièges'], ['30 s', 'pour une journée complète de l\'agence, 0,15 $ d\'IA']],
      actions: [{ type: 'preuves', t: 'Voir les workflows n8n', liste: ['14-encaisse-2-rhonda-et-ses-agents', '15-encaisse-2-controle-qualite'] }, { type: 'lien', t: 'tour.vorchex.tech ↗', href: 'https://tour.vorchex.tech', fantome: true }],
    },
    etiquettes: [
      { n: 'rhonda', t: 'Rhonda', s: 'cheffe d\'orchestre', fort: true },
      { n: 'tresorier', t: 'Trésorier', s: 'l\'argent au centime' }, { n: 'logisticien', t: 'Logisticien', s: 'le stock avant Noël' },
      { n: 'relanceur', t: 'Relanceur', s: 'les relances graduées' }, { n: 'conseiller', t: 'Conseiller', s: 'les messages des clients' },
      { n: 'prospecteur', t: 'Prospecteur', s: 'six radars en parallèle' }, { n: 'veilleur', t: 'Veilleur', s: 'la veille du lundi' },
      { n: 'controle', t: 'Contrôle par le code', s: 'montants, dates, promesses' }, { n: 'fondatrice', t: 'La fondatrice valide', s: 'rien ne part sans son clic', fort: true },
      { n: 'declencheur', t: 'n8n · 8 h', s: 'lance la journée' }, { n: 'telegram', t: 'Telegram', s: 'le point du matin' },
    ],
    flux: [['rhonda', 'tresorier'], ['rhonda', 'logisticien'], ['rhonda', 'relanceur'], ['rhonda', 'conseiller'], ['tresorier', 'controle'], ['relanceur', 'controle'], ['conseiller', 'controle'], ['logisticien', 'controle']],
    fil: {
      titre: 'Fil de l\'agence', note: RECONSTITUTION + ' · Ambrelune est une maison fictive, aucun envoi réel',
      evenements: [
        ['declencheur', 'rhonda', '8 h 00 · n8n lance la journée de l\'agence'],
        ['rhonda', 'tresorier', 'Rhonda → Trésorier : rapprocher les virements des trois plateformes'],
        ['tresorier', 'controle', 'Trésorier : la commande Shopify SH-1055 (89 €) manque au registre'],
        ['rhonda', 'logisticien', 'Rhonda → Logisticien : rythme de vente majoré à Noël, date de rupture'],
        ['rhonda', 'relanceur', 'Rhonda → Relanceur : relance graduée des boutiques en retard'],
        ['relanceur', 'controle', 'Contrôle par le code : montants, dates et promesses revérifiés'],
        ['rhonda', 'conseiller', 'Rhonda → Conseiller : une réponse à l\'avis d\'une cliente'],
        ['controle', 'fondatrice', 'Tour de contrôle : la fondatrice valide la relance d\'un clic'],
        ['rhonda', 'telegram', 'Rhonda : le point du matin part sur Telegram'],
        ['fondatrice', 'rhonda', 'Question de la fondatrice : Rhonda la confie au bon agent'],
        ['rhonda', 'prospecteur', 'Rhonda → Prospecteur : six radars en parallèle'],
        ['rhonda', 'veilleur', 'Lundi · Veilleur : trois nouveautés utiles, avec leurs sources'],
      ],
    },
  },
  {
    id: 'radar', forme: 'radar', chapitre: 'Le Radar', carton: 'ACTE I — LE RADAR', mouvement: 'GRUE MONTANTE',
    lumiere: ['radar', 'rhonda', 0.3],
    panneau: {
      sur: '02 — Équipe d\'agents · Le Radar', titre: 'Quatorze agents lisent, notent <em>et préparent chaque candidature.</em>',
      texte: 'Des agents cherchent les offres, les notent, trouvent le bon contact et préparent chaque candidature. Un vérificateur relit tout&nbsp;: la base refuse un e-mail sans relecture réussie, et rien ne part sans validation humaine.',
      chiffres: [['74 → 34', 'offres reçues puis retenues, sur un test réel'], ['13/13', 'candidatures correctement vérifiées'], ['0,07 $', 'coût mesuré par candidature']],
      actions: [{ type: 'preuves', t: 'Voir les workflows n8n', liste: ['16-radar-rhonda-agents', '17-radar-orchestrateur', '18-radar-agent-publieur'] }, { type: 'film', t: 'Voir le film du Radar', f: 'radar-60', fantome: true }],
    },
    etiquettes: [
      { n: 'rhonda', t: 'Rhonda', s: 'dirige quatorze agents', fort: true }, { n: 'profileur', t: 'Profileur', s: 'lit le CV' }, { n: 'chercheur', t: 'Chercheur', s: '74 opportunités' },
      { n: 'analyste', t: 'Analyste', s: 'note chaque offre' }, { n: 'enqueteur', t: 'Enquêteur', s: 'trouve le vrai site' }, { n: 'redacteur', t: 'Rédacteur' },
      { n: 'verificateur', t: 'Vérificateur', s: 'relit tout' }, { n: 'publieur', t: 'Publieur' }, { n: 'humain', t: 'Validation humaine', fort: true },
    ],
    // le texte « 74 → 34 » en particules (mesuré : 5,1 × 0,9 autour de son ancre) : aucune étiquette dessus
    obstacles: [{ n: 'texte', dx: 2.6, dy: 0.5 }],
    flux: [['chercheur', 'rhonda'], ['rhonda', 'analyste'], ['rhonda', 'enqueteur'], ['redacteur', 'verificateur'], ['verificateur', 'humain']],
    fil: {
      titre: 'Fil du Radar', note: RECONSTITUTION,
      evenements: [
        ['profileur', 'rhonda', 'Le Profileur lit le CV et cadre la recherche'],
        ['rhonda', 'chercheur', 'Rhonda → Chercheur : lancer la recherche'],
        ['chercheur', 'rhonda', 'Chercheur : 74 opportunités reçues, 68 nouvelles'],
        ['rhonda', 'analyste', 'Analyste : chaque offre notée, 34 retenues'],
        ['rhonda', 'enqueteur', 'Enquêteur : le vrai site retrouvé, aucune adresse inventée'],
        ['rhonda', 'redacteur', 'Rédacteur : la candidature est préparée'],
        ['redacteur', 'verificateur', 'Vérificateur : relue contre le CV et l\'offre'],
        ['verificateur', 'humain', 'Rien ne part sans validation humaine'],
      ],
    },
  },
  {
    id: 'eclaireur', forme: 'eclaireur', chapitre: 'L\'Éclaireur', carton: 'ACTE I — L\'ÉCLAIREUR', mouvement: 'BRAS ROBOT',
    panneau: {
      sur: '03 — Équipe d\'agents · L\'Éclaireur', titre: 'Dix-huit sous-agents <em>auditent un site.</em>',
      texte: 'Avant d\'écrire à une entreprise, il faut comprendre son site. Rhonda le confie à dix-huit sous-agents en trois rangées&nbsp;: ils le lisent, mesurent sa vitesse et son accessibilité, le photographient, puis rédigent un audit où chaque phrase cite sa preuve.',
      chiffres: [['18', 'sous-agents en trois rangées, dirigés par Rhonda'], ['399', 'tests automatiques au vert, rejoués le 15/12'], ['7 min', 'pour le premier audit réel complet, 0,36 $ d\'IA']],
      actions: [{ type: 'preuves', t: 'Voir les workflows n8n', liste: ['19-eclaireur-rhonda', '20-eclaireur-pipeline', '21-eclaireur-reperage'] }],
    },
    etiquettes: [
      { n: 'rhonda', t: 'Rhonda', s: 'confie le site', fort: true }, { n: 'page', t: 'Le site audité', dy: -1.45 },
      { n: 'lecteur', t: 'Rangée 1', s: 'lire, mesurer, photographier', dy: 0.42 }, { n: 'ecouteur', t: 'Rangée 2', s: 'comparer, regarder, rédiger', dy: 0.42 },
      { n: 'controleur', t: 'Rangée 3', s: 'contrôler et prouver', dy: 0.42 }, { n: 'directeurArtistique', t: 'Directeur artistique', cote: 'droite' },
      { n: 'gardien', t: 'Gardien des preuves', cote: 'droite' }, { n: 'sortiePage', t: 'Page web', cote: 'droite' }, { n: 'sortiePdf', t: 'PDF', cote: 'droite' }, { n: 'sortieMessage', t: 'Message', cote: 'droite' },
    ],
    flux: [['page', 'lecteur'], ['page', 'mesureur'], ['page', 'graphiste'], ['lecteur', 'ecouteur'], ['mesureur', 'directeurArtistique'], ['ecouteur', 'controleur'], ['redacteur', 'messager'], ['gardien', 'sortiePdf'], ['messager', 'sortieMessage'], ['metteurEnPage', 'sortiePage']],
    fil: {
      titre: 'Fil de l\'audit', note: RECONSTITUTION,
      evenements: [
        ['rhonda', 'page', 'Rhonda confie le site à dix-huit sous-agents'],
        ['page', 'mesureur', 'Rangée 1 : un vrai navigateur lit, mesure et photographie le site'],
        ['mesureur', 'directeurArtistique', 'Rangée 2 : le directeur artistique regarde les captures comme un client'],
        ['analyste', 'redacteur', 'Rangée 2 : le rédacteur écrit, au ton d\'un consultant'],
        ['redacteur', 'gardien', 'Rangée 3 : chaque phrase cite sa preuve, le gardien retire le reste'],
        ['metteurEnPage', 'sortiePdf', 'Une page, un PDF et un message sont prêts'],
        ['messager', 'sortieMessage', 'Validation d\'un clic sur Telegram : rien ne part sans moi'],
      ],
    },
  },
  {
    id: 'guichet', forme: 'guichet', chapitre: 'Le Guichet', carton: 'ACTE I — LE GUICHET', mouvement: 'TRAVELLING AVANT VERS LA LANTERNE',
    lumiere: ['guichet', 'lanterne', 0.4],
    panneau: {
      sur: '04 — Microsoft Power Platform · Le Guichet', titre: 'Les questions de tous les jours, <em>une réponse sourcée.</em>',
      texte: 'Dans Atelier Lumen, une PME fictive de 80 salariés, les mêmes questions arrivent cent fois aux RH, à l\'informatique et à la comptabilité. Le Guichet, un agent Copilot Studio, répond d\'après cinq documents internes en citant sa source, ouvre de vrais tickets dans SharePoint, numérotés par Power Automate, et vérifie où en est une facture&nbsp;: sans jamais toucher à un RIB.',
      chiffres: [['20/20', 'aux dix premières questions du barème, toutes sourcées'], ['1 s', 'd\'exécution pour le flux qui numérote les tickets'], ['5', 'documents internes, sa seule source autorisée']],
      actions: [{ type: 'preuves', t: 'Voir les captures', liste: ["lumen-guichet-reponse-sourcee","lumen-guichet-ticket","lumen-guichet-tickets-numerotes","lumen-guichet-flux","lumen-guichet-rib","lumen-guichet-consignes"] }],
    },
    etiquettes: [
      { n: 'salarie', t: 'Un salarié', s: 'pose sa question' }, { n: 'lanterne', t: 'Le Guichet', s: 'agent Copilot Studio', fort: true, dy: -0.75 },
      { n: 'doc3', t: 'Cinq documents internes', s: 'sa seule source', dy: 0.5 }, { n: 'ticket', t: 'Tickets informatiques', s: 'liste SharePoint', dy: 0.75 },
      { n: 'facture', t: 'Registre des factures', s: 'liste SharePoint', dy: 0.75 }, { n: 'flux', t: 'Power Automate', s: 'numérote le ticket', dy: -0.55 },
      { n: 'garde', t: 'Le RIB', s: 'jamais changé par mail', cote: 'droite' },
    ],
    obstacles: [{ n: 'numero', dx: 1.6, dy: 0.25 }],
    flux: [['salarie', 'lanterne'], ['lanterne', 'doc3'], ['lanterne', 'ticket'], ['ticket', 'flux'], ['lanterne', 'facture'], ['facture', 'garde']],
    fil: {
      titre: 'Fil du Guichet', note: RECONSTITUTION + ' · Atelier Lumen est une entreprise fictive',
      evenements: [
        ['salarie', 'lanterne', 'Un salarié pose sa question, comme à un collègue'],
        ['lanterne', 'doc2', 'Congés payés : la réponse vient de la procédure interne, source citée'],
        ['salarie', 'lanterne', 'Une panne : le Guichet récapitule le ticket et attend le « oui »'],
        ['lanterne', 'ticket', 'Le ticket est créé dans SharePoint, titre « À numéroter »'],
        ['ticket', 'flux', 'Power Automate lui donne son numéro : T-2026-0004'],
        ['lanterne', 'facture', 'Facture F-2026-0147 : bloquée, et il explique pourquoi'],
        ['lanterne', 'comptabilite', 'Un RIB changé par simple mail : jamais. Il renvoie vers la comptabilité'],
      ],
    },
  },
  {
    id: 'doublage', forme: 'doublage', chapitre: 'Agence de doublage', carton: 'ACTE I — L\'AGENCE DE DOUBLAGE', mouvement: 'TRAVELLING LATÉRAL',
    lumiere: ['doublage', 'directeur', 0.3],
    panneau: {
      sur: '05 — Équipe d\'agents · Doublage vidéo', titre: 'Une vidéo envoyée, <em>revenue doublée avec la voix d\'origine.</em>',
      texte: 'Une vidéo envoyée sur Telegram revient doublée dans une autre langue, avec la voix d\'origine. Un agent directeur coordonne la traduction, la voix et le contrôle qualité&nbsp;; rien ne part sans un clic humain sur «&nbsp;Lancer&nbsp;».',
      chiffres: [['4 min 40', 'pour doubler une vidéo réelle de 2 min 10'], ['8/10', 'au contrôle qualité, voix jamais accélérée'], ['75', 'tests automatisés, 32 workflows n8n']],
    },
    etiquettes: [
      { n: 'telegram', t: 'Telegram', s: 'la vidéo arrive' }, { n: 'source', t: 'Voix d\'origine', dy: 1.25 }, { n: 'directeur', t: 'Le directeur', s: 'une question à la fois', fort: true, dy: -0.55 },
      { n: 'studio', t: 'Studio', s: 'traduction phrase par phrase' }, { n: 'voix', t: 'Voix clonée', cote: 'droite' }, { n: 'qualite', t: 'Contrôle qualité', cote: 'gauche' },
      { n: 'cible', t: 'Voix doublée', dy: 1.25 }, { n: 'livraison', t: 'Livraison', s: 'avec son coût réel' }, { n: 'frise', t: '2 min 10 de vidéo · 4 min 40 de travail', dy: -0.35 },
    ],
    flux: [['telegram', 'source'], ['source', 'directeur'], ['directeur', 'studio'], ['studio', 'voix'], ['voix', 'qualite'], ['directeur', 'cible'], ['cible', 'livraison']],
    fil: {
      titre: 'Fil du doublage', note: RECONSTITUTION,
      evenements: [
        ['telegram', 'directeur', 'Une vidéo arrive sur Telegram'],
        ['directeur', 'directeur', 'Le directeur remplit la fiche de besoins, une question à la fois'],
        ['directeur', 'studio', 'Un clic humain sur « Lancer » : l\'IA n\'a pas accès à ce bouton'],
        ['studio', 'voix', 'Le studio traduit chaque phrase pour tenir dans son créneau'],
        ['voix', 'qualite', 'Voix d\'origine clonée, jamais plus de 10 % d\'accélération'],
        ['qualite', 'cible', 'Contrôle qualité : traduction, son et minutage relus'],
        ['cible', 'livraison', 'Vidéo livrée sur Telegram, avec son coût réel'],
      ],
    },
  },
  {
    id: 'standardiste', forme: 'standardiste', chapitre: 'Standardiste vocal', carton: 'ACTE I — LE STANDARDISTE VOCAL', mouvement: 'PANORAMIQUE FILÉ, PUIS TRAVELLING AVANT',
    entree: 'tour',
    panneau: {
      sur: '06 — Pour les entreprises · Standardiste vocal IA · en service', titre: 'Lucie décroche <em>quand personne ne peut.</em>',
      texte: 'Elle prend, déplace et annule les rendez-vous, repère les urgences et prévient le responsable. Six fonctions appelées en plein appel. Démo réalisée pour un plombier, réglable pour tout métier qui vit de ses rendez-vous.',
      chiffres: [['6', 'fonctions appelées par l\'agent en plein appel'], ['65', 'tests automatiques au vert'], ['60', 'blocs n8n générés par du code']],
      actions: [{ type: 'film', t: '▶ Voir le film de Lucie', f: 'lucie-film' }, { type: 'preuves', t: 'Voir le workflow n8n', liste: ['01-standardiste-vocal'], fantome: true }],
    },
    etiquettes: [
      { n: 'telephone', t: 'Appel entrant', s: 'l\'équipe est occupée', dy: -1.3 }, { n: 'lucie', t: 'Lucie', s: 'la voix IA', fort: true, dy: 1.25 },
      { n: 'verifier', t: 'Vérifier les créneaux', dy: 0.26 }, { n: 'reserver', t: 'Réserver', dy: 0.26 }, { n: 'trouver', t: 'Retrouver un rendez-vous', dy: 0.26 },
      { n: 'deplacer', t: 'Déplacer', dy: 0.26 }, { n: 'annuler', t: 'Annuler', dy: 0.26 }, { n: 'urgence', t: 'Signaler une urgence', dy: 0.26 },
      { n: 'agenda', t: 'Agenda', cote: 'droite' }, { n: 'sms', t: 'SMS de confirmation', cote: 'droite' }, { n: 'alerte', t: 'Le dirigeant prévenu', cote: 'droite' },
    ],
    flux: [['telephone', 'lucie'], ['sortieLucie', 'verifier'], ['sortieLucie', 'reserver'], ['sortieLucie', 'urgence'], ['reserver', 'agenda'], ['reserver', 'sms']],
    fil: {
      titre: 'Fil de l\'appel', note: RECONSTITUTION + ' · démo pour une plomberie fictive',
      evenements: [
        ['telephone', 'lucie', 'Appel entrant : l\'équipe est sur un chantier, Lucie décroche'],
        ['sortieLucie', 'verifier', 'Fonction appelée en plein appel : vérifier les créneaux libres'],
        ['verifier', 'agenda', 'Seuls les créneaux vraiment libres sont proposés'],
        ['sortieLucie', 'reserver', 'L\'appelant choisit : réserver le rendez-vous'],
        ['reserver', 'sms', 'Rendez-vous posé, SMS de confirmation au client'],
        ['sortieLucie', 'urgence', 'Un autre appel : une fuite importante, urgence repérée'],
        ['urgence', 'alerte', 'Le dirigeant est prévenu immédiatement, l\'appel est transféré'],
      ],
    },
  },
  {
    id: 'sms', forme: 'sms', chapitre: 'Accueil par SMS', carton: 'ACTE I — L\'ACCUEIL PAR SMS', mouvement: 'ARC DE CERCLE',
    panneau: {
      sur: '07 — Pour les entreprises · Accueil client par SMS · en service', titre: 'Un appel manqué, <em>un SMS dans la minute.</em>',
      texte: 'L\'IA comprend la demande, propose trois créneaux vraiment libres et réserve, puis rappelle le rendez-vous, gère les annulations et la liste d\'attente. Sans application&nbsp;: un simple SMS suffit.',
      chiffres: [['3', 'créneaux vraiment libres proposés par SMS'], ['69', 'tests automatiques au vert'], ['48', 'blocs n8n générés par du code']],
      actions: [{ type: 'preuves', t: 'Voir le workflow n8n', liste: ['02-accueil-sms'] }],
    },
    etiquettes: [
      { n: 'telephone', t: 'SMS dans la minute', dy: -1.75 }, { n: 'ia', t: 'L\'IA comprend la demande', fort: true },
      { n: 'calendrier', t: 'Trois créneaux vraiment libres', dy: 1.45 }, { n: 'mots', t: 'Rappels la veille et 3 h avant, réponse en un mot', dy: -0.42 },
    ],
    flux: [['telephone', 'ia'], ['ia', 'creneau1'], ['ia', 'creneau2'], ['ia', 'creneau3'], ['creneau2', 'telephone']],
    fil: {
      titre: 'Fil des SMS', note: RECONSTITUTION,
      evenements: [
        ['telephone', 'ia', 'Appel manqué : un SMS part dans la minute'],
        ['telephone', 'ia', 'Le client décrit sa demande en un SMS'],
        ['ia', 'creneau1', 'L\'IA propose trois créneaux vraiment libres'],
        ['telephone', 'creneau2', 'Le client répond « 2 » : rendez-vous réservé'],
        ['ia', 'telephone', 'La veille à 18 h, puis 3 h avant : OUI, DEPLACER ou ANNULER'],
        ['creneau3', 'telephone', 'Une place se libère : le premier OUI de la liste d\'attente l\'emporte'],
      ],
    },
  },
  {
    id: 'devis', forme: 'devis', chapitre: 'Devis IA', carton: 'ACTE I — LE DEVIS', mouvement: 'MISE AU POINT, DE LA GRILLE AU DEVIS',
    panneau: {
      sur: '08 — Pour les entreprises · Devis IA et relance · en service', titre: 'Un devis chiffré en moins d\'une minute, <em>sans un prix inventé.</em>',
      texte: 'L\'IA ne voit jamais les prix&nbsp;: elle choisit des ouvrages dans la grille de l\'entreprise, et le code calcule chaque montant. Le responsable valide d\'un geste&nbsp;; sans réponse, trois relances sur mesure partent seules.',
      chiffres: [['< 1 min', 'de la demande au brouillon de devis chiffré'], ['0', 'prix fixé par l\'IA : chaque montant vient de la grille'], ['41', 'tests au vert, 44 blocs n8n']],
      actions: [{ type: 'preuves', t: 'Voir le workflow n8n', liste: ['03-devis-ia-relance'] }],
    },
    etiquettes: [
      { n: 'demande', t: 'La demande', s: 'en texte libre' }, { n: 'grille', t: 'La grille de prix', s: 'de l\'entreprise', dy: -1.35 },
      { n: 'ia', t: 'L\'IA choisit les ouvrages', s: 'jamais les prix', fort: true }, { n: 'document', t: 'Le devis, calculé par le code', dy: -1.75 },
      { n: 'responsable', t: 'Le responsable valide', cote: 'droite' },
    ],
    flux: [['demande', 'ia'], ['ia', 'grille'], ['grille', 'document'], ['document', 'responsable']],
    fil: {
      titre: 'Fil du devis', note: RECONSTITUTION + ' · démo pour une entreprise de rénovation fictive',
      evenements: [
        ['demande', 'ia', 'Une demande arrive, écrite en quelques lignes'],
        ['ia', 'grille', 'L\'IA choisit des ouvrages dans la grille, jamais un prix'],
        ['grille', 'document', 'Le code calcule chaque montant, ligne par ligne'],
        ['document', 'total', 'Postes oubliés, doublons, quantités anormales : signalés'],
        ['document', 'responsable', 'Montant, marge, points à vérifier : le responsable valide'],
        ['responsable', 'document', 'Sans réponse : relances à J+3, J+8 et J+15, arrêtées dès la réponse'],
      ],
    },
  },
  {
    id: 'aiguilleur', forme: 'aiguilleur', chapitre: 'Aiguilleur IA', carton: 'ACTE I — L\'AIGUILLEUR', mouvement: 'TRAVELLING D\'ACCOMPAGNEMENT',
    lumiere: ['aiguilleur', 'prisme', 0.45],
    panneau: {
      sur: '09 — Pour les entreprises · Aiguilleur IA', titre: 'Chaque e-mail trié, résumé <em>et confié au bon collègue.</em>',
      texte: 'Il relève la boîte contact@ toutes les 15 secondes. Un seul appel à Claude classe l\'e-mail, mesure l\'urgence, résume et rédige un brouillon. Sous 85&nbsp;% de confiance, une personne tranche.',
      chiffres: [['32/32', 'e-mails de test bien classés'], ['1,5 ct', 'par e-mail analysé'], ['15 s', 'entre deux relèves de la boîte']],
      actions: [{ type: 'preuves', t: 'Voir les 8 workflows n8n', liste: ['06-aiguilleur-ia', '07-aiguilleur-tour-de-controle', '08-aiguilleur-prise-en-charge', '09-aiguilleur-chien-de-garde', '10-aiguilleur-relance-urgences', '12-aiguilleur-corrections', '13-aiguilleur-banc-essai'] }],
    },
    etiquettes: [
      { n: 'boite', t: 'contact@', s: 'relevée toutes les 15 s', dy: -0.6 }, { n: 'prisme', t: 'Un seul appel à Claude', s: 'classe, résume, rédige', fort: true, dy: -1.1 },
      { n: 'collegue2', t: 'Le bon collègue', s: 'résumé, action, réponse proposée', cote: 'droite' }, { n: 'urgence', t: 'Urgence', s: 'alerte Telegram', cote: 'droite' },
      { n: 'doute', t: 'Doute (< 85 %)', s: 'une personne tranche', cote: 'droite' },
    ],
    flux: [
      { de: 'prisme', vers: 'collegue1', ctrl: V(2.0, LIEUX.aiguilleur.collegue1.y * 0.35, 0.24) }, { de: 'prisme', vers: 'collegue2', ctrl: V(2.0, LIEUX.aiguilleur.collegue2.y * 0.35, 0.12) },
      { de: 'prisme', vers: 'collegue3', ctrl: V(2.0, 0, 0) }, { de: 'prisme', vers: 'urgence', ctrl: V(2.0, LIEUX.aiguilleur.urgence.y * 0.35, -0.12) },
      { de: 'prisme', vers: 'doute', ctrl: V(2.0, LIEUX.aiguilleur.doute.y * 0.35, -0.24) },
    ],
    fil: {
      titre: 'Fil de la boîte contact@', note: RECONSTITUTION,
      evenements: [
        ['boite', 'entree', 'Relève de la boîte contact@, toutes les 15 secondes'],
        ['entree', 'prisme', 'Un seul appel à Claude : classer, mesurer l\'urgence, résumer'],
        ['prisme', 'collegue2', 'Une fiche claire au bon collègue, avec une réponse proposée'],
        ['prisme', 'urgence', 'Urgence : alerte Telegram, relance après 30 min sans prise en charge'],
        ['prisme', 'doute', 'Confiance sous 85 % : une personne tranche'],
        ['prisme', 'collegue1', 'Rien ne part sans validation'],
      ],
    },
  },
  {
    id: 'rapport', forme: 'rapport', chapitre: 'Le rapport du lundi', carton: 'ACTE I — LE RAPPORT DU LUNDI', mouvement: 'CONTRE-PLONGÉE',
    panneau: {
      sur: '10 — Pour les entreprises · Le rapport du lundi', titre: 'Un rapport <em>qui se vérifie tout seul.</em>',
      texte: 'Les erreurs du fichier sont trouvées et écartées, les chiffres calculés par le code, et l\'IA rédige le commentaire. Chaque nombre est comparé aux calculs&nbsp;: un seul chiffre inventé, et le texte est rejeté.',
      chiffres: [['42 239 €', 'd\'erreurs écartées en une semaine'], ['18/18', 'nombres du commentaire IA vérifiés, 0 inventé'], ['9', 'erreurs du fichier trouvées, chaque décision notée']],
      actions: [{ type: 'preuves', t: 'Voir le workflow n8n', liste: ['11-aiguilleur-rapport-du-lundi'] }],
    },
    etiquettes: [
      { n: 'fichier', t: 'L\'export des ventes', dy: -0.85 }, { n: 'erreur', t: 'Ce que le fichier brut aurait annoncé', s: '126 196 € et +47 %', cote: 'droite' },
      { n: 'verite', t: 'La vérité', s: '83 957 € et −2,2 %', fort: true, dy: -0.75 }, { n: 'coches', t: '18 nombres sur 18 retrouvés dans les calculs', dy: -0.4 },
    ],
    flux: [['fichier', 'barres'], ['barres', 'verite'], ['verite', 'coches']],
    fil: {
      titre: 'Fil du lundi matin', note: RECONSTITUTION + ' · démo pour une entreprise fictive',
      evenements: [
        ['fichier', 'barres', 'Lundi matin : l\'export des ventes arrive'],
        ['fichier', 'barres', '6 règles passent sur chaque ligne : doublons, dates, quantités négatives'],
        ['barres', 'erreur', '9 erreurs trouvées, chaque décision notée avec son numéro de commande'],
        ['erreur', 'faux', 'Sans ce contrôle : 126 196 € et +47 % annoncés'],
        ['barres', 'verite', 'La vérité : 83 957 € et −2,2 %'],
        ['verite', 'coches', 'Claude rédige le commentaire à partir des chiffres déjà calculés'],
        ['coches', 'verite', '18 nombres sur 18 retrouvés dans les calculs : le rapport part'],
      ],
    },
  },
  {
    id: 'doublons', forme: 'doublons', chapitre: 'Zéro doublon', carton: 'ACTE I — ZÉRO DOUBLON', mouvement: 'PLONGÉE ZÉNITHALE',
    panneau: {
      sur: '11 — Pour les entreprises · Zéro doublon', titre: 'Un client saisi une fois, <em>partout à jour.</em>',
      texte: 'Saisi une seule fois dans HubSpot, il apparaît en moins d\'une minute dans la facturation, le tableur et l\'agenda. Si un collègue le ressaisit autrement, le doublon est bloqué, et la raison expliquée en clair.',
      chiffres: [['100 %', 'de précision : aucun vrai client bloqué par erreur'], ['10 000', 'fiches de test jamais vues, dont 800 doublons cachés'], ['99,6 %', 'des doublons bloqués d\'office, 100 % avec la vérification humaine']],
      actions: [{ type: 'preuves', t: 'Voir les workflows n8n', liste: ['04-zero-doublon-synchronisation', '05-zero-doublon-controle-de-nuit'] }],
    },
    etiquettes: [
      { n: 'hubspot', t: 'HubSpot', s: 'saisi une seule fois', fort: true }, { n: 'zoho', t: 'Zoho Invoice' }, { n: 'sheets', t: 'Google Sheets' }, { n: 'agenda', t: 'Google Agenda', s: 'premier rendez-vous posé' },
      { n: 'hub', t: 'Synchronisation', s: 'moins d\'une minute' }, { n: 'doublon', t: '800 doublons cachés', s: 'bloqués, raison en clair' },
    ],
    flux: [['hubspot', 'hub'], ['hub', 'zoho'], ['hub', 'sheets'], ['hub', 'agenda'], ['hub', 'doublon']],
    fil: {
      titre: 'Fil de la synchronisation', note: RECONSTITUTION + ' · fiches de test',
      evenements: [
        ['hubspot', 'hub', 'Un nouveau client est saisi une seule fois, dans HubSpot'],
        ['hub', 'zoho', 'Moins d\'une minute après : Zoho Invoice…'],
        ['hub', 'sheets', '… le tableur Google…'],
        ['hub', 'agenda', '… et Google Agenda, premier rendez-vous posé sur un créneau libre'],
        ['hubspot', 'doublon', 'Un collègue le ressaisit autrement : doublon bloqué'],
        ['doublon', 'hub', '« Même téléphone, nom identique, même interlocuteur » : la raison en clair'],
        ['hub', 'grille', 'Mesuré sur 10 000 fiches jamais vues : 100 % de précision'],
      ],
    },
  },
  {
    id: 'atelier', forme: 'atelier', chapitre: 'L\'atelier n8n', carton: 'L\'ATELIER — 21 WORKFLOWS RÉELS', mouvement: 'PANORAMIQUE À 360°',
    // plein écran : la salle occupe tout l'écran, seul un bandeau discret reste en bas ;
    // le titre, le texte et les chiffres ci-dessous sont repris en tête de son dossier complet
    panneau: {
      pleinEcran: true, consigne: 'Cliquez sur un workflow pour l\'ouvrir en grand.',
      sur: '12 — L\'atelier · 21 workflows n8n réels', titre: 'Tout ce que vous venez de voir <em>tourne vraiment.</em>',
      texte: 'Ces 21 workflows sont des captures de mon serveur n8n, auto-hébergé sur un VPS que j\'administre avec Docker et Coolify. Seuls les ports 22, 80 et 443 sont ouverts. Cliquez sur un workflow pour l\'ouvrir.',
      chiffres: [['21', 'workflows n8n à ouvrir ici'], ['3', 'ports ouverts seulement : 22, 80, 443'], ['1', 'n8n central pour toutes les agences']],
    },
  },
  {
    id: 'sites', forme: 'ecran', chapitre: 'Sites web', carton: 'ACTE II — LES SITES WEB', mouvement: 'CONTRE-PLONGÉE TROIS-QUARTS',
    panneau: {
      sur: '13 — Sites web · interfaces vivantes', titre: 'Des sites qu\'on <em>ne fait pas que lire.</em>',
      texte: 'Astro, three.js, GSAP, React&nbsp;: des vitrines et des tableaux de bord pensés comme des expériences. Les trois sites qui s\'allument dans l\'écran sont en ligne.',
      sites: true,
    },
  },
  {
    id: 'films', forme: 'pellicule', chapitre: 'Films publicitaires', carton: 'ACTE III — LES FILMS', mouvement: 'EFFET VERTIGO, ENTRÉE DANS LA PELLICULE',
    panneau: {
      sur: '14 — Films publicitaires · motion design en code', titre: 'Des films <em>qui se regardent</em> jusqu\'au bout.',
      texte: 'Écriture, voix, musique, animation, étalonnage&nbsp;: du script au film livré en 60, 30, 15 et 6 secondes, son mixé à −14 LUFS pour les réseaux.',
      liste: '7 films défilent dans la pellicule. Cliquez sur un film pour le regarder avec le son.',
      note: 'Les pubs PLAQ Chocolat et Sessile sont des maquettes personnelles, non commandées par les marques.',
    },
  },
  { id: 'films-2', forme: 'pellicule', chapitre: 'Dans la pellicule', carton: 'ACTE III — LES FILMS', mouvement: 'VOL EN IMMERSION', panneauDe: 'films' },
  {
    id: 'epilogue', forme: 'horizon', chapitre: 'Épilogue', carton: 'ÉPILOGUE — VOTRE TÂCHE', mouvement: 'TRAVELLING AVANT, LEVER SUR L\'HORIZON',
    lumiere: ['horizon', 'planete', 0.5], entree: 'coupe',
    panneau: {
      sur: 'Épilogue · votre tâche', titre: 'Le prochain système, <em>c\'est le vôtre.</em>', grand: true,
      texte: 'Alternance en automatisation et IA, ou en développement web. Île-de-France ou à distance, rythme choisi par l\'entreprise.',
      contact: true,
    },
  },
];

// ---------------------------------------------------------------- la lecture recruteur (30 secondes)
export const RECRUTEUR = {
  titre: 'Johanne Pamegne, en 30 secondes',
  recherche: 'Je cherche une <b>alternance en automatisation et IA</b>, ou en développement web, en Île-de-France ou à distance, au rythme choisi par l\'entreprise.',
  savoir: ['Workflows n8n', 'Agents IA (API Claude)', 'Orchestration multi-agents', 'Copilot Studio, Power Automate, SharePoint', 'Tests automatiques', 'Astro, three.js, GSAP', 'React 19, TypeScript', 'Docker, Coolify, VPS', 'Films en code (HyperFrames)'],
  preuves: [
    ['Encaisse 2', 'Rhonda et six agents IA pour une boutique (fictive)', '134 tests · 7/7 au contrôle qualité'],
    ['Le Radar', 'Rhonda et quatorze agents pour la recherche d\'alternance', '74 → 34 offres · 0,07 $ par candidature'],
    ['L\'Éclaireur', 'Audit de site par dix-huit sous-agents', '399 tests · audit réel en 7 min'],
    ['Aiguilleur IA', 'Tri automatique des e-mails clients', '32/32 bien classés · 1,5 ct par e-mail'],
    ['Zéro doublon', 'CRM, facturation, tableur, agenda synchronisés', '100 % de précision sur 10 000 fiches'],
    ['Rapport du lundi', 'Un rapport qui se vérifie tout seul', '42 239 € d\'erreurs écartées · 18/18'],
    ['Standardiste vocal', 'Lucie décroche quand personne ne peut', 'en service · 65 tests'],
    ['Doublage vidéo', 'Une vidéo doublée avec la voix d\'origine', '2 min 10 doublées en 4 min 40'],
  ],
  infra: 'Mon propre serveur d\'automatisation : n8n central et PostgreSQL sur un VPS que j\'administre, déployés avec Docker et Coolify. Seuls les ports 22, 80 et 443 sont ouverts.',
};

trad([WORKFLOWS, CAPTURES_LUMEN, SITES, FILMS, PLANS, RECRUTEUR]); // sur les pages /en/ seulement
