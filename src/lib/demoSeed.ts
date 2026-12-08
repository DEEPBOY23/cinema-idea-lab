// @ts-nocheck
// Données d'exemple de la visite (copiées des maquettes). Elles ne vivent que dans la base « visite ».
import { db } from '../db';

/** Idées générées « simulées » renvoyées par Créer pendant la visite. */
export const DEMO_GENERATED = [
      { title: 'Le corail, couleur de la présence', summary: 'La couleur dit quand Theodore se sent accompagné.', angles: ['Le corail apparaît quand Samantha parle', 'Les scènes seules sont désaturées', 'Hypothèse : la couleur remplace le contrechamp'], formats: [{ formatId: 'fmt-color-stories', fit: 'high', reason: 'Une couleur, une émotion', angle: '' }], estimate: { level: 'light', docHours: 1, shootHours: 1, editHours: 1.5, totalHours: 3.5, why: 'Extraits faciles à trouver' }, structure: { hook: 'Regarde la chemise de Theodore.', intro: 'Dans Her, le corail est partout… sauf à un moment précis.', angles: ['Le corail suit la voix de Samantha', 'Seul, le cadre se vide de couleur'], contradiction: 'On peut aussi y voir une simple charte de costumes.', conclusion: 'La couleur joue le rôle d’un personnage invisible.' }, searches: ['Hoyte van Hoytema Her interview color', 'Her costume designer coral'] },
      { title: 'Filmer quelqu’un qui n’existe pas', summary: 'Comment on cadre un dialogue avec une voix.', angles: ['Pas de contrechamp', 'Le visage comme écran'], formats: [], estimate: { level: 'moderate', docHours: 2, shootHours: 2, editHours: 3, totalHours: 7, why: '' }, structure: { hook: 'Il parle à quelqu’un. Mais où est-elle ?', intro: '', angles: [], contradiction: '', conclusion: '' }, searches: [] },
    ];

export async function seedDemo() {
  if (await db.ideas.count()) { await seedFast(); return; }
  await seedMain();
  {
    const now = Date.now();
    const base = { workIds: [], category: 'analyse', createdAt: now, updatedAt: now, lastActivityAt: now, status: 'angle', observation: 'Dans Her, tout le monde porte du corail sauf quand Theodore est seul.', angle: '', hook: '', angles: [], structure: [], script: '', missingInfo: '', avDifficulty: 2, comments: [], formatId: 'fmt-color-stories' };
    await db.ideas.bulkPut([
      { ...base, id: 'sib1', title: 'Le corail, couleur de la présence', priority: 2, paused: false, finalizedAt: now, hook: 'Regarde la chemise de Theodore.', angle: 'Le corail apparaît quand Samantha parle',
        structure: [
          { id: 'b1', label: 'Hook', seconds: 5, content: 'Regarde la chemise de Theodore.' },
          { id: 'b2', label: 'Intro', seconds: 8, content: 'Dans Her, le corail est partout… sauf à un moment précis.' },
          { id: 'b3', label: 'Angle 1', seconds: 14, content: 'Le corail suit la voix de Samantha.' },
          { id: 'b4', label: 'Contradiction', seconds: 7, content: 'On peut aussi y voir une simple charte de costumes.' },
          { id: 'b5', label: 'Conclusion / complément', seconds: 6, content: 'La couleur joue le rôle d’un personnage invisible.' }],
        scriptAI: 'Regarde la chemise de Theodore.\nCorail. Comme les murs, comme la lumière.\nDans Her, cette couleur est partout… sauf quand il est seul.\nHypothèse : la couleur remplace le contrechamp. Samantha n’a pas de corps, alors le film lui donne une teinte.\nOn peut y voir une simple charte de costumes — mais regarde quand elle se tait.\nLa couleur devient un personnage.' },
      { ...base, id: 'sib3', title: 'Le corail, couleur de la présence — Filmer une voix', priority: 2, paused: false, importance: 'tourner', hook: 'Il parle à quelqu’un. Mais où est-elle ?', angle: 'Pas de contrechamp', createdAt: now - 5000 },
      { ...base, id: 'sib2', title: 'Le corail, couleur de la présence — Les scènes seules sont désaturées', priority: 3, paused: true },
    ]);
  }
}

async function seedMain() {
  const D = 86400000, now = Date.now();
  const id = () => crypto.randomUUID();
  const W = (title, year, director, seen, extra = {}) => ({ id: id(), title, year, director, kind: 'film', seen, notes: '', scenes: '', createdAt: now, updatedAt: now, ...extra });
  const her = W('Her', 2013, 'Spike Jonze', 'seen', { seenDate: '2025-03-14', notes: 'Palette chaude omniprésente, très peu de bleu.', scenes: 'La scène de la plage (≈ 1 h 10).\nLe métro, quand Theodore parle à Samantha.' });
  const mood = W('In the Mood for Love', 2000, 'Wong Kar-wai', 'seen');
  const br = W('Blade Runner 2049', 2017, 'Denis Villeneuve', 'partial');
  const drive = W('Drive', 2011, 'Nicolas Winding Refn', 'unseen');
  await db.works.bulkAdd([her, mood, br, drive]);

  const sugg = (formats, total) => ({ formats, estimate: { level: 'moderate', docHours: Math.round(total * 0.4 * 2) / 2, shootHours: Math.round(total * 0.2 * 2) / 2, editHours: Math.round(total * 0.4 * 2) / 2, totalHours: total, why: 'Estimation d’exemple.' }, source: 'local', at: now });
  const mk = async (o, age, steps) => {
    const created = now - age * D - 12 * D;
    const i = { id: id(), workIds: [], category: 'analyse', createdAt: created, updatedAt: now - age * D, lastActivityAt: now - age * D, status: steps.at(-1)?.[0] ?? 'idea', observation: '', angle: '', hook: '', angles: [], structure: [], script: '', missingInfo: '', priority: 2, avDifficulty: 2, paused: false, comments: [], ...o };
    await db.ideas.add(i);
    await db.events.add({ id: id(), ideaId: i.id, type: 'created', at: created });
    let prev = 'idea';
    for (const [to, d] of steps) { await db.events.add({ id: id(), ideaId: i.id, type: 'status', from: prev, to, at: created + d * D }); prev = to; }
    return i;
  };
  const beats = [['Hook : la couleur à l’écran', 5], ['Première apparition', 12], ['Transformation', 18], ['Ce que ça raconte', 15], ['Chute / ouverture', 6]].map(([label, seconds]) => ({ id: id(), label, seconds, content: 'intention de ce temps fort' }));
  const main = await mk({
    title: 'Le corail qui suit Theodore', workIds: [her.id], formatId: 'fmt-color-stories', priority: 1,
    observation: 'Dans Her, le corail et le rouge accompagnent Theodore. Hypothèse : la couleur remplace la présence physique de Samantha.',
    angle: 'La couleur comme corps absent', hook: 'Et si le personnage principal de Her était une couleur ?',
    angles: [{ id: id(), text: 'La couleur comme corps absent', chosen: true, origin: 'moi' }, { id: id(), text: 'Un futur sans bleu', chosen: false, origin: 'claude' }],
    structure: beats, research: { level: 'moderate', justification: 'intention à sourcer', sourcesNeeded: 'interview du chef opérateur', missing: 'confirmer le choix de palette', docHours: 3, shootHours: 1, editHours: 3 },
    suggestions: { formats: [{ formatId: 'fmt-color-stories', fit: 'high', reason: 'Une couleur porte le récit du début à la fin.', angle: 'La couleur comme corps absent', structureName: 'Évolution' }, { formatId: 'fmt-feel-the-frame', fit: 'conditional', reason: 'Possible si on se concentre sur la solitude de Theodore.', angle: 'Être seul dans un monde chaud' }], estimate: { level: 'moderate', docHours: 3, shootHours: 1, editHours: 3, totalHours: 7, why: 'Intention à documenter, extraits comparatifs.' }, source: 'ia', model: 'démo', at: now },
    comments: [{ id: id(), at: now - D, text: 'Revoir la scène de la plage avant d’écrire.' }],
  }, 2, [['documentation', 1], ['angle', 5], ['structure', 9]]);
  await seedFast();
  const scripted = await mk({ title: 'Un couloir, un ralenti', workIds: [mood.id], formatId: 'fmt-feel-the-frame', script: 'Regarde ce couloir. Il est étroit, rouge, et la caméra ralentit. Wong Kar-wai ne filme pas deux amoureux : il filme deux personnes qui n’ont pas le droit de l’être. Chaque passage dans ce couloir est une occasion manquée. Le ralenti étire ce moment interdit, et la musique revient comme un souvenir. À la fin, on comprend que le couloir était le seul endroit où ils pouvaient se frôler.', suggestions: sugg([{ formatId: 'fmt-feel-the-frame', fit: 'high', reason: 'émotion portée par le cadre et le rythme', angle: '' }], 5) }, 14, [['documentation', 1], ['angle', 4], ['structure', 6], ['script', 8]]);
  await mk({ title: 'Règle des 180° brisée', formatId: 'fmt-visual-rule', suggestions: sugg([{ formatId: 'fmt-visual-rule', fit: 'high', reason: '', angle: '' }], 3) }, 30, []);
  await mk({ title: 'Plan d’ouverture du désert', workIds: [br.id], formatId: 'fmt-one-shot' }, 60, [['documentation', 2]]);
  await mk({ title: 'Focale 24 vs 85 mm', formatId: 'fmt-experiments', category: 'technique' }, 1, [['documentation', 1], ['structure', 3], ['production', 5], ['done', 7], ['published', 9]]);
  await mk({ title: 'Lumière néon', workIds: [br.id], formatId: 'fmt-creative-decisions' }, 3, [['documentation', 1], ['angle', 3], ['structure', 6], ['production', 8], ['done', 9]]);
  await db.sessions.bulkAdd([
    { id: id(), ideaId: main.id, phase: 'documentation', start: now - 3 * D, minutes: 95 },
    { id: id(), ideaId: main.id, phase: 'ecriture', start: now - 2 * D, minutes: 40 },
  ]);

  const source = { id: id(), title: 'Exemple de source à vérifier', url: 'https://theasc.com', author: 'Auteur', media: 'American Cinematographer', date: '2014', type: 'Interview directeur photo', topics: ['couleur', 'palette'], interest: 'Pourrait confirmer l’intention de palette.', minutes: 15, state: 'reading', access: 'unverified', ideaIds: [main.id], workIds: [her.id], createdAt: now, updatedAt: now };
  await db.sources.bulkAdd([source,
    { ...source, id: id(), title: 'Analyse de mise en scène', state: 'toread', type: 'Analyse de mise en scène', access: 'verified' },
    { ...source, id: id(), title: 'Making-of', state: 'read', type: 'Making-of / BTS' },
    { ...source, id: id(), title: 'Le rouge chez Wong Kar-wai', url: 'https://example.org/wkw-rouge', state: 'toread', ideaIds: [scripted.id], workIds: [] },
    { ...source, id: id(), title: 'Ralenti et mémoire', url: 'https://example.org/ralenti', state: 'deepen', ideaIds: [scripted.id], workIds: [] },
    { ...source, id: id(), title: 'Article à ranger', url: 'https://example.org/a-ranger', state: 'toread', ideaIds: [], workIds: [] }]);
  const note = { id: id(), sourceId: source.id, ideaId: main.id, title: 'Notes — palette de Her', learned: 'Ce que j’ai appris en lisant.', surprised: 'Ce qui m’a surpris.', observations: 'Mes propres observations.', rewatch: 'Scène de la plage.', toVerify: 'Le bleu a-t-il été évité volontairement ?', toDeepen: 'Lien entre couleur et voix.', claims: [{ id: id(), text: 'Exemple de fait documenté', nature: 'fact', ref: 'source, p. 2' }, { id: id(), text: 'Exemple d’interprétation personnelle', nature: 'interpretation', ref: '' }, { id: id(), text: 'Exemple d’hypothèse', nature: 'hypothesis', ref: '' }], createdAt: now, updatedAt: now };
  await db.notes.add(note);
  await db.leads.bulkAdd([
    { id: id(), noteId: note.id, ideaId: main.id, point: 'palette', kind: 'question', text: 'Quelle couleur disparaît quand Samantha s’éloigne ?', state: 'accepted', createdAt: now, updatedAt: now },
    { id: id(), noteId: note.id, ideaId: main.id, point: 'palette', kind: 'axis', text: 'La couleur comme voix visible', state: 'proposed', createdAt: now, updatedAt: now },
    { id: id(), noteId: note.id, ideaId: main.id, point: 'palette', kind: 'link', text: 'Le rouge chez Wong Kar-wai', state: 'rejected', createdAt: now, updatedAt: now },
  ]);
  await db.journal.add({ id: id(), ideaId: main.id, at: now - D, text: 'Angle choisi : la couleur comme corps absent' });

  const batch = id();
  const inbox = (title, raw, f, total) => ({ id: id(), batchId: batch, title, summary: `${raw.slice(0, 70)}`, raw, works: [], suggestions: sugg(f, total), status: 'pending', createdAt: now, updatedAt: now });
  await db.inbox.bulkAdd([
    inbox('Tester un 24 mm contre un 85 mm', 'Tester un 24 mm contre un 85 mm sur un visage.', [{ formatId: 'fmt-experiments', fit: 'high', reason: 'démonstration filmée', angle: 'La focale change le caractère' }], 4),
    inbox('Le désert vide de Villeneuve', 'Pourquoi Villeneuve filme le désert si vide ?', [{ formatId: 'fmt-creative-decisions', fit: 'high', reason: 'choix de mise en scène', angle: 'Le vide comme menace' }, { formatId: 'fmt-one-shot', fit: 'conditional', reason: 'si on isole un plan', angle: '' }], 9),
    inbox('Le regard caméra', 'Quand un personnage regarde la caméra.', [{ formatId: 'fmt-visual-rule', fit: 'high', reason: 'règle du langage', angle: 'Briser le 4e mur' }], 3),
  ]);
  return { idea: main.id, scripted: scripted.id, source: source.id, note: note.id, work: her.id };
}

/** Série « Tu l'as vu ou pas ? » de démonstration, ajoutée une seule fois (aussi aux visites déjà commencées). */
async function seedFast() {
  if (await db.ideas.get('demo-fast-vertigo')) return;
  const D = 86400000, now = Date.now();
  // ⚡ Tu l'as vu ou pas ? : une série de démonstration (Vertigo)
  const vert = { id: crypto.randomUUID(), title: 'Vertigo', year: 1958, director: 'Alfred Hitchcock', kind: 'film', seen: 'seen', notes: '', scenes: '', createdAt: now, updatedAt: now };
  await db.works.add(vert);
  const t0 = now - 2 * D;
  await db.ideas.add({ workIds: [], category: 'analyse', createdAt: t0, updatedAt: t0, lastActivityAt: t0, status: 'documentation', angle: '', hook: '', angles: [], structure: [], script: '', missingInfo: '', priority: 2, avDifficulty: 2, paused: false, comments: [], id: 'demo-fast-vertigo', title: 'Vertigo : le vert contre le rouge', workIds: [vert.id], formatId: 'fmt-color-stories',
    observation: 'Au restaurant Ernie’s, tout est rouge et Madeleine arrive en noir avec une étole verte.\nLe néon vert de l’hôtel Empire baigne Judy quand elle sort de la salle de bain.',
    fast: { film: 'Vertigo (1958)', concept: 'Le vert contre le rouge', scenes: [
      { id: 'sc1', source: 'moi', film: 'Vertigo (1958)', moment: 'Le dîner chez Ernie’s', confirmed: true, createdAt: t0,
        text: 'Tout le restaurant est rouge. Madeleine traverse la salle en robe noire, une étole verte sur les épaules.',
        hookKind: 'A',
        hooks: [
          { kind: 'A', text: 'Un mur entier de rouge. Et elle, en vert.', visual: 'Plan large d’Ernie’s, 2 s plein écran, sans texte' },
          { kind: 'B', text: 'Hitchcock a peint ce restaurant pour une seule femme.', visual: 'Titre en 2 temps : « TOUT EST ROUGE » / « SAUF ELLE »' },
          { kind: 'C', text: 'Dans ce restaurant, une seule chose n’est pas rouge.', visual: 'Insert 1,5 s sur l’étole verte' },
          { kind: 'D', text: 'Rouge partout. Vert sur elle. Ce n’est pas un hasard.', visual: 'Plan 1,5 s → toi 2 s → collage rouge/vert' },
        ],
        parts: { hook: 'Un mur entier de rouge. Et elle, en vert.', scene: 'Vertigo, le premier soir où Scottie voit Madeleine.',
          observation: 'Le restaurant est rouge du sol au plafond. Elle passe en noir, avec une étole verte.',
          why: 'Le rouge, c’est le désir de Scottie. Le vert, c’est elle : une apparition, presque un fantôme. Elle ne fait déjà pas partie de son monde.',
          mention: '', relance: 'Maintenant, regarde la lumière dans la chambre de Judy. Tu l’as vu ou pas ?' } },
      { id: 'sc2', source: 'moi', film: 'Vertigo (1958)', moment: 'Le néon de l’hôtel Empire', confirmed: false, createdAt: t0 + 1,
        text: 'Judy sort de la salle de bain, transformée, baignée par le néon vert de l’hôtel.' },
      { id: 'sc3', source: 'ia', film: 'Vertigo (1958)', moment: 'Judy dans la rue, en vert', confirmed: false, createdAt: t0 + 2,
        text: 'Scottie aperçoit Judy pour la première fois dans la rue : elle porte une robe verte.',
        why: 'Le vert revient avant même qu’il la reconnaisse : la couleur la trahit (à vérifier).' },
      { id: 'sc4', source: 'ia', film: 'Vertigo (1958)', moment: 'Le bouquet chez la fleuriste', confirmed: false, createdAt: t0 + 3,
        text: 'Madeleine achète un bouquet, filmée à travers la porte entrouverte du fleuriste, entourée de couleurs vives.',
        why: 'Angle voisin : Scottie la regarde toujours à travers un cadre.' },
    ] } } as any);
}
