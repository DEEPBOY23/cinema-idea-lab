import { askAIJson } from './ai';
import { wordCount } from './text';
import type { FastHook, FastParts, FastScene, FastSeries, HookKind, Idea } from '../types';

/** « Tu l'as vu ou pas ? » : une scène = une vidéo de 30 secondes maximum. */
export const FAST_NAME = 'Tu l’as vu ou pas ?';
export const FAST_MAX = 30;
export const FAST_SIGN = 'Tu l’as vu ou pas ?';

/** Structure fixe (secondes visées). La mention d'un autre film est facultative. */
export const FAST_BLOCKS: { key: keyof FastParts; label: string; hint: string; from: number; to: number; optional?: boolean }[] = [
  { key: 'hook', label: 'Hook', hint: 'On entre direct dans la scène. Choisis un hook A, B, C ou D.', from: 0, to: 3 },
  { key: 'scene', label: 'La scène', hint: 'On situe en une phrase : quel film, quel moment.', from: 3, to: 7 },
  { key: 'observation', label: 'Ce qu’on voit', hint: 'Le détail concret : couleur, cadre, geste, son.', from: 7, to: 14 },
  { key: 'why', label: 'Pourquoi ça marche', hint: 'Ce que le détail fait ressentir, et pourquoi c’est voulu.', from: 14, to: 24 },
  { key: 'mention', label: 'Un autre film (facultatif)', hint: 'Une mention éclair, 2 secondes max. Sinon laisse vide.', from: 24, to: 26, optional: true },
  { key: 'relance', label: 'La relance', hint: 'Un autre moment du même film à aller vérifier, sans l’expliquer. Finit par « Tu l’as vu ou pas ? »', from: 24, to: 30 },
];

export const HOOK_KINDS: Record<HookKind, { name: string; desc: string }> = {
  A: { name: 'Cinématographique', desc: 'L’image pose l’énigme avant la voix' },
  B: { name: 'Éditorial', desc: 'Un titre en 2 temps, la typo fait le spectacle' },
  C: { name: 'Face caméra', desc: 'Toi, regard caméra, la phrase entière, aucun titre' },
  D: { name: 'Hybride', desc: 'Plan 1,5 s → toi 2 s → graphique' },
};

export const emptyParts = (): FastParts => ({ hook: '', scene: '', observation: '', why: '', mention: '', relance: '' });
export const fastText = (p?: FastParts) => (p ? FAST_BLOCKS.map((b) => p[b.key].trim()).filter(Boolean).join('\n\n') : '');
export const fastSeconds = (p: FastParts | undefined, wpm: number) => Math.round((wordCount(fastText(p)) / wpm) * 60);
/** Nombre de mots maximum pour tenir dans 30 s à ton débit. */
export const fastMaxWords = (wpm: number) => Math.floor((wpm * FAST_MAX) / 60);

export const newScene = (text: string, source: FastScene['source'], why?: string): FastScene =>
  ({ id: Math.random().toString(36).slice(2, 10), text: text.trim(), source, why, createdAt: Date.now() });

/** Point de départ d'une série depuis une idée existante : ses observations deviennent « mes scènes ». */
export function seriesFromIdea(idea: Idea, filmTitle: string): FastSeries {
  const lines = idea.observation.split(/\n+/).map((l) => l.trim()).filter((l) => l.length > 8);
  return { film: filmTitle, concept: idea.title, scenes: lines.slice(0, 6).map((l) => newScene(l, 'moi')) };
}

const RULES = `Série vidéo « Tu l'as vu ou pas ? » : 30 secondes MAXIMUM, chaque épisode part d'UNE scène précise d'un film (pas d'un concept entier). Le public n'est pas technicien : on veut qu'il regarde mieux les films et comprenne pourquoi il a « senti un truc » sans pouvoir l'expliquer. Jamais de ton prof (« je vais t'apprendre »), jamais d'appât à clics (« vous n'avez jamais remarqué », « personne ne parle de »). Langage oral, tutoiement, français.`;

const ctx = (s: FastSeries) => `Film : ${s.film || '(non précisé)'}\nConcept de la série : ${s.concept || '(non précisé)'}`;

/** Reconnaît le film et le moment décrits, pour que tu confirmes de quoi on part. */
export async function identifyScene(s: FastSeries, text: string, signal?: AbortSignal): Promise<{ film: string; moment: string; timecode: string }> {
  const { data } = await askAIJson<{ film: string; moment: string; timecode: string }>(
    `Tu identifies une scène de film décrite par un vidéaste. « film » = titre et année (ex. « Vertigo (1958) ») ; « moment » = un nom court et reconnaissable de la scène (ex. « Le dîner chez Ernie's »), 6 mots max ; « timecode » = approximatif seulement si tu en es sûr, sinon vide. Si la description mélange deux scènes, nomme celle qui correspond le mieux et commence « moment » par « ? ». N'invente rien. Réponds en JSON : {"film":"","moment":"","timecode":""}`,
    `Film de la série : ${s.film || '(non précisé)'}\nDescription : ${text}`, signal);
  return { film: data.film || s.film, moment: data.moment || '', timecode: data.timecode || '' };
}

/** Autres scènes et angles à partir de celles que tu as déjà. Les détails restent à vérifier dans le film. */
export async function proposeScenes(s: FastSeries, signal?: AbortSignal): Promise<{ text: string; why: string; film: string; moment: string }[]> {
  const mine = s.scenes.map((x, i) => `${i + 1}. ${x.text}`).join('\n') || '(aucune)';
  const { data } = await askAIJson<{ scenes: { text: string; why: string; film: string; moment: string }[] }>(
    `${RULES}\nTu proposes 3 à 5 AUTRES scènes du même film (ou, si le concept s'y prête, d'un film proche, en le nommant) qui pourraient chacune devenir un épisode, en restant dans le concept ou en ouvrant un angle voisin. Chaque scène : « text » = ce qu'on voit concrètement (moment, couleurs, cadre, geste), 1 à 2 phrases ; « why » = l'angle ou ce que la scène apporte, 1 phrase. Ne reprends aucune scène déjà listée. N'invente pas de détail : si tu n'es pas certain d'une couleur ou d'un moment, termine « why » par « (à vérifier) ». « film » = titre et année ; « moment » = nom court de la scène (6 mots max). Réponds en JSON : {"scenes":[{"film":"","moment":"","text":"","why":""}]}`,
    `${ctx(s)}\nScènes déjà choisies :\n${mine}`, signal);
  return (data.scenes ?? []).filter((x) => x?.text).slice(0, 5);
}

/** Quatre hooks, un par famille A/B/C/D (bible de style Reels). */
export async function proposeHooks(s: FastSeries, scene: FastScene, signal?: AbortSignal): Promise<FastHook[]> {
  const { data } = await askAIJson<{ hooks: FastHook[] }>(
    `${RULES}\nÉcris 4 hooks pour l'ouverture (0 à 3 secondes), un par famille :\nA — Cinématographique : l'image pose l'énigme avant la voix (text = la phrase dite en voix off ; visual = le plan du film à montrer plein écran, sans texte).\nB — Éditorial : un titre construit en 2 temps, la typographie fait le spectacle (text = la phrase ; visual = les 2 temps du titre, ex. « EN NOIR » / « DANS UN MUR ROUGE »).\nC — Face caméra : toi plein écran, regard caméra, la phrase entière, aucun titre (visual = l'éventuel insert de 1,5 s).\nD — Hybride : plan 1,5 s → toi 2 s → graphique (visual = l'enchaînement).\nChaque « text » fait 12 mots maximum, part d'un détail VISIBLE de la scène et donne envie de regarder, sans tout révéler. Réponds en JSON : {"hooks":[{"kind":"A","text":"","visual":""}]}`,
    `${ctx(s)}\nFilm : ${scene.film || s.film}\nLa scène : ${scene.moment ? scene.moment + ' — ' : ''}${scene.text}${scene.timecode ? ` (vers ${scene.timecode})` : ''}`, signal);
  const order: HookKind[] = ['A', 'B', 'C', 'D'];
  return (data.hooks ?? []).filter((h) => h?.text && order.includes(h.kind)).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

/** Le script complet en blocs, calé sur 30 s à ton débit. */
export async function writeFastScript(s: FastSeries, scene: FastScene, wpm: number, signal?: AbortSignal): Promise<FastParts> {
  const others = s.scenes.filter((x) => x.id !== scene.id).map((x) => `- ${x.text}`).join('\n') || '(aucune)';
  const max = fastMaxWords(wpm);
  const { data } = await askAIJson<{ script: Partial<FastParts> }>(
    `${RULES}\nÉcris le script d'un épisode de 30 s, en ${max} mots MAXIMUM au total, découpé en blocs :\n- hook : garde exactement le hook donné s'il existe, sinon écris-en un (12 mots max) ;\n- scene : on situe le moment en une phrase courte ;\n- observation : ce qu'on voit, concret (couleur, cadre, geste, son) ;\n- why : pourquoi ça marche, ce que ça fait ressentir et pourquoi c'est un choix ; on reste sur LA scène ;\n- mention : vide par défaut ; seulement si un autre film éclaire vraiment le propos, une mention de 6 mots max ;\n- relance : pointe un AUTRE moment du même film où le détail revient (pris de préférence dans les autres scènes listées), sans l'expliquer, et termine exactement par « Tu l'as vu ou pas ? ».\nRéponds en JSON : {"script":{"hook":"","scene":"","observation":"","why":"","mention":"","relance":""}}`,
    `${ctx(s)}\nFilm de l'épisode : ${scene.film || s.film}\nLa scène : ${scene.moment ? scene.moment + ' — ' : ''}${scene.text}\nHook choisi : ${scene.parts?.hook?.trim() || '(aucun)'}\nAutres scènes de la série :\n${others}`, signal);
  return { ...emptyParts(), ...(data.script ?? {}) } as FastParts;
}
