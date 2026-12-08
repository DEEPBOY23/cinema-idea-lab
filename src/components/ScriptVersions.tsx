import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Idea } from '../types';
import { snapshot, updateIdea } from '../lib/actions';

/** Champ d'historique dédié : chaque script assemblé depuis la structure devient une version (V1, V2…). */
export const ASSEMBLY_FIELD = 'script-assembly';
export const saveAssembly = (ideaId: string, text: string) => snapshot('ideas', ideaId, ASSEMBLY_FIELD, text, 'manual');

type Part = { t: string; k: 'same' | 'add' | 'del' };
/** Différence mot à mot (ce qui a été enlevé / ajouté entre deux versions). */
function diffWords(a: string, b: string): Part[] {
  const tok = (x: string) => x.split(/(\s+|[.,;:!?…«»"()])/).filter(Boolean);
  const A = tok(a), B = tok(b);
  const n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: Part[] = [];
  const push = (t: string, k: Part['k']) => { const p = out[out.length - 1]; if (p && p.k === k) p.t += t; else out.push({ t, k }); };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { push(A[i], 'same'); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push(A[i++], 'del');
    else push(B[j++], 'add');
  }
  while (i < n) push(A[i++], 'del');
  while (j < m) push(B[j++], 'add');
  return out;
}

const when = (t: number) => new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(' ', ' à ');

/** Pastilles V1, V2, V3… des scripts assemblés, avec la comparaison avec la version précédente. */
export function ScriptVersions({ idea }: { idea: Idea }) {
  const versions = useLiveQuery(() => db.versions.where('[entityId+field]').equals([idea.id, ASSEMBLY_FIELD]).sortBy('at'), [idea.id]) ?? [];
  const [sel, setSel] = useState<number | null>(null);
  const [cmp, setCmp] = useState<number | null>(null); // version de comparaison choisie (par défaut : la précédente)
  if (!versions.length) return null;
  const k = sel ?? null;
  const v = k !== null ? versions[k] : null;
  const c = k === null ? null : cmp !== null && cmp !== k && cmp < versions.length ? cmp : k > 0 ? k - 1 : null;
  const prev = c !== null ? versions[c] : null;
  return (
    <div className="sv">
      <div className="sv-chips">
        <span className="tiny muted">Versions assemblées :</span>
        {versions.map((x, i) => (
          <button key={x.id} className={`sv-chip${k === i ? ' on' : ''}${x.value === idea.script ? ' cur' : ''}`} onClick={() => { setSel(k === i ? null : i); setCmp(null); }} title={when(x.at)}>
            V{i + 1}{x.value === idea.script ? ' · actuelle' : ''}
          </button>
        ))}
      </div>
      {v && (
        <div className="sv-panel">
          <div className="row between wrap" style={{ gap: 8 }}>
            <span className="small row wrap" style={{ gap: 6, alignItems: 'center' }}><b>V{k! + 1}</b> · {when(v.at)}
              {versions.length > 1 && (
                <label className="sv-cmp">comparée à
                  <select value={c ?? ''} onChange={(e) => setCmp(e.target.value === '' ? null : Number(e.target.value))}>
                    {k === 0 && <option value="">rien (première version)</option>}
                    {versions.map((x, i) => i === k ? null : <option key={x.id} value={i}>V{i + 1}{i === k! - 1 ? ' (précédente)' : ''}</option>)}
                  </select>
                </label>
              )}
            </span>
            {v.value !== idea.script && (
              <button className="btn sm" onClick={async () => {
                if (!confirm(`Reprendre la V${k! + 1} comme script ? (ton script actuel reste dans l’historique)`)) return;
                if (idea.script.trim()) await snapshot('ideas', idea.id, 'script', idea.script, 'restore');
                await updateIdea(idea.id, { script: v.value, scriptReviewed: false });
                setSel(null);
              }}>Reprendre cette version</button>
            )}
          </div>
          {prev && <p className="tiny muted" style={{ margin: '6px 0' }}><span className="sv-del">barré rouge</span> = enlevé · <span className="sv-add">surligné vert</span> = ajouté, par rapport à V{c! + 1}</p>}
          <pre className="script-view sv-text">{prev ? diffWords(prev.value, v.value).map((p, i) => p.k === 'same' ? p.t : <span key={i} className={p.k === 'add' ? 'sv-add' : 'sv-del'}>{p.t}</span>) : v.value}</pre>
        </div>
      )}
    </div>
  );
}
