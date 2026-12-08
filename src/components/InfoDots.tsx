import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IS_DEMO } from '../lib/demo';
import { pageOf } from './Tour';

/**
 * Visite : une pastille « i » sur chaque élément de l'écran. La toucher ouvre son explication.
 * `page` = écran ('*' = partout), `sel` = sélecteur CSS, `has` = texte que l'élément doit contenir.
 */
interface Info { page: string; sel: string; has?: string; up?: number; t: string; d: string; l?: string }
// up = remonter de n parents (pour poser une seule pastille sur un groupe de boutons) ; l = liens avec les autres éléments.

const NAV = '.nav a, .nav-item, .tabbar a, .tabbar button, .more-grouped a';
export const INFOS: Info[] = [
  // ---- Partout : navigation et barre du haut
  { page: '*', sel: NAV, has: 'Accueil', t: 'Accueil', d: 'Le point d’entrée : Créer, Mes idées, et les idées à finir (épinglées puis les plus avancées).' },
  { page: '*', sel: NAV, has: 'Créer', t: 'Créer', d: 'Une phrase, une intuition ou un bout de script → l’assistant en tire plusieurs idées de vidéos. Tu gardes celles qui te plaisent : elles partent dans la Bibliothèque.' },
  { page: '*', sel: NAV, has: 'Idées', t: 'Idées', d: 'La Bibliothèque : toutes tes idées, rangées par étape (dans les nuages → à filmer → filmées).' },
  { page: '*', sel: NAV, has: 'Bibliothèque', t: 'Bibliothèque', d: 'Toutes tes idées, rangées par étape (dans les nuages → à filmer → filmées). C’est l’onglet « Idées » sur téléphone.' },
  { page: '*', sel: NAV, has: 'Bac à idées', t: 'Bac à idées', d: 'Colle une liste en vrac : l’assistant la découpe en idées séparées, triées de la plus rapide à la plus longue à réaliser.' },
  { page: '*', sel: NAV, has: 'Atelier', t: 'Atelier éditorial', d: 'Les outils pour creuser une idée : trouver des sources, construire l’angle, relire un script, écrire avec aide, tester l’idée.' },
  { page: '*', sel: NAV, has: 'Articles', t: 'Articles', d: 'Tes lectures et liens, rangés en dossiers. Un article peut nourrir la documentation d’une idée.' },
  { page: '*', sel: NAV, has: 'Documentation', t: 'Documentation', d: 'Sources et notes de lecture de chaque idée. Ce que tu y ranges est repris par l’assistant pour l’angle, la structure et le script.' },
  { page: '*', sel: NAV, has: 'Formats', t: 'Formats', d: 'Tes types de vidéos (durée, promesse, structure). L’assistant s’en sert pour proposer le bon format à chaque idée.' },
  { page: '*', sel: NAV, has: 'Filmothèque', t: 'Filmothèque', d: 'Les films et séries que tu cites, avec les idées et sources liées à chacun.' },
  { page: '*', sel: NAV, has: 'Planning', t: 'Planning', d: 'Place tes idées sur les semaines pour tenir ton rythme de publication.' },
  { page: '*', sel: NAV, has: 'Statistiques', t: 'Statistiques', d: 'Combien de temps une idée met à sortir, et à quelle étape elle bloque.' },
  { page: '*', sel: NAV, has: 'Améliorations', t: 'Améliorations', d: 'Les remarques notées sur l’app. Celles déjà prises en compte sont grisées.' },
  { page: '*', sel: NAV, has: 'Favoris', t: 'Favoris', d: 'Les idées épinglées, accessibles depuis le menu en un geste.' },
  { page: '*', sel: '.tabbar > button:last-of-type', t: 'Plus', d: 'Les autres écrans, rangés par usage : Écrire, Ressources, Suivre, et les Paramètres (IA, synchro, sauvegardes).' },
  { page: '*', sel: '.more-title', t: 'Le menu « Plus »', d: 'Tous les écrans qui n’ont pas de place en bas de l’écran, rangés en trois catégories selon ce que tu veux faire : écrire, te documenter, suivre ton rythme. Les Paramètres sont tout en bas.' },
  { page: '*', sel: '.more-group', has: 'Écrire', t: 'Catégorie Écrire', d: 'Les écrans où tu produis : vider ta tête dans le Bac à idées, puis creuser une idée dans l’Atelier (angle, structure, script).' },
  { page: '*', sel: '.more-group', has: 'Ressources', t: 'Catégorie Ressources', d: 'Tout ce qui nourrit tes vidéos : sources et notes (Documentation), lectures (Articles), films cités (Filmothèque), types de vidéos (Formats). L’assistant s’en sert quand il t’aide.' },
  { page: '*', sel: '.more-group', has: 'Suivre', t: 'Catégorie Suivre', d: 'Garder le cap : ce qui sort quand (Planning), ton rythme et ce qui bloque (Statistiques), et tes remarques sur l’app (Améliorations).' },
  { page: '*', sel: '.more-settings', t: 'Paramètres', d: 'Ta clé IA (Gemini gratuit), la synchronisation entre appareils, les sauvegardes. Dans la visite, une clé collée ici active la vraie IA partout.' },
  { page: '*', sel: '[aria-label="Rechercher"]', t: 'Rechercher', d: 'Retrouve n’importe quelle idée, source, film ou page en tapant quelques lettres (⌘ K sur ordinateur).' },
  { page: '*', sel: '[aria-label="Noter une amélioration"]', t: 'Noter une remarque', d: 'Depuis n’importe quel écran : note ce qui te gêne ou ce qui manque, avec une capture si besoin. Ça arrive dans « Améliorations ».' },
  { page: '*', sel: '[aria-label="Capturer une idée"]', t: 'Capturer une idée', d: 'Le « + » : note une idée en deux secondes, où que tu sois dans l’app. Elle part dans la Bibliothèque.' },
  { page: '*', sel: '.tour-help', t: 'Aide de l’écran', d: 'Relance l’explication pas à pas de l’écran où tu te trouves.' },

  // ---- Accueil
  { page: '', sel: '.entry-main', t: 'Créer', d: 'Le point de départ de l’app : une phrase, une intuition ou un bout de script, et l’assistant en tire des idées de vidéos avec leurs angles.', l: 'Les idées que tu gardes arrivent dans « Mes idées ».' },
  { page: '', sel: '.entry-actions .btn', has: 'Une phrase', t: 'Une phrase', d: 'Tu as une idée en tête : écris-la, l’assistant propose plusieurs idées et angles.' },
  { page: '', sel: '.entry-actions .btn', has: 'Plusieurs', t: 'Plusieurs à la fois', d: 'Grosse session : colle toutes tes notes d’un coup dans le Bac à idées, l’assistant les découpe et les trie.', l: 'Chaque idée retenue rejoint « Mes idées ».' },
  { page: '', sel: '.entry', has: 'Mes idées', t: 'Mes idées', d: 'Toutes tes idées, rangées par étape (la Bibliothèque). C’est là que tu reprends ce que tu as commencé.' },
  { page: '', sel: '.to-finish h3', up: 1, t: 'À finir', d: 'Tes idées en cours, pour reprendre là où tu t’es arrêté : d’abord celles que tu as épinglées, puis les plus avancées. Chaque ligne dit l’étape où tu t’es arrêté et ce qui vient ensuite.', l: 'Un tap ouvre la fiche. Les pourcentages sont ceux des cartes de « Mes idées ».' },
  { page: '', sel: '.tf-pin', t: 'Épingler', d: 'Mets une idée en priorité, même si elle est moins avancée : elle passe en tête de « À finir ».', l: 'C’est la même épingle que dans le menu de l’appui long sur une carte.' },
  { page: '', sel: '.tf-steps', t: 'Les 6 étapes', d: 'Idée → Documentation → Angle → Structure → Script → À filmer. En gris ce qui est fait, en cuivre l’étape en cours.' },
  { page: '', sel: '.card', has: 'Noter vite', t: 'Noter vite', d: 'Une observation en deux secondes, sans passer par Créer. « Enregistrer et développer » ouvre directement sa fiche.' },
  { page: '', sel: 'h2', has: 'Cette semaine', t: 'Objectif de la semaine', d: 'Tes publications prévues (longues et courtes). La barre se remplit toute seule quand une idée est filmée ou publiée.' },
  { page: '', sel: 'h2', up: 1, has: 'Reprendre une lecture', t: 'Reprendre une lecture', d: 'Les sources commencées (articles, livres, vidéos) pour continuer ta lecture.' },

  // ---- Créer
  { page: 'creer', sel: '.create-mode', t: 'Une phrase ou plusieurs', d: 'Une phrase : l’assistant en tire des idées. Plusieurs à la fois : passe au Bac à idées pour tout verser d’un coup.' },
  { page: 'bac', sel: '.create-mode', t: 'Une phrase ou plusieurs', d: 'Tu es dans le mode « plusieurs à la fois ». « Une phrase » revient à Créer.' },
  { page: 'creer', sel: 'textarea, .seed-folded', t: 'Ta phrase de départ', d: 'Une observation, une intuition, un bout de script. Plus c’est précis, plus les idées proposées sont justes.' },
  { page: 'creer', sel: '.chip', t: 'Options', d: 'Oriente la génération : nombre d’idées, format, ton. Facultatif.' },
  { page: 'creer', sel: '.btn', has: 'Générer', t: 'Générer des idées', d: 'L’assistant propose plusieurs idées de vidéos à partir de ta phrase. Sans clé IA dans la visite, la réponse est simulée.' },
  { page: 'creer', sel: '.btn', has: 'Développer', t: 'Développer', d: 'Garde l’idée et ouvre sa fiche pour la travailler tout de suite.' },
  { page: 'creer', sel: '.btn', has: 'plus tard', t: 'Garder pour plus tard', d: 'La range dans la Bibliothèque sans y travailler maintenant. Plusieurs idées gardées d’une même génération deviennent des variantes de la première.' },
  { page: 'creer', sel: '.btn', has: 'angle', t: 'Autres angles', d: 'Demande d’autres façons d’aborder la même idée.' },

  // ---- Bibliothèque
  { page: 'ideas', sel: '.btn', has: 'Nouvelle idée', t: 'Nouvelle idée', d: 'Crée une idée vide et ouvre sa fiche.' },
  { page: 'ideas', sel: '.stage-tabs', t: 'Les trois étapes', d: 'Dans les nuages (en travail), À filmer (script prêt), Filmées. Une idée change d’onglet toute seule quand tu la finalises ou la coches « filmée ».' },
  { page: 'ideas', sel: '.ic-num', t: 'Numéro', d: 'Le numéro de l’idée, dans l’ordre de création (#1 = la plus ancienne).' },
  { page: 'ideas', sel: '.ic-date', t: 'Dernière modification', d: 'Quand l’idée a été modifiée pour la dernière fois.' },
  { page: 'ideas', sel: '.idea-card', t: 'Une carte = une idée', d: 'Sa couleur dit son état, la barre et le % ce qui est fait, « manque » ce qu’il reste. Touche pour ouvrir. Appui long : la barre se remplit → menu à 0,5 s, déplacement à 1,1 s (glisse sur une autre idée pour en faire une variante).' },
  { page: 'ideas', sel: '.ic-drawer-btn', t: 'Tiroir des variantes', d: 'Les autres versions de cette idée (V2, V3…) rangées sous l’idée principale.' },
  { page: 'ideas', sel: 'details.filters', t: 'Filtres et tri', d: 'Par œuvre, par difficulté de documentation ; tri par activité, numéro, création ou priorité.' },
  { page: 'ideas', sel: '.legend', t: 'Légende des couleurs', d: 'Ce que veut dire chaque couleur de carte : à tourner, à finir, plus tard, début, partiel, avancé.' },

  // ---- Fiche d'une idée
  { page: 'idea', sel: '.title-field', t: 'Titre', d: 'Le titre de travail de l’idée. Modifiable à tout moment.' },
  { page: 'idea', sel: '.estimate-bar', t: 'Temps estimé', d: 'Tout le processus, en heures de travail : documentation, écriture (angle, structure, script), tournage, montage. Recalculé à chaque modification. « Ré-estimer avec l’IA » donne un avis plus fin.' },
  { page: 'idea', sel: '.guide-progress', t: 'Avancement', d: 'Les 6 étapes de l’idée. Chaque étape validée fait avancer la carte dans la Bibliothèque.' },
  { page: 'idea', sel: '.guide-head', has: 'L’idée', t: '1 · L’idée', d: 'Ton observation, l’œuvre concernée et le format. L’IA propose les formats qui collent.' },
  { page: 'idea', sel: '.guide-head', has: 'Documentation', t: '2 · Documentation', d: 'Range tes sources et notes. « ✦ Trouver des sources » cherche de vraies références sur le web.' },
  { page: 'idea', sel: '.guide-head', has: 'Angle', t: '3 · Angle', d: 'Le point de vue de la vidéo. L’IA propose des angles ; tu peux en combiner plusieurs.' },
  { page: 'idea', sel: '.guide-head', has: 'Structure', t: '4 · Structure', d: 'La vidéo découpée en temps forts minutés (en secondes). « ✓ Valider ce temps fort » le grise ; le modifier retire la validation.' },
  { page: 'idea', sel: '.guide-head', has: 'Script', t: '5 · Script', d: 'La version de l’IA et « Ma version », que tu réécris avec ta voix. Les versions précédentes sont gardées.' },
  { page: 'idea', sel: '.guide-head', has: 'Finaliser', t: '6 · Finaliser', d: 'Passe l’idée « À filmer » et prépare la fiche récap pour le tournage.' },
  { page: 'idea', sel: '.beat-text', t: 'Texte d’un temps fort', d: 'Ce qui est dit pendant ce passage. La durée à côté est en secondes.' },
  { page: 'idea', sel: '.beat-validate', t: 'Valider le temps fort', d: 'Date et grise le passage quand il est bon.' },
  { page: 'idea', sel: '.prompt', t: 'Demander à l’assistant', d: '« ✦ Demander » envoie la demande à l’IA et remplit la fiche. Sans IA, « Copier le prompt » te laisse passer par Gemini ou ChatGPT et coller la réponse.' },
  { page: 'idea', sel: 'h2', has: 'Plus d’infos', t: 'Plus d’infos', d: 'Durées réelles, journal des modifications, notes de lecture liées : l’historique de l’idée.' },
  { page: 'idea', sel: 'a[href$="/recap"]', t: 'Fiche récap', d: 'Tout ce qu’il faut pour tourner, sur une seule page.' },

  // ---- Récap
  { page: 'recap', sel: '.recap', t: 'Fiche récap', d: 'Hook, structure minutée, script, angle, sources. S’exporte en PDF ou s’imprime pour le tournage ou un monteur.' },

  // ---- Atelier
  { page: 'atelier', sel: '.tile', has: 'Trouver des sources', t: 'Trouver des sources', d: 'Quoi lire et regarder sur un film ou une technique, avec de vrais liens trouvés sur le web.' },
  { page: 'atelier', sel: '.tile', has: 'Construire', t: 'Construire mon idée', d: 'Pars de ton intuition et avance pas à pas : angle, infos manquantes, structure.' },
  { page: 'atelier', sel: '.tile', has: 'Relire', t: 'Relire mon script', d: 'Ce qui marche et ce qui manque dans ton script. Rien n’est réécrit à ta place.' },
  { page: 'atelier', sel: '.tile', has: 'Écrire', t: 'Écrire avec aide', d: 'Rédiger, reformuler un passage, comparer deux versions, estimer la durée orale.' },
  { page: 'atelier', sel: '.tile', has: 'Tester', t: 'Tester mon idée', d: 'Vérifie si ton angle tient : original, prouvé, intéressant ?' },
  { page: 'atelier', sel: 'h3', has: 'Choisis une idée', t: 'Idée travaillée', d: 'L’outil travaille sur cette idée et enregistre ses réponses dans sa fiche.' },

  // ---- Bac à idées
  { page: 'idea', sel: '.fast-btn', t: 'Tu l’as vu ou pas ?', d: 'Transforme cette idée en série de vidéos de 30 s : une scène par épisode. Tes observations deviennent tes premières scènes.' },
  { page: 'bac', sel: 'button', has: 'Développer dans Créer', t: 'Développer dans Créer', d: 'Envoie cette idée dans Créer : Gemini en tire aussitôt plusieurs idées et angles.' },
  { page: 'fast', sel: '.fast-legend', t: 'Tes scènes / celles de Gemini', d: 'Cuivre : les scènes que tu as écrites. Bleu : celles que Gemini propose à partir des tiennes. À vérifier dans le film avant de les garder.' },
  { page: 'fast', sel: '.fast-confirm', t: 'Confirmer la scène', d: 'Film, nom de la scène, ce qu’on voit, et l’idée d’où elle vient. L’épisode ne s’écrit qu’une fois la scène confirmée.' },
  { page: 'fast', sel: '.fast-meter', t: 'Le chrono', d: 'Secondes à l’oral, calculées sur ton débit (Paramètres). Au-delà de 30 s, il passe au rouge : coupe.' },
  { page: 'fast', sel: '.fast-hooks', t: 'Hooks A · B · C · D', d: 'Une proposition par famille de ta bible Reels : image, titre, face caméra, hybride. Touche-en un pour le prendre.' },
  { page: 'fast', sel: '.fast-block', t: 'Structure fixe', d: 'Hook → la scène → ce qu’on voit → pourquoi ça marche → relance. Le bloc « autre film » est facultatif.' },
  { page: 'bac', sel: 'textarea', t: 'Ta liste en vrac', d: 'Colle tes notes telles quelles. L’assistant les sépare en idées distinctes.' },
  { page: 'bac', sel: 'h2', up: 1, has: 'À trier', t: 'À trier', d: 'Les idées découpées, de la plus rapide à la plus longue. Garde-les (→ Bibliothèque) ou jette-les.' },
  { page: 'bac', sel: 'h2', up: 1, has: 'Mes idées en cours', t: 'Idées en cours', d: 'Tes idées existantes, pour voir si une nouvelle est en fait une variante.' },

  // ---- Documentation, Articles, Formats, Films
  { page: 'docs', sel: '.btn, button', has: '+ Source', t: 'Ajouter une source', d: 'Un article, une interview, un making-of : avec son lien et l’idée qu’il nourrit.' },
  { page: 'docs', sel: '.btn, button', has: 'Notes après lecture', t: 'Notes après lecture', d: 'Sépare les faits, tes interprétations et les hypothèses : l’assistant ne présentera jamais une hypothèse comme un fait.' },
  { page: 'docs', sel: '.btn, button', has: 'Notes libres', t: 'Notes libres', d: 'Pour tout ce qui ne vient pas d’une source précise.' },
  { page: 'articles', sel: 'h3', has: 'Ranger un article', t: 'Ranger un article', d: 'Colle un lien : il est classé dans un dossier et peut être relié à une idée.' },
  { page: 'formats', sel: 'h3', has: 'Caractéristiques', t: 'Caractéristiques', d: 'Durée, promesse au spectateur, structure type de ce format.' },
  { page: 'formats', sel: 'h3', has: 'Charge indicative', t: 'Charge indicative', d: 'Le temps moyen de documentation, tournage et montage pour ce format.' },
  { page: 'formats', sel: 'h2', up: 1, has: 'Idées dans ce format', t: 'Idées de ce format', d: 'Toutes les idées qui utilisent ce format.' },
  { page: 'films', sel: 'h2', up: 1, has: 'Idées associées', t: 'Idées associées', d: 'Les idées qui parlent de ce film.' },
  { page: 'films', sel: 'h2', up: 1, has: 'Sources liées', t: 'Sources liées', d: 'La documentation rangée pour ce film.' },

  // ---- Planning, Stats, Améliorations, Paramètres
  { page: 'planning', sel: 'h2', up: 1, has: 'Planifiées', t: 'Planifiées', d: 'Les idées placées sur une semaine de publication.' },
  { page: 'planning', sel: 'h2', up: 1, has: 'Suggestions', t: 'Suggestions', d: 'Les idées prêtes ou presque, proposées pour remplir les semaines vides.' },
  { page: 'planning', sel: 'summary', up: 1, has: 'Modifier les objectifs', t: 'Objectifs', d: 'Combien de vidéos longues et courtes par semaine. C’est ce qui remplit la barre de l’Accueil.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'Délais', t: 'Délais', d: 'Combien de jours entre l’idée et la publication.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'Étapes qui ralentissent', t: 'Étapes qui ralentissent', d: 'Où tes idées restent bloquées le plus longtemps.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'En attente', t: 'En attente', d: 'Les idées qui n’ont pas bougé depuis longtemps.' },
  { page: 'ameliorations', sel: 'h2', has: 'À traiter', t: 'À traiter', d: 'Les remarques pas encore prises en compte.' },
  { page: 'settings', sel: 'h3', has: 'Gemini', t: 'Clé Gemini', d: 'Gratuite. Colle-la ici pour que l’assistant réponde pour de vrai dans toute la visite. Elle reste sur cet appareil, dans la visite seulement.' },
  { page: 'settings', sel: 'h3', has: 'Sauvegardes', t: 'Sauvegardes', d: 'Copies automatiques locales, et restauration d’un fichier exporté.' },
  // ---- Compléments : tout ce qui restait sans explication
  { page: '', sel: 'a', has: 'Planning →', t: 'Vers le Planning', d: 'Ouvre le Planning pour placer tes idées sur les semaines.', l: 'L’objectif affiché ici se règle dans Planning → « Modifier les objectifs ».' },
  { page: '', sel: '.list a', t: 'Une lecture en cours', d: 'Touche pour reprendre cette lecture dans la Documentation.', l: 'Les notes que tu y prends nourrissent la fiche de l’idée liée.' },
  { page: 'ideas', sel: 'input', t: 'Rechercher une idée', d: 'Filtre les cartes en direct par mot du titre, de l’œuvre ou du format.' },
  { page: 'ideas', sel: 'button', has: 'variante', t: 'Ouvrir le tiroir', d: 'Déplie les variantes de cette idée. Chacune s’ouvre comme une idée normale.', l: 'Pour créer une variante : appui long sur une carte puis glisse-la sur une autre, ou garde plusieurs idées d’une même génération dans Créer.' },
  { page: 'idea', sel: 'a', has: '← Idées', t: 'Retour', d: 'Revient à la Bibliothèque.' },
  { page: 'idea', sel: 'a', has: 'Ouvrir dans l’atelier', t: 'Ouvrir dans l’Atelier', d: 'Travaille cette idée avec les outils de l’Atelier (sources, angle, relecture, test).', l: 'Ce que tu fais dans l’Atelier est enregistré dans cette fiche.' },
  { page: 'idea', sel: 'button', has: 'Corbeille', t: 'Corbeille', d: 'Met l’idée à la corbeille. Elle reste récupérable dans Paramètres → Corbeille.' },
  { page: 'idea', sel: 'input[type="checkbox"]', up: 1, t: 'Filmée', d: 'Coche quand la vidéo est tournée.', l: 'La carte passe dans l’onglet « Filmées » de la Bibliothèque et compte pour ton objectif de la semaine.' },
  { page: 'idea', sel: 'button', has: 'Remettre dans les nuages', t: 'Remettre dans les nuages', d: 'Renvoie l’idée en travail, si tu veux la reprendre.', l: 'La carte repasse dans l’onglet « Dans les nuages » de la Bibliothèque.' },
  { page: 'idea', sel: 'summary', up: 1, has: 'Changer le statut à la main', t: 'Statut à la main', d: 'Idée → Documentation → Angle → Structure → Script → En production → Réalisée → Publiée. D’habitude il avance tout seul ; ici tu le forces.', l: 'Le statut décide de la couleur de la carte, de son onglet dans la Bibliothèque et des Statistiques.' },
  { page: 'idea', sel: 'summary', up: 1, has: 'Parcours et dates', t: 'Parcours et dates', d: 'La date de passage à chaque étape. Tu peux en ajouter ou corriger une.', l: 'Sert aux Statistiques (délais, étapes qui ralentissent).' },
  { page: 'idea', sel: 'h3', has: 'Durées (calendaires)', t: 'Durées', d: 'Le nombre de jours passés à chaque étape, calculé depuis les dates.' },
  { page: 'idea', sel: 'summary', up: 1, has: 'Temps réellement travaillé', t: 'Temps travaillé', d: 'Lance le chronomètre quand tu travailles l’idée, ou ajoute des minutes à la main, par activité (documentation, écriture, tournage, montage).', l: 'Comparé au temps estimé en haut de la fiche, et repris dans les Statistiques.' },
  { page: 'idea', sel: 'summary', up: 1, has: 'Commentaires', t: 'Commentaires et orientation', d: 'Note pourquoi tu as changé d’angle ou de format : tu t’en souviendras dans trois semaines.', l: 'Apparaît dans le journal de l’idée.' },
  { page: 'atelier', sel: 'select', t: 'Idée travaillée', d: 'Choisis l’idée sur laquelle l’outil travaille.', l: 'Les réponses sont enregistrées dans la fiche de cette idée.' },
  { page: 'atelier', sel: 'button', has: 'Enregistrer mon idée', t: 'Enregistrer et continuer', d: 'Crée l’idée à partir de ton intuition et passe à l’étape suivante de l’outil.', l: 'La nouvelle idée apparaît dans la Bibliothèque.' },
  { page: 'bac', sel: 'button', has: 'Analyser et classer', t: 'Analyser et classer', d: 'L’assistant découpe ta liste en idées séparées et estime le temps de chacune.' },
  { page: 'bac', sel: 'button', has: 'Tout transformer', t: 'Tout transformer en idées', d: 'Crée toutes les idées à trier d’un coup.', l: 'Elles arrivent dans la Bibliothèque, « Dans les nuages ».' },
  { page: 'bac', sel: 'button', has: 'Créer l’idée et l’ouvrir', t: 'Créer et ouvrir', d: 'Crée cette idée et ouvre sa fiche pour la travailler.' },
  { page: 'bac', sel: 'button', has: 'Ignorer', t: 'Ignorer', d: 'Écarte cette idée. Elle reste dans « Déjà traitées ».' },
  { page: 'bac', sel: 'button', has: 'Estimer les', t: 'Estimer', d: 'Calcule le temps de réalisation des idées qui n’en ont pas encore, pour les trier.' },
  { page: 'bac', sel: 'summary', up: 1, has: 'Texte d’origine', t: 'Texte d’origine', d: 'Ce que tu avais collé, tel quel.' },
  { page: 'docs', sel: 'button', has: 'Sources', up: 1, t: 'Les trois rayons', d: 'Sources (articles, interviews, vidéos), Notes de lecture, Documents locaux (fichiers sur l’appareil).', l: 'Tout ce qui est relié à une idée apparaît dans l’étape Documentation de sa fiche.' },
  { page: 'docs', sel: 'input', t: 'Rechercher', d: 'Par titre, auteur ou thème.' },
  { page: 'docs', sel: 'button', has: 'À lire (', up: 1, t: 'État de lecture', d: 'À lire, En cours, Lu, À approfondir : filtre tes sources selon où tu en es.', l: 'Les lectures « En cours » reviennent sur l’Accueil (« Reprendre une lecture »).' },
  { page: 'articles', sel: 'select', t: 'Dans quelle idée ?', d: 'Relie l’article à une idée (ou laisse-le « sans idée »).', l: 'L’article apparaît alors dans la Documentation de cette idée.' },
  { page: 'articles', sel: 'input', t: 'Coller un lien', d: 'Colle un ou plusieurs liens d’articles, puis « + Ranger ».' },
  { page: 'articles', sel: 'button', has: 'À lire', up: 1, t: 'Filtrer', d: 'Tous, à lire, ou déjà lus.' },
  { page: 'articles', sel: 'a', has: '📁', t: 'Un dossier = une idée', d: 'Les articles rangés pour cette idée. Touche le titre pour ouvrir l’idée.' },
  { page: 'articles', sel: 'button', has: '✦', t: 'Résumer avec l’IA', d: 'L’assistant résume l’article en notes de lecture.', l: 'Les notes vont dans la Documentation de l’idée.' },
  { page: 'articles', sel: 'button', has: '⇄', t: 'Déplacer', d: 'Range l’article dans une autre idée.' },
  { page: 'articles', sel: 'button', has: 'Idées sans article', t: 'Idées sans article', d: 'Les idées qui n’ont encore aucune lecture : bon point de départ pour te documenter.' },
  { page: 'formats', sel: 'button', has: 'Format personnel', t: 'Format personnel', d: 'Crée ton propre type de vidéo (durée, promesse, structure).', l: 'Il sera proposé aux idées et utilisé par l’assistant.' },
  { page: 'films', sel: 'input', t: 'Ajouter un film', d: 'Tape le titre d’un film ou d’une série que tu cites.' },
  { page: 'films', sel: 'button', has: 'Partiellement vu', up: 1, t: 'Vu ou pas', d: 'Filtre selon ce que tu as déjà vu.' },
  { page: 'planning', sel: 'button', has: '←', up: 1, t: 'Changer de semaine', d: 'Avance ou recule semaine par semaine.' },
  { page: 'planning', sel: 'select', t: 'Compter à la publication ou à la réalisation', d: 'Choisis ce qui remplit l’objectif : la vidéo publiée, ou simplement tournée.', l: 'Change la barre de l’Accueil.' },
  { page: 'planning', sel: 'h2', up: 1, has: 'Terminées cette semaine', t: 'Terminées cette semaine', d: 'Ce qui compte déjà pour l’objectif de la semaine.' },
  { page: 'planning', sel: 'button', has: 'Techniques', up: 1, t: 'Filtrer les suggestions', d: 'Longues, courtes ou techniques.' },
  { page: 'planning', sel: 'button', has: 'Planifier', t: 'Planifier', d: 'Place cette idée dans la semaine affichée.', l: 'Elle apparaît dans « Planifiées » et compte pour l’objectif.' },
  { page: 'stats', sel: 'select', up: 1, t: 'Filtres', d: 'Par œuvre, format, période, difficulté, statut ou temps de production : toutes les statistiques se recalculent.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'Réalisées le plus rapidement', t: 'Les plus rapides', d: 'Les idées sorties le plus vite : de bons modèles à suivre.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'Le plus de documentation', t: 'Le plus documentées', d: 'Les idées avec le plus de sources et de notes.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'Formats les plus rapides', t: 'Formats rapides', d: 'Les formats qui se réalisent le plus vite, pour publier régulièrement.' },
  { page: 'stats', sel: 'h2', up: 1, has: 'Toutes les idées', t: 'Toutes les idées', d: 'Le parcours de chaque idée, étape par étape.' },
  { page: 'ameliorations', sel: 'button', has: 'Gêne', up: 1, t: 'Type de remarque', d: 'Idée d’amélioration, gêne, ou bug.' },
  { page: 'ameliorations', sel: 'textarea', t: 'Ta remarque', d: 'Écris ou dicte ce que tu voudrais changer.' },
  { page: 'ameliorations', sel: 'select', t: 'Écran concerné', d: 'Sur quel écran porte la remarque.' },
  { page: 'ameliorations', sel: 'button', has: 'Photo', t: 'Photo', d: 'Joins une capture d’écran pour montrer le problème.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Assistant IA', t: 'Assistant IA', d: 'Choisis l’IA et colle sa clé. Gemini est gratuit (aistudio.google.com/apikey).', l: 'Active tous les boutons ✦ de l’app : Créer, fiche d’une idée, Atelier, Bac, Articles.' },
  { page: 'settings', sel: 'input', has: '', t: 'Clé', d: 'Colle la clé ici puis « Connecter ». Elle reste sur cet appareil.' },
  { page: 'settings', sel: 'h3', up: 1, has: 'Tester l’assistant', t: 'Tester', d: 'Vérifie que la clé marche.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Synchronisation', t: 'Synchronisation', d: 'Retrouve les mêmes idées sur téléphone et ordinateur (facultatif, désactivée dans la visite).' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Options payantes', t: 'ChatGPT ou Claude', d: 'D’autres IA payantes, pour plus tard.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Mémoire et confidentialité', t: 'Mémoire', d: 'Ce que l’assistant garde en tête sur ta façon d’écrire.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Sauvegarde et restauration', t: 'Sauvegarde', d: 'Exporte tout dans un fichier, ou restaure-le.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Corbeille', t: 'Corbeille', d: 'Les idées supprimées, récupérables.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Préférences', t: 'Préférences d’écriture', d: 'Ton, vocabulaire, mots à éviter.', l: 'L’assistant les respecte quand il écrit un script.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'Stockage', t: 'Stockage', d: 'La place utilisée sur l’appareil.' },
  { page: 'settings', sel: 'summary', up: 1, has: 'hors ligne', t: 'Hors ligne', d: 'L’app marche sans réseau ; seule l’IA a besoin d’internet.' },
  { page: 'atelier', sel: 'h3', up: 1, has: 'Écris ou dicte', t: 'Ton intuition', d: 'Écris ou dicte (🎙) une intuition, un hook ou une observation. L’outil part de là.', l: 'Devient une idée de la Bibliothèque quand tu l’enregistres.' },
  { page: '*', sel: 'button', has: 'Dicter', t: 'Dicter', d: 'Parle au lieu d’écrire : le texte se remplit tout seul (micro de l’appareil).' },
  { page: 'articles', sel: 'input[placeholder*="Colle le lien"]', up: 1, t: 'Ranger un article', d: 'Colle un ou plusieurs liens, un titre si tu veux, puis « + Ranger ».', l: 'Choisis l’idée dans la liste à côté : l’article rejoint sa Documentation.' },
  { page: 'articles', sel: 'input[placeholder*="Chercher"]', t: 'Chercher un article', d: 'Par titre ou par site.' },
  { page: 'articles', sel: 'button', has: 'En cours', t: 'État d’un article', d: 'Touche pour passer de « à lire » à « en cours » puis « lu ».', l: 'Les articles en cours reviennent sur l’Accueil (« Reprendre une lecture »).' },
  { page: 'articles', sel: 'a', has: '↗', t: 'Ouvrir l’article', d: 'Ouvre la page d’origine dans un nouvel onglet.' },
  { page: 'articles', sel: 'a', has: 'notes', t: 'Notes de lecture', d: 'Les notes prises sur cet article.', l: 'Elles s’affichent aussi dans la fiche de l’idée, étape Documentation.' },
  { page: 'articles', sel: 'button', has: 'Résumer les', t: 'Résumer en lot', d: 'L’assistant résume d’un coup tous les articles du dossier qui n’ont pas encore de notes.' },
  { page: 'films', sel: 'input[placeholder*="Ajouter"]', up: 1, t: 'Ajouter un film', d: 'Tape le titre d’un film ou d’une série que tu cites, puis « Ajouter ».', l: 'Tu pourras ensuite le relier à tes idées.' },
  { page: 'films', sel: 'input[placeholder="Rechercher"]', t: 'Rechercher un film', d: 'Retrouve un film de ta Filmothèque.' },
  { page: 'planning', sel: 'input', t: 'Semaine', d: 'Choisis directement une date.' },
  { page: 'ameliorations', sel: 'button', has: 'Noter', t: 'Noter', d: 'Enregistre la remarque.', l: 'Elle apparaît dans « À traiter » ; grisée une fois prise en compte.' },
  { page: 'settings', sel: 'button', has: 'Tester', t: 'Tester la clé', d: 'Envoie une petite question à l’IA pour vérifier que la clé marche.' },
];

// Liens entre éléments pour les entrées principales (affichés sous l'explication).
const LINKS: Record<string, string> = {
  'Capture rapide': 'L’idée part dans la Bibliothèque ; « Enregistrer et développer » ouvre directement sa fiche.',
  'Ta phrase de départ': 'Les idées générées arrivent dans la Bibliothèque quand tu les gardes.',
  'Garder pour plus tard': 'Visible dans la Bibliothèque, dans le tiroir de variantes de l’idée principale.',
  'Les trois étapes': 'Une idée passe « À filmer » quand tu la finalises dans sa fiche, puis « Filmées » quand tu la coches.',
  'Une carte = une idée': 'Touche-la → sa fiche. Ses couleurs suivent la légende en bas.',
  'Temps estimé': 'Les estimations servent aussi à trier le Bac à idées et à proposer quoi faire sur l’Accueil.',
  '2 · Documentation': 'Reprend les sources et notes rangées dans Documentation et Articles.',
  '6 · Finaliser': 'La carte passe dans « À filmer » et la fiche récap est prête.',
  'Objectif de la semaine': 'Se règle dans le Planning.',
  'Quoi faire aujourd’hui ?': 'Ouvre directement la bonne étape de la bonne fiche.',
  'Tiroir des variantes': 'Une variante peut redevenir principale depuis le menu (appui long).',
};

const KEY = 'cil.infodots';
// Éléments à l'écran ou proches (une hauteur d'écran autour) : les pastilles sont déjà là quand on fait défiler.
const visible = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > -window.innerHeight && r.top < window.innerHeight * 2 && r.right > 0 && r.left < window.innerWidth;
/** Élément dans une barre fixe (haut, bas, menu Plus, bandeau) : sa pastille reste fixe à l'écran. */
const inFixed = (el: Element) => { for (let e: Element | null = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
/** f = dans une barre fixe ; b = distance au bas de l'écran (barres du bas : suit la barre de Safari qui grandit ou rétrécit). */
type Dot = { i: number; x: number; y: number; f: boolean; b?: number };

export function InfoDots() {
  const [on, setOn] = useState(() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } });
  const [dots, setDots] = useState<Dot[]>([]);
  const [open, setOpen] = useState<{ i: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const t = (e: Event) => { const v = (e as CustomEvent<boolean>).detail; setOn(v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* */ } };
    window.addEventListener('cil-infodots', t);
    return () => window.removeEventListener('cil-infodots', t);
  }, []);

  useEffect(() => {
    if (!IS_DEMO || !on) { setDots([]); return; }
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (document.querySelector('.tour-bubble:not(.info-bubble), .modal, .palette')) { setDots([]); return; }
        const here = pageOf(location.hash);
        const out: Dot[] = [];
        const used = new Set<Element>();
        const sheet = document.querySelector('.more-sheet'); // menu « Plus » ouvert : seulement ses éléments
        INFOS.forEach((info, i) => {
          if (info.page !== '*' && info.page !== here) return;
          let el = [...document.querySelectorAll(info.sel)].find((e) => !used.has(e) && (!sheet || sheet.contains(e)) && (!info.has || e.textContent?.includes(info.has)) && visible(e.getBoundingClientRect()));
          if (!el) return;
          for (let n = 0; n < (info.up ?? 0) && el.parentElement; n++) el = el.parentElement;
          used.add(el);
          const r = el.getBoundingClientRect();
          const f = inFixed(el);
          // Hors barres fixes : coordonnées de la page, la pastille défile avec le contenu (pas de décalage au glisser).
          const mr = (document.querySelector('.main') ?? document.body).getBoundingClientRect();
          const cx = Math.min(Math.max(r.right - 9, 10), window.innerWidth - 12);
          // Contenu : coordonnées dans .main (la pastille défile avec la page et passe sous les barres). Barres : coordonnées écran.
          const x = f ? cx : cx - mr.left, y = f ? Math.max(r.top + 3, 8) : r.top + 3 - mr.top;
          if (out.some((d) => d.f === f && Math.abs(d.x - x) < 18 && Math.abs(d.y - y) < 18)) return;
          const b = f && r.top > window.innerHeight / 2 ? window.innerHeight - (r.top + 3) : undefined;
          out.push({ i, x, y, f, b });
        });
        setDots(out);
      });
    };
    measure();
    const iv = setInterval(measure, 700);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    window.addEventListener('hashchange', measure);
    return () => { clearInterval(iv); cancelAnimationFrame(raf); window.removeEventListener('scroll', measure, true); window.removeEventListener('resize', measure); window.removeEventListener('hashchange', measure); };
  }, [on]);

  useEffect(() => { const c = () => setOpen(null); window.addEventListener('hashchange', c); window.addEventListener('scroll', c, { passive: true }); return () => { window.removeEventListener('hashchange', c); window.removeEventListener('scroll', c); }; }, []);

  if (!IS_DEMO || !on) return null;
  const vw = window.innerWidth, vh = window.innerHeight, W = Math.min(320, vw - 32);
  const info = open ? INFOS[open.i] : null;
  const bubble: React.CSSProperties | undefined = open ? {
    width: W, left: Math.min(Math.max(16, open.x - W + 20), vw - W - 16),
    ...(open.y < vh - 260 ? { top: open.y + 22 } : { bottom: vh - open.y + 10 }),
  } : undefined;
  const dotBtn = (d: Dot) => (
    <button key={d.i} className={`info-dot${open?.i === d.i ? ' on' : ''}`} style={d.f ? { position: 'fixed', left: d.x - 9, ...(d.b !== undefined ? { bottom: d.b - 9 } : { top: d.y - 9 }) } : { position: 'absolute', left: d.x - 9, top: d.y - 9, zIndex: 5 }}
      aria-label={`Explication : ${INFOS[d.i].t}`}
      onClick={(e) => { e.stopPropagation(); const bb = e.currentTarget.getBoundingClientRect(); setOpen(open?.i === d.i ? null : { i: d.i, x: bb.left + 9, y: bb.top + 9 }); }}>i</button>
  );
  return createPortal(
    <>
      {dots.filter((d) => d.f).map(dotBtn)}
      {createPortal(<>{dots.filter((d) => !d.f).map(dotBtn)}</>, document.querySelector('.main') ?? document.body)}
      {info && (
        <>
          <div className="info-catch" onClick={() => setOpen(null)} />
          <div className="tour-bubble info-bubble" style={bubble} role="dialog" aria-label={info.t}>
            <div className="tour-head"><h3 style={{ margin: 0 }}>{info.t}</h3><button className="icon-btn" aria-label="Fermer" onClick={() => setOpen(null)}><X size={16} /></button></div>
            <p style={{ marginTop: 6 }}>{info.d}</p>
            {(info.l ?? LINKS[info.t]) && <p className="info-link">↔ {info.l ?? LINKS[info.t]}</p>}
          </div>
        </>
      )}
    </>,
    document.body,
  );
}
