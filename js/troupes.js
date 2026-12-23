// Les équipes de robots de la Salle 3D, système par système.
// Chaque membre est posé sur un poste de la salle (le nom d'ancre de js/formes.js) et porte sa vraie nature :
//   rhonda  : l'orchestratrice, seulement là où elle intervient vraiment (Encaisse 2, le Radar, l'Éclaireur) ;
//   agent   : un agent IA ou une étape confiée à l'IA ;
//   code    : une étape tenue par le code (règles, calculs, contrôles), jamais par l'IA ;
//   humain  : une personne qui valide ou tranche.
// Les échanges joués sont ceux du fil du film (js/contenu.js) : rien n'est inventé ici.
// « noms » donne un nom lisible aux postes sans robot (outils, fichiers), pour les sous-titres ;
// « alias » fait partir un échange du robot plutôt que de son port de sortie ;
// « d » décale un robot de son poste, « etiquette: false » laisse l'étiquette du poste à sa place.

import { trad } from './traduction.js';

export const TROUPES = {
  encaisse: {
    resume: 'Rhonda orchestre six agents IA · le code revérifie · la fondatrice valide d\'un clic',
    membres: [
      { n: 'rhonda', type: 'rhonda', nom: 'Rhonda', d: [0, 0.95, 0] },
      { n: 'tresorier', type: 'agent', nom: 'Trésorier' },
      { n: 'logisticien', type: 'agent', nom: 'Logisticien' },
      { n: 'relanceur', type: 'agent', nom: 'Relanceur' },
      { n: 'conseiller', type: 'agent', nom: 'Conseiller' },
      { n: 'prospecteur', type: 'agent', nom: 'Prospecteur' },
      { n: 'veilleur', type: 'agent', nom: 'Veilleur' },
      { n: 'controle', type: 'code', nom: 'Contrôle par le code' },
      { n: 'fondatrice', type: 'humain', nom: 'La fondatrice' },
    ],
    noms: { declencheur: 'n8n · 8 h', telegram: 'Telegram' },
  },
  radar: {
    resume: 'Rhonda dirige quatorze agents (sept montrés ici) · rien ne part sans validation humaine',
    membres: [
      { n: 'rhonda', type: 'rhonda', nom: 'Rhonda' },
      { n: 'profileur', type: 'agent', nom: 'Profileur' },
      { n: 'chercheur', type: 'agent', nom: 'Chercheur' },
      { n: 'analyste', type: 'agent', nom: 'Analyste' },
      { n: 'enqueteur', type: 'agent', nom: 'Enquêteur' },
      { n: 'redacteur', type: 'agent', nom: 'Rédacteur' },
      { n: 'verificateur', type: 'agent', nom: 'Vérificateur' },
      { n: 'publieur', type: 'agent', nom: 'Publieur' },
      { n: 'humain', type: 'humain', nom: 'Validation humaine' },
    ],
  },
  eclaireur: {
    resume: 'Rhonda confie le site à dix-huit sous-agents, en trois rangées · rien ne part sans validation',
    membres: [
      { n: 'rhonda', type: 'rhonda', nom: 'Rhonda', d: [1.0, -0.05, 0.3], echelle: 2.2 },
      { n: 'lecteur', type: 'agent', nom: 'Lecteur' },
      { n: 'documentaliste', type: 'agent', nom: 'Documentaliste' },
      { n: 'mesureur', type: 'agent', nom: 'Mesureur' },
      { n: 'detective', type: 'agent', nom: 'Détective' },
      { n: 'chronometreur', type: 'agent', nom: 'Chronométreur' },
      { n: 'graphiste', type: 'agent', nom: 'Graphiste' },
      { n: 'ecouteur', type: 'agent', nom: 'Écouteur' },
      { n: 'comparateur', type: 'agent', nom: 'Comparateur' },
      { n: 'directeurArtistique', type: 'agent', nom: 'Directeur artistique' },
      { n: 'enqueteur', type: 'agent', nom: 'Enquêteur' },
      { n: 'analyste', type: 'agent', nom: 'Analyste' },
      { n: 'redacteur', type: 'agent', nom: 'Rédacteur' },
      { n: 'controleur', type: 'agent', nom: 'Contrôleur' },
      { n: 'contreVerificateur', type: 'agent', nom: 'Contre-vérificateur' },
      { n: 'gardien', type: 'agent', nom: 'Gardien des preuves' },
      { n: 'metteurEnPage', type: 'agent', nom: 'Metteur en page' },
      { n: 'archiviste', type: 'agent', nom: 'Archiviste' },
      { n: 'messager', type: 'agent', nom: 'Messager' },
    ],
    noms: { page: 'Le site audité', sortiePage: 'Page web', sortiePdf: 'PDF', sortieMessage: 'Message' },
  },
  guichet: {
    resume: 'Sans Rhonda : un agent Copilot Studio répond et agit · Power Automate numérote · une personne décide toujours',
    libIA: 'Agent Copilot Studio',
    membres: [
      { n: 'lanterne', type: 'agent', nom: 'Le Guichet', role: 'lanterne', echelle: 1.45 },
      { n: 'salarie', type: 'humain', nom: 'Un salarié' },
      { n: 'flux', type: 'code', nom: 'Flux Power Automate' },
      { n: 'comptabilite', type: 'humain', nom: 'La comptabilité' },
    ],
    noms: { doc1: 'Guide d\'accueil', doc2: 'Congés et absences', doc3: 'Mutuelle et prévoyance', doc4: 'Support informatique', doc5: 'Factures fournisseurs', ticket: 'Tickets informatiques', facture: 'Registre des factures', garde: 'Le RIB', numero: 'T-2026-0004' },
  },
  doublage: {
    resume: 'Sans Rhonda : un agent directeur coordonne trois agents · un clic humain lance le travail',
    membres: [
      { n: 'directeur', type: 'agent', nom: 'Le directeur', role: 'chef' },
      { n: 'studio', type: 'agent', nom: 'Studio' },
      { n: 'voix', type: 'agent', nom: 'Voix clonée', role: 'voix' },
      { n: 'qualite', type: 'agent', nom: 'Contrôle qualité' },
      { n: 'livraison', type: 'code', nom: 'Livraison' },
    ],
    noms: { telegram: 'Telegram', source: 'Voix d\'origine', cible: 'Voix doublée' },
  },
  standardiste: {
    resume: 'Sans Rhonda : Lucie, la voix IA, appelle six fonctions contrôlées par n8n · le dirigeant reprend la main',
    libIA: 'Voix IA',
    membres: [
      { n: 'lucie', type: 'agent', nom: 'Lucie', role: 'voix', echelle: 1.7 },
      { n: 'verifier', type: 'code', nom: 'Vérifier les créneaux', echelle: 0.72 },
      { n: 'reserver', type: 'code', nom: 'Réserver', echelle: 0.72 },
      { n: 'trouver', type: 'code', nom: 'Retrouver un rendez-vous', echelle: 0.72 },
      { n: 'deplacer', type: 'code', nom: 'Déplacer', echelle: 0.72 },
      { n: 'annuler', type: 'code', nom: 'Annuler', echelle: 0.72 },
      { n: 'urgence', type: 'code', nom: 'Signaler une urgence', echelle: 0.72 },
      { n: 'alerte', type: 'humain', nom: 'Le dirigeant' },
    ],
    noms: { telephone: 'Appel entrant', agenda: 'Agenda', sms: 'SMS de confirmation' },
    alias: { sortieLucie: 'lucie' },
  },
  sms: {
    resume: 'Sans Rhonda : Claude comprend le SMS, des règles prennent le relais · rappels automatiques',
    libIA: 'Étape IA',
    membres: [
      { n: 'ia', type: 'agent', nom: 'Claude', echelle: 1.2 },
      { n: 'mots', type: 'code', nom: 'Rappels' },
    ],
    noms: { telephone: 'Le client', calendrier: 'Agenda', creneau1: 'Créneau 1', creneau2: 'Créneau 2', creneau3: 'Créneau 3' },
  },
  devis: {
    resume: 'Sans Rhonda : l\'IA choisit les ouvrages, le code calcule chaque prix · le responsable valide',
    libIA: 'Étape IA',
    membres: [
      { n: 'ia', type: 'agent', nom: 'L\'IA', echelle: 1.15 },
      { n: 'document', type: 'code', nom: 'Le devis, calculé par le code' },
      { n: 'total', type: 'code', nom: 'Contrôles avant envoi', echelle: 0.8 },
      { n: 'responsable', type: 'humain', nom: 'Le responsable' },
    ],
    noms: { demande: 'La demande', grille: 'La grille de prix' },
  },
  aiguilleur: {
    resume: 'Sans Rhonda : un seul appel à Claude classe et rédige · des personnes décident',
    libIA: 'Étape IA',
    membres: [
      { n: 'prisme', type: 'agent', nom: 'Claude', echelle: 1.8 },
      { n: 'collegue1', type: 'humain', nom: 'Un collègue' },
      { n: 'collegue2', type: 'humain', nom: 'Le bon collègue' },
      { n: 'collegue3', type: 'humain', nom: 'Un collègue' },
      { n: 'urgence', type: 'code', nom: 'Alerte urgence' },
      { n: 'doute', type: 'humain', nom: 'Une personne tranche' },
    ],
    noms: { boite: 'contact@', entree: 'Relève' },
  },
  rapport: {
    resume: 'Sans Rhonda : six règles de code nettoient le fichier · Claude rédige à partir des chiffres calculés',
    libIA: 'Étape IA',
    membres: [
      { n: 'barres', type: 'code', nom: '6 règles' },
      { n: 'verite', type: 'agent', nom: 'Claude', d: [0.85, -0.35, 0.25], etiquette: false },
      { n: 'coches', type: 'code', nom: 'Vérification des nombres' },
    ],
    noms: { fichier: 'L\'export des ventes', erreur: '9 erreurs trouvées', faux: 'Le chiffre faux' },
  },
  doublons: {
    resume: 'Sans Rhonda ni IA : du code pur synchronise quatre outils et bloque les doublons',
    membres: [
      { n: 'hub', type: 'code', nom: 'Synchronisation', echelle: 1.35, d: [0, 0.7, 0] },
      { n: 'doublon', type: 'code', nom: 'Gardien des doublons' },
    ],
    noms: { hubspot: 'HubSpot', zoho: 'Zoho Invoice', sheets: 'Google Sheets', agenda: 'Google Agenda', grille: '10 000 fiches' },
  },
};
trad(TROUPES); // sur les pages /en/ seulement
