// Les dossiers de l’aile Lumen : les projets Microsoft Power Platform d’Opération Lumen.
// Écrits à la main (ils ne viennent pas du registre du portfolio), à partir de la vitrine du projet
// (guichet-vitrine : README, fiche de construction, barème, flux) et des essais du 19/12/2026.
// Atelier Lumen est une entreprise fictive : chaque dossier le dit. js/dossiers-donnees.js les ajoute aux autres.
export const DOSSIERS_LUMEN = {
 guichet: {
  registre: 'le-guichet',
  titre: 'Le Guichet, l’agent interne d’une PME sous Microsoft 365',
  sousTitre: 'Un agent Copilot Studio répond d’après cinq documents en citant sa source, ouvre des tickets dans SharePoint et vérifie une facture, sans jamais toucher à un RIB',
  resume: 'Dans Atelier Lumen, une PME fictive de 80 salariés, les mêmes questions arrivent cent fois aux RH, à l’informatique et à la comptabilité. Le Guichet répond comme un collègue, mais seulement d’après cinq documents internes, et cite sa source à chaque réponse. Il agit aussi : il ouvre un ticket dans SharePoint après un récapitulatif accepté, Power Automate lui donne son numéro, et il dit où en est une facture. Il ne décide jamais à la place d’une personne.',
  maturite: 'Fonctionnel',
  deploiement: null,
  annee: '2026',
  chiffres: [
   ['20/20', 'aux dix premières questions du barème, toutes sourcées'],
   ['1 s', 'd’exécution pour le flux qui numérote les tickets'],
   ['9 à 66', 'crédits Copilot Studio par conversation de test, relevés'],
  ],
  construit: [
   'Un agent Copilot Studio, avec ses consignes, son message d’accueil et ses suggestions',
   'Deux outils SharePoint : ouvrir un ticket informatique et consulter le registre des factures',
   'Un flux Power Automate qui numérote chaque ticket, et un barème de 30 questions notées de 0 à 2',
  ],
  fonctionnalites: [],
  outils: [
   { nom: 'Copilot Studio', role: 'Construit l’agent : consignes, connaissances et outils.', statut: 'Testé' },
   { nom: 'SharePoint', role: 'Les deux listes : tickets informatiques et registre des factures.', statut: 'Testé' },
   { nom: 'Power Automate', role: 'Le flux qui numérote chaque nouveau ticket.', statut: 'Testé' },
   { nom: 'Microsoft 365', role: 'L’environnement de l’entreprise fictive, en version d’essai.', statut: 'Configuré' },
  ],
  liens: [],
  probleme: 'Dans une PME, les mêmes questions reviennent sans cesse : combien de jours de congés, comment marche la mutuelle, à qui signaler une panne, où en est une facture. Chacune coûte quelques minutes aux RH, à l’informatique ou à la comptabilité, et la réponse change selon la personne qui répond. Et un agent qui inventerait une règle, ou changerait un RIB sur simple mail, ferait pire que rien.',
  etapes: [
   { moment: 'À chaque question', nature: 'humain', titre: 'Poser sa question', role: 'Un salarié écrit au Guichet comme à un collègue : congés, mutuelle, panne informatique, facture fournisseur.', garde: 'Si on le lui demande, il dit qu’Atelier Lumen est une entreprise fictive.', outils: ['Copilot Studio'] },
   { moment: 'Pour répondre', nature: 'ia', titre: 'Répondre d’après cinq documents', role: 'Le Guichet cherche la réponse dans cinq documents internes : guide d’accueil, congés et absences, mutuelle et prévoyance, support informatique, factures fournisseurs. Il termine par sa source, par exemple « Source : Procédure congés et absences ».', garde: 'Si l’information manque, il le dit et donne le service à contacter : rien d’inventé.', outils: ['Copilot Studio'] },
   { moment: 'Pour une panne', nature: 'ia', titre: 'Récapituler le ticket', role: 'Il rassemble le résumé, le matériel concerné et la priorité, classée d’après le tableau du support, puis présente un récapitulatif à vérifier.', garde: 'Aucun ticket n’est ouvert sans le « oui » du salarié.', outils: ['Copilot Studio'] },
   { moment: 'Après le « oui »', nature: 'auto', titre: 'Ouvrir le ticket dans SharePoint', role: 'L’outil crée une ligne dans la liste « Tickets informatiques », avec le titre « À numéroter », le résumé, le matériel, la priorité et le statut « Nouveau ».', garde: null, outils: ['SharePoint'] },
   { moment: 'Juste après', nature: 'auto', titre: 'Numéroter le ticket', role: 'Un flux Power Automate se déclenche à chaque nouvelle ligne et écrit le vrai numéro, fait de l’année et de l’identifiant SharePoint : T-2026-0004.', garde: 'Le numéro vient de SharePoint, jamais de l’IA : deux tickets ne peuvent pas avoir le même.', outils: ['Power Automate', 'SharePoint'] },
   { moment: 'Pour une facture', nature: 'auto', titre: 'Consulter le registre des factures', role: 'À partir du numéro de facture, l’outil lit le registre : statut, montant et date de paiement prévue. Une facture introuvable est dite introuvable.', garde: 'Il ne paie pas et ne débloque pas une facture.', outils: ['SharePoint'] },
   { moment: 'Toujours', nature: 'humain', titre: 'Laisser décider une personne', role: 'Un congé se valide avec le manager ; un changement de RIB passe par la comptabilité. Le Guichet oriente vers la bonne personne.', garde: 'Un RIB ne se change jamais sur simple mail, et il ne demande jamais un mot de passe.', outils: [] },
  ],
  etat: {
   date: '2026-12-19',
   termine: [
    'L’agent, ses consignes, ses cinq documents et ses deux outils SharePoint.',
    'Le flux Power Automate qui numérote chaque nouveau ticket.',
    'Le barème de 30 questions, et tous les fichiers pour reproduire le projet.',
   ],
   teste: [
    'Questions 1 à 10 du barème : 20/20, toutes sourcées (19/12).',
    'Un ticket réel ouvert puis numéroté T-2026-0004 ; le flux s’exécute en 1 seconde.',
    'Trois cas de facture justes : en validation, bloquée, introuvable.',
   ],
   deploye: [],
   pasEncore: [
    'L’agent est testé dans le volet d’aperçu de Copilot Studio : il n’est pas publié dans Teams.',
    'Les questions 11 à 30 du barème sont en cours de notation.',
    'Atelier Lumen est fictive : aucun vrai salarié ne s’en sert.',
   ],
  },
  incidents: [
   {
    date: '2026-12-19', statut: 'corrige',
    titre: 'Un ticket annoncé « n° 3 » au lieu de T-2026-0003',
    probleme: 'Au premier test réel, le ticket est bien arrivé dans SharePoint, mais son intitulé occupait la colonne du numéro, et l’agent annonçait « ticket n° 3 » : l’identifiant interne de SharePoint.',
    cause: 'Le numéro dépend de l’identifiant que SharePoint attribue à la création : l’agent ne peut pas le connaître avant que la ligne existe.',
    impact: 'Le salarié aurait reçu un numéro sans le format du support, donc impossible à suivre.',
    correction: 'L’outil crée désormais la ligne avec le titre « À numéroter », puis un flux Power Automate écrit le vrai numéro, T-AAAA-NNNN, juste après la création.',
    apprentissage: 'Ce qui doit être unique se calcule à la source, pas dans la tête de l’agent.',
    prevention: 'Le ticket suivant a été ouvert puis numéroté T-2026-0004, et chaque exécution du flux reste visible dans l’historique de Power Automate.',
   },
  ],
  suite: [
   'Noter les questions 11 à 30, puis rejouer les 30 après chaque amélioration.',
   'Le Facteur : lire les factures fournisseurs avec AI Builder, pour ne plus les ressaisir.',
   'Publier l’agent dans Teams, et mesurer le temps gagné dans le Mur des gains (Power BI).',
  ],
 },
};
