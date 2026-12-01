// Avancement d'une idée, calculé d'après ce qui est rempli (les cases vides comptent comme à faire).
import type { Idea, Source } from '../types';

export interface Progress { pct: number; done: string[]; todo: string[] }
export function ideaProgress(i: Idea, sources: Source[] = []): Progress {
  const nSrc = sources.filter((s) => s.ideaIds.includes(i.id)).length;
  const beats = i.structure.filter((b) => b.content.trim()).length;
  const checks: [string, boolean][] = [
    ['observation', i.observation.trim().length > 10],
    ['format', !!i.formatId],
    ['œuvre', i.workIds.length > 0],
    ['sources', nSrc > 0],
    ['recherche estimée', !!i.research],
    ['angle', !!i.angle.trim() || i.angles.some((a) => a.chosen)],
    ['hook', !!i.hook.trim()],
    ['structure', beats >= 3],
    ['script', !!(i.script.trim() || i.scriptAI?.trim())],
    ['script relu', !!i.scriptReviewed],
  ];
  const done = checks.filter(([, ok]) => ok).map(([k]) => k);
  const todo = checks.filter(([, ok]) => !ok).map(([k]) => k);
  const pct = i.finalizedAt || i.filmedAt ? 100 : Math.round((done.length / checks.length) * 100);
  return { pct, done, todo };
}
export type Band = 'debut' | 'partiel' | 'avance';
export const bandOf = (pct: number): Band => (pct < 34 ? 'debut' : pct < 67 ? 'partiel' : 'avance');
export const BAND_LABEL: Record<Band, string> = { debut: 'à peine commencée', partiel: 'en partie développée', avance: 'bien avancée' };

/** Familles : idée principale + variantes (lien explicite parentId, sinon titres/observations proches). */
export interface Family<T> { head: T; children: T[] }
export function groupFamilies<T extends Idea>(list: T[], auto: Map<string, { n: number; of: number; color: string }>, prog: (i: T) => number): Family<T>[] {
  const byId = new Map(list.map((i) => [i.id, i]));
  const kids = new Map<string, T[]>();
  const placed = new Set<string>();
  // 1. liens explicites
  for (const i of list) if (i.parentId && byId.has(i.parentId) && i.parentId !== i.id) { kids.set(i.parentId, [...(kids.get(i.parentId) ?? []), i]); placed.add(i.id); }
  // 2. familles détectées : la principale = pas en pause, la plus avancée, puis la plus ancienne
  const fams = new Map<string, T[]>();
  for (const i of list) { const v = auto.get(i.id); if (!v || placed.has(i.id) || kids.has(i.id)) continue; const k = v.color + v.of; fams.set(k, [...(fams.get(k) ?? []), i]); }
  for (const members of fams.values()) {
    if (members.length < 2) continue;
    const head = [...members].sort((a, b) => Number(!!a.paused || a.importance === 'plus-tard') - Number(!!b.paused || b.importance === 'plus-tard') || prog(b) - prog(a) || a.createdAt - b.createdAt)[0];
    for (const m of members) if (m.id !== head.id) { kids.set(head.id, [...(kids.get(head.id) ?? []), m]); placed.add(m.id); }
  }
  return list.filter((i) => !placed.has(i.id)).map((head) => ({ head, children: kids.get(head.id) ?? [] }));
}

/** Temps indicatif (minutes) de chaque élément de l'avancement, dans l'ordre du processus. */
const STEP_MIN: Record<string, number> = { observation: 5, format: 5, 'œuvre': 5, sources: 30, 'recherche estimée': 5, angle: 20, hook: 10, structure: 40, script: 60, 'script relu': 30 };
const STEP_LABEL: Record<string, string> = { observation: 'préciser l’observation', format: 'choisir le format', 'œuvre': 'relier l’œuvre', sources: 'trouver et lire des sources', 'recherche estimée': 'estimer la recherche', angle: 'choisir l’angle', hook: 'écrire le hook', structure: 'poser la structure', script: 'écrire le script', 'script relu': 'relire le script' };
const ORDER = Object.keys(STEP_MIN);
export interface Resume { from: number; to: number; steps: string[]; shoot: boolean; minutes: number }
/** Reprise d'une idée : où elle en est (from) et jusqu'où elle peut aller avec le temps donné (to). */
export function resumePlan(i: Idea, sources: Source[], budget: number): Resume {
  const p = ideaProgress(i, sources);
  if (p.pct >= 100) return { from: 100, to: 100, steps: budget >= 180 ? ['tourner'] : [], shoot: budget >= 180, minutes: budget >= 180 ? 180 : 0 };
  const todo = ORDER.filter((k) => p.todo.includes(k));
  const total = ORDER.length;
  let left = budget, n = 0; const steps: string[] = [];
  for (const k of todo) { if (STEP_MIN[k] > left) break; left -= STEP_MIN[k]; n++; steps.push(STEP_LABEL[k]); }
  const shoot = n === todo.length && left >= 150;
  if (shoot) { steps.push('tourner'); left -= 150; }
  return { from: p.pct, to: Math.round(((p.done.length + n) / total) * 100), steps, shoot, minutes: budget - left };
}

export const STAGES = ['Idée', 'Documentation', 'Angle', 'Structure', 'Script', 'À filmer'];
/** Étape (0-5) où l'idée s'est arrêtée. */
export function stageOf(i: Idea): number {
  if (i.finalizedAt) return 5;
  return ({ idea: 0, documentation: 1, angle: 2, structure: 3, script: 4, production: 5, done: 5, published: 5 } as Record<string, number>)[i.status] ?? 0;
}
/** Prochaine chose à faire, d'après l'étape atteinte. */
const NEXT = ['trouver des sources', 'choisir l’angle', 'poser la structure', 'écrire le script', 'relire et finaliser', 'tourner'];
export function nextStep(i: Idea): string { return NEXT[stageOf(i)]; }
