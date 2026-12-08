import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { go, useSettings } from '../hooks';
import type { FastParts, FastScene, FastSeries, Idea } from '../types';
import { createIdea, updateIdea } from '../lib/actions';
import { Dictate, Empty, useAIProvider } from '../components/ui';
import { toast } from '../lib/toast';
import { wordCount } from '../lib/text';
import {
  FAST_NAME, FAST_MAX, FAST_BLOCKS, HOOK_KINDS, emptyParts, fastText, fastSeconds, fastMaxWords, newScene,
  identifyScene, proposeScenes, proposeHooks, writeFastScript,
} from '../lib/fast';

/** ⚡ Tu l'as vu ou pas ? — #/fast, #/fast/<idée>, #/fast/<idée>/<scène> */
export default function Fast({ id, sceneId }: { id?: string; sceneId?: string }) {
  if (!id) return <FastHome />;
  return <SeriesLoader id={id} sceneId={sceneId} />;
}

const saveSeries = (idea: Idea, fast: FastSeries) => updateIdea(idea.id, { fast });
const patchScene = (idea: Idea, sid: string, patch: Partial<FastScene>) =>
  saveSeries(idea, { ...idea.fast!, scenes: idea.fast!.scenes.map((s) => (s.id === sid ? { ...s, ...patch } : s)) });

function Head({ sub }: { sub: string }) {
  return (
    <div className="page-head">
      <div>
        <span className="fast-kicker">⚡ Fast Cut · 30 s max</span>
        <h1>{FAST_NAME}</h1>
        <p className="muted small">{sub}</p>
      </div>
    </div>
  );
}

// ---------------- Accueil : mes séries + nouvelle série ----------------
function FastHome() {
  const series = useLiveQuery(() => db.ideas.filter((i) => !!i.fast && !i.deletedAt).toArray(), []) ?? [];
  const [film, setFilm] = useState('');
  const [concept, setConcept] = useState('');
  const [scenes, setScenes] = useState('');
  const create = async () => {
    const lines = scenes.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const fast: FastSeries = { film: film.trim(), concept: concept.trim(), scenes: lines.map((l) => ({ ...newScene(l, 'moi'), film: film.trim() })) };
    const id = await createIdea({ title: `${concept.trim() || film.trim()}`, observation: lines.join('\n') });
    await updateIdea(id, { fast });
    go(`fast/${id}`);
  };
  return (
    <div>
      <Head sub="Une scène = une vidéo de 30 secondes. Tu pars d’un moment précis d’un film, et le concept se dévoile à partir de lui." />
      {series.length > 0 && (
        <>
          <h2>Mes séries ({series.length})</h2>
          <ul className="list">
            {series.map((i) => {
              const sc = i.fast!.scenes;
              const ready = sc.filter((s) => s.done).length;
              return (
                <li key={i.id} onClick={() => go(`fast/${i.id}`)}>
                  <div className="row between"><span className="item-title">{i.fast!.concept || i.title}</span><b>{sc.length} scène{sc.length > 1 ? 's' : ''}</b></div>
                  <div className="item-meta"><span>🎬 {i.fast!.film || 'film à préciser'}</span><span>{ready} épisode{ready > 1 ? 's' : ''} prêt{ready > 1 ? 's' : ''}</span></div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="card" style={{ marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>Nouvelle série</h2>
        <div className="grid two">
          <label><span className="field-label">Le film</span><input value={film} onChange={(e) => setFilm(e.target.value)} placeholder="Ex. Vertigo (1958)" /></label>
          <label><span className="field-label">Le concept (pour toi)</span><input value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="Ex. Le vert et le rouge" /></label>
        </div>
        <div className="row between" style={{ margin: '10px 0 6px' }}><span className="field-label" style={{ margin: 0 }}>Tes scènes, une par ligne : ce que tu vois</span><Dictate onText={(t) => setScenes((x) => (x ? x + '\n' : '') + t)} /></div>
        <textarea rows={4} value={scenes} onChange={(e) => setScenes(e.target.value)} placeholder={'Ex.\nAu restaurant, tout est rouge et elle arrive en noir avec une étole verte.\nDans la chambre d’hôtel, le néon vert baigne Judy quand elle sort de la salle de bain.'} />
        <div className="row wrap" style={{ marginTop: 8 }}>
          <button className="btn primary" disabled={!film.trim() || !scenes.trim()} onClick={create}>Créer la série</button>
          <span className="tiny muted">Tu confirmeras ensuite chaque scène (film + moment) avant d’écrire l’épisode.</span>
        </div>
      </div>
      {!series.length && <Empty>Tu peux aussi partir d’une idée existante : bouton « ⚡ {FAST_NAME} » dans sa fiche.</Empty>}
    </div>
  );
}

function SeriesLoader({ id, sceneId }: { id: string; sceneId?: string }) {
  const idea = useLiveQuery(() => db.ideas.get(id), [id]);
  if (idea === undefined) return <p className="muted">Chargement…</p>;
  if (!idea || idea.deletedAt || !idea.fast) return <Empty>Série introuvable. <a href="#/fast">Retour</a></Empty>;
  const scene = sceneId ? idea.fast.scenes.find((s) => s.id === sceneId) : undefined;
  if (sceneId && !scene) return <Empty>Scène introuvable. <a href={`#/fast/${id}`}>Retour à la série</a></Empty>;
  return scene ? <Episode idea={idea} scene={scene} /> : <Series idea={idea} />;
}

// ---------------- Une série : les scènes (les miennes / celles de Gemini) ----------------
function Series({ idea }: { idea: Idea }) {
  const s = idea.fast!;
  const provider = useAIProvider();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const mine = s.scenes.filter((x) => x.source === 'moi');
  const ia = s.scenes.filter((x) => x.source === 'ia');

  const add = async () => {
    const sc = { ...newScene(text, 'moi'), film: s.film };
    setText('');
    await saveSeries(idea, { ...s, scenes: [...s.scenes, sc] });
    if (provider === 'none') return;
    setBusy(sc.id);
    try {
      const r = await identifyScene(s, sc.text);
      const cur = await db.ideas.get(idea.id);
      if (cur?.fast) await patchScene(cur, sc.id, { film: r.film, moment: r.moment, timecode: r.timecode || undefined });
    } catch { /* tu remplis à la main */ }
    setBusy('');
  };
  const more = async () => {
    setBusy('more'); setErr('');
    try {
      const r = await proposeScenes(s);
      const cur = await db.ideas.get(idea.id);
      if (cur?.fast) await saveSeries(cur, { ...cur.fast, scenes: [...cur.fast.scenes, ...r.map((x) => ({ ...newScene(x.text, 'ia', x.why), film: x.film || s.film, moment: x.moment }))] });
      if (!r.length) setErr('Gemini n’a rien proposé. Ajoute une scène de plus et réessaie.');
    } catch (e: any) { setErr(e?.message ?? String(e)); }
    setBusy('');
  };

  return (
    <div>
      <a href="#/fast" className="small">← Mes séries</a>
      <Head sub="Confirme chaque scène, puis écris son épisode de 30 secondes." />
      <div className="card fast-series-head">
        <div className="grid two">
          <label><span className="field-label">Film de la série</span><input defaultValue={s.film} onBlur={(e) => e.target.value !== s.film && saveSeries(idea, { ...s, film: e.target.value })} /></label>
          <label><span className="field-label">Concept</span><input defaultValue={s.concept} onBlur={(e) => e.target.value !== s.concept && saveSeries(idea, { ...s, concept: e.target.value })} /></label>
        </div>
        <p className="tiny muted" style={{ margin: '8px 0 0' }}>Découle de l’idée <a href={`#/ideas/${idea.id}`}>« {idea.title} »</a></p>
      </div>

      <div className="fast-legend"><span className="fl moi">Mes scènes ({mine.length})</span><span className="fl ia">Proposées par Gemini ({ia.length})</span></div>

      {[...mine, ...ia].map((sc) => <SceneCard key={sc.id} idea={idea} sc={sc} busy={busy === sc.id} />)}
      {!s.scenes.length && <Empty>Aucune scène pour l’instant. Décris-en une ci-dessous.</Empty>}

      <div className="card" style={{ marginTop: 14 }}>
        <div className="row between" style={{ marginBottom: 6 }}><span className="field-label" style={{ margin: 0 }}>Ajouter une scène : ce que tu vois</span><Dictate onText={(t) => setText((x) => (x ? x + ' ' : '') + t)} /></div>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex. Judy sort de la salle de bain, baignée par le néon vert de l’hôtel." />
        <div className="row wrap" style={{ marginTop: 8 }}>
          <button className="btn primary" disabled={!text.trim()} onClick={add}>Ajouter la scène</button>
          {provider !== 'none' && (busy === 'more'
            ? <button className="btn" disabled>Gemini cherche des scènes…</button>
            : <button className="btn" disabled={!s.scenes.length} onClick={more}>✦ Trouver d’autres scènes et angles</button>)}
          {provider === 'none' && <a className="small" href="#/settings">Brancher Gemini pour les hooks et les scènes →</a>}
        </div>
        {err && <p className="small tag-hypothesis" style={{ marginTop: 8 }}>{err}</p>}
      </div>
    </div>
  );
}

/** Carte de scène : à confirmer (film + moment + d'où elle vient), ou confirmée → épisode. */
function SceneCard({ idea, sc, busy }: { idea: Idea; sc: FastScene; busy?: boolean }) {
  const settings = useSettings();
  const secs = fastSeconds(sc.parts, settings.wpm);
  if (!sc.confirmed) return <Confirm idea={idea} sc={sc} busy={busy} />;
  return (
    <div className={`card fast-scene ${sc.source}`} onClick={() => go(`fast/${idea.id}/${sc.id}`)} role="button">
      <div className="row between wrap" style={{ gap: 8 }}>
        <span className="small"><b>🎬 {sc.film || idea.fast!.film}</b>{sc.moment ? ` · ${sc.moment}` : ''}</span>
        <span className={`chip ${sc.done ? 'on' : ''}`}>{sc.done ? '✔ Prêt' : sc.parts ? `${secs} s / ${FAST_MAX}` : 'Épisode à écrire'}</span>
      </div>
      <p className="small" style={{ margin: '6px 0 0' }}>{sc.text}</p>
      {sc.parts?.hook && <p className="small fast-hookline">« {sc.parts.hook} »{sc.hookKind ? <span className="tiny muted"> · hook {sc.hookKind}</span> : null}</p>}
      <div className="row" style={{ marginTop: 6 }}><span className="spacer" /><span className="small fast-go">Écrire l’épisode →</span></div>
    </div>
  );
}

function Confirm({ idea, sc, busy }: { idea: Idea; sc: FastScene; busy?: boolean }) {
  const s = idea.fast!;
  const [film, setFilm] = useState(sc.film || s.film);
  const [moment, setMoment] = useState(sc.moment || '');
  const [text, setText] = useState(sc.text);
  useEffect(() => { setFilm(sc.film || s.film); setMoment(sc.moment || ''); }, [sc.film, sc.moment]);
  const doubt = moment.startsWith('?');
  return (
    <div className={`card fast-scene fast-confirm ${sc.source}`}>
      <p className="small" style={{ margin: 0 }}><b>On part bien de cette scène ?</b>{busy && <span className="tiny muted"> · Gemini reconnaît la scène…</span>}</p>
      <div className="grid two" style={{ marginTop: 8 }}>
        <label><span className="field-label">Film</span><input value={film} onChange={(e) => setFilm(e.target.value)} /></label>
        <label><span className="field-label">Scène</span><input value={moment} onChange={(e) => setMoment(e.target.value)} placeholder="Ex. Le dîner chez Ernie’s" /></label>
      </div>
      {doubt && <p className="tiny tag-hypothesis" style={{ margin: '6px 0 0' }}>Gemini hésite : ta description mélange peut-être deux scènes. Vérifie et corrige le nom.</p>}
      <label><span className="field-label" style={{ marginTop: 8 }}>Ce qu’on voit</span><textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="tiny muted" style={{ margin: '6px 0 0' }}>
        Découle de : {sc.source === 'moi' ? <>ton idée « {s.concept || idea.title} »</> : <>proposition de Gemini à partir de tes scènes{sc.why ? <> · {sc.why}</> : null}</>}
      </p>
      <div className="row wrap" style={{ marginTop: 8 }}>
        <button className="btn sm primary" disabled={!film.trim() || !moment.trim() || doubt || !text.trim()} onClick={() => patchScene(idea, sc.id, { film: film.trim(), moment: moment.trim(), text: text.trim(), confirmed: true })}>✔ Oui, c’est cette scène</button>
        <button className="btn sm ghost" onClick={() => { if (confirm('Retirer cette scène de la série ?')) saveSeries(idea, { ...s, scenes: s.scenes.filter((x) => x.id !== sc.id) }); }}>Retirer</button>
      </div>
    </div>
  );
}

// ---------------- Un épisode : hooks A/B/C/D + structure fixe de 30 s ----------------
function Episode({ idea, scene }: { idea: Idea; scene: FastScene }) {
  const s = idea.fast!;
  const settings = useSettings();
  const provider = useAIProvider();
  const [parts, setParts] = useState<FastParts>(() => scene.parts ?? emptyParts());
  const [busy, setBusy] = useState<'' | 'hooks' | 'script'>('');
  const [err, setErr] = useState('');
  const timer = useRef<number>();
  useEffect(() => { setParts(scene.parts ?? emptyParts()); }, [scene.id]);

  const extraRef = useRef<Partial<FastScene>>({});
  const persist = (p: FastParts, extra: Partial<FastScene> = {}) => {
    setParts(p);
    extraRef.current = { ...extraRef.current, ...extra };
    clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => { const x = extraRef.current; extraRef.current = {}; const cur = await db.ideas.get(idea.id); if (cur?.fast) patchScene(cur, scene.id, { parts: p, ...x }); }, 400);
  };
  const run = async (kind: 'hooks' | 'script') => {
    setBusy(kind); setErr('');
    try {
      if (kind === 'hooks') {
        const hooks = await proposeHooks(s, scene);
        const cur = await db.ideas.get(idea.id); if (cur?.fast) await patchScene(cur, scene.id, { hooks });
      } else {
        const p = await writeFastScript(s, { ...scene, parts }, settings.wpm);
        if (parts.hook.trim()) p.hook = parts.hook;
        persist(p);
      }
    } catch (e: any) { setErr(e?.message ?? String(e)); }
    setBusy('');
  };

  if (!scene.confirmed) return (
    <div>
      <a href={`#/fast/${idea.id}`} className="small">← La série</a>
      <Head sub="Confirme d’abord de quelle scène on part." />
      <Confirm idea={idea} sc={scene} />
    </div>
  );

  const secs = fastSeconds(parts, settings.wpm);
  const words = wordCount(fastText(parts));
  const max = fastMaxWords(settings.wpm);
  const over = secs > FAST_MAX;
  return (
    <div>
      <a href={`#/fast/${idea.id}`} className="small">← La série « {s.concept || idea.title} »</a>
      <Head sub="Hook, scène, ce qu’on voit, pourquoi ça marche, relance. 30 secondes, pas une de plus." />

      <div className={`card fast-recap ${scene.source}`}>
        <span className="small"><b>🎬 {scene.film || s.film}</b> · {scene.moment}</span>
        <p className="small" style={{ margin: '4px 0 0' }}>{scene.text}</p>
        <p className="tiny muted" style={{ margin: '4px 0 0' }}>Découle de : {scene.source === 'moi' ? `ton idée « ${s.concept || idea.title} »` : 'une proposition de Gemini, que tu as confirmée'} · <button className="linkish" onClick={() => patchScene(idea, scene.id, { confirmed: false })}>corriger</button></p>
      </div>

      <div className={`fast-meter${over ? ' over' : ''}`}>
        <div className="fast-meter-bar"><i style={{ width: `${Math.min(100, (secs / FAST_MAX) * 100)}%` }} /></div>
        <span className="small"><b>{secs} s</b> / {FAST_MAX} s · {words} / {max} mots{over ? ' · trop long, coupe' : ''}</span>
      </div>

      <div className="card">
        <div className="row between wrap" style={{ gap: 8 }}>
          <h2 style={{ margin: 0 }}>Hooks A · B · C · D</h2>
          {provider !== 'none' && <button className="btn sm" disabled={!!busy} onClick={() => run('hooks')}>{busy === 'hooks' ? 'Gemini écrit les hooks…' : scene.hooks?.length ? '✦ Autres hooks' : '✦ Proposer 4 hooks'}</button>}
        </div>
        <p className="tiny muted" style={{ margin: '4px 0 8px' }}>Les 4 familles de ta bible de style Reels. Touche un hook pour le prendre.</p>
        {scene.hooks?.length ? (
          <div className="fast-hooks">
            {scene.hooks.map((h, k) => (
              <button key={k} className={`fast-hook${parts.hook === h.text ? ' on' : ''}`} onClick={() => persist({ ...parts, hook: h.text }, { hookKind: h.kind })}>
                <span className="fast-hk">{h.kind}</span>
                <span><b>{HOOK_KINDS[h.kind].name}</b><span className="tiny muted"> · {HOOK_KINDS[h.kind].desc}</span><br />« {h.text} »<br /><span className="tiny muted">À l’image : {h.visual}</span></span>
              </button>
            ))}
          </div>
        ) : <p className="small muted">{provider === 'none' ? 'Branche Gemini dans Paramètres pour recevoir des hooks, ou écris le tien ci-dessous.' : 'Pas encore de hooks pour cette scène.'}</p>}
      </div>

      <div className="card">
        <div className="row between wrap" style={{ gap: 8 }}>
          <h2 style={{ margin: 0 }}>Le script · structure fixe</h2>
          {provider !== 'none' && <button className="btn sm primary" disabled={!!busy} onClick={() => run('script')}>{busy === 'script' ? 'Gemini écrit…' : '✦ Écrire le script en 30 s'}</button>}
        </div>
        {FAST_BLOCKS.map((b) => (
          <div key={b.key} className={`fast-block${b.optional ? ' opt' : ''}`}>
            <div className="row between"><span className="field-label" style={{ margin: 0 }}>{b.label} <span className="muted">· {b.from}–{b.to} s</span></span><span className="tiny muted">{wordCount(parts[b.key])} mots</span></div>
            <textarea rows={b.key === 'why' ? 3 : 2} value={parts[b.key]} onChange={(e) => persist({ ...parts, [b.key]: e.target.value })} placeholder={b.hint} />
          </div>
        ))}
        <div className="row wrap" style={{ marginTop: 10 }}>
          <button className="btn sm" disabled={!fastText(parts)} onClick={() => navigator.clipboard?.writeText(fastText(parts)).then(() => toast('Script copié'))}>Copier le script</button>
          <button className={`btn sm ${scene.done ? '' : 'primary'}`} disabled={!fastText(parts) || over} onClick={async () => { clearTimeout(timer.current); const x = extraRef.current; extraRef.current = {}; const cur = await db.ideas.get(idea.id); if (cur?.fast) await patchScene(cur, scene.id, { parts, ...x, done: !scene.done }); }}>{scene.done ? 'Remettre en cours' : '✔ Épisode prêt'}</button>
        </div>
        {err && <p className="small tag-hypothesis" style={{ marginTop: 8 }}>{err}</p>}
      </div>
    </div>
  );
}
