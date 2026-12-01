import { useState } from 'react';
import { Wand2, Lightbulb, Pin, Layers } from 'lucide-react';
import { useIdeas, useWorks, useFormats, useSettings, useSources, useEvents, useNotes, go } from '../hooks';
import { createIdea } from '../lib/actions';
import { Dictate, Empty, useAIProvider } from '../components/ui';
import { useMemory, runSuggest } from '../components/assist';
import { db } from '../db';
import { weekProgress } from '../lib/planning';
import { isoWeek } from '../lib/util';
import { SOURCE_STATES, statusRank } from '../types';
import { ideaProgress, stageOf, nextStep, STAGES } from '../lib/progress';
import { updateIdea } from '../lib/actions';
import { ideaTone } from '../components/ideaCards';

export default function Home() {
  const ideas = useIdeas();
  const works = useWorks();
  const formats = useFormats();
  const settings = useSettings();
  const sources = useSources();
  const events = useEvents();
  const notes = useNotes();
  const [text, setText] = useState('');
  const provider = useAIProvider();
  const memory = useMemory();
  const [note, setNote] = useState('');
  const week = isoWeek(Date.now());
  const wp = weekProgress(week, ideas, events, formats, settings);

  const capture = async (open: boolean) => {
    const t = text.trim();
    if (!t) return;
    const id = await createIdea({ title: t.split(/[.\n]/)[0].slice(0, 70), observation: t });
    setText('');
    if (open) { go(`ideas/${id}`); return; } // la fiche lance elle-même la proposition de formats
    if (provider !== 'none') {
      setNote('Idée enregistrée. Recherche des formats adaptés…');
      const idea = await db.ideas.get(id);
      if (idea) runSuggest(idea, memory)
        .then((s) => setNote(s.formats.length ? `Idée enregistrée · format proposé : ${memory.formats.find((f) => f.id === s.formats[0].formatId)?.name ?? '?'}.` : 'Idée enregistrée · aucun format évident.'))
        .catch(() => setNote('Idée enregistrée (proposition de formats indisponible pour l’instant).'));
    } else setNote('Idée enregistrée.');
  };

  const reading = sources.filter((s) => s.state === 'reading' || s.state === 'deepen').sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);
  // « À finir » : épinglées d'abord, puis les plus avancées.
  const live = ideas.filter((i) => !i.deletedAt && !i.filmedAt && statusRank(i.status) < statusRank('done'));
  const toFilm = live.filter((i) => i.finalizedAt).length;
  const toFinish = live.filter((i) => !i.paused || i.favorite).map((i) => ({ i, pct: ideaProgress(i, sources).pct }))
    .sort((a, b) => Number(!!b.i.favorite) - Number(!!a.i.favorite) || b.pct - a.pct || b.i.lastActivityAt - a.i.lastActivityAt).slice(0, 5);
  const recentNotes = notes.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3);

  return (
    <div>
      <h1>Bonjour.</h1>
      <p className="muted" style={{ marginBottom: 16 }}>Qu’as-tu observé aujourd’hui ?</p>

      <div className="home-entries">
        <div className="entry create">
          <a className="entry-main" href="#/creer"><Wand2 size={22} strokeWidth={1.7} /><b>Créer</b><small>Une phrase → des idées et des angles</small></a>
          <div className="entry-actions">
            <a className="btn sm primary" href="#/creer">Une phrase</a>
            <a className="btn sm" href="#/bac"><Layers size={14} /> Plusieurs à la fois</a>
          </div>
        </div>
        <a className="entry" href="#/ideas"><Lightbulb size={22} strokeWidth={1.7} /><b>Mes idées</b><small>{live.length} en cours{toFilm ? ` · ${toFilm} à filmer` : ''}</small></a>
      </div>

      <div className="card to-finish">
        <div className="row between" style={{ alignItems: 'baseline' }}><h3 style={{ margin: 0 }}>À finir</h3><span className="tiny muted">épinglées, puis les plus avancées</span></div>
        {toFinish.length ? (
          <ul>
            {toFinish.map(({ i, pct }) => { const st = stageOf(i); const tone = ideaTone(i, pct); return (
              <li key={i.id} style={{ '--c': tone.color } as React.CSSProperties} onClick={() => go(`ideas/${i.id}`)}>
                <div className="tf-main">
                  <div className="row between"><span className="item-title">{i.title}</span><span className="tf-tag">{tone.label} · {pct} %</span></div>
                  <div className="tf-steps">{STAGES.map((x, k) => <span key={x} className={k < st ? 'done' : k === st ? 'cur' : ''} title={x} />)}</div>
                  <div className="tiny muted">Arrêtée à <b>{STAGES[st]}</b> · ensuite : {nextStep(i)}{i.parentId ? ' · variante' : ''}</div>
                </div>
                <button className={`tf-pin${i.favorite ? ' on' : ''}`} aria-label={i.favorite ? 'Désépingler' : 'Épingler'} onClick={(e) => { e.stopPropagation(); updateIdea(i.id, { favorite: !i.favorite }); }}><Pin size={15} /></button>
              </li>
            ); })}
          </ul>
        ) : <p className="small muted" style={{ marginTop: 8 }}>Aucune idée en cours : commence par <a href="#/creer">Créer</a>.</p>}
        <a className="small" href="#/ideas">Voir toutes mes idées →</a>
      </div>

      <div className="card">
        <div className="row between" style={{ marginBottom: 6 }}><span className="field-label" style={{ margin: 0 }}>Noter vite une observation</span><Dictate onText={(t) => setText((x) => (x ? x + ' ' : '') + t)} /></div>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ex. Dans ce film, la caméra ne quitte jamais la hauteur des yeux de l’enfant…" />
        <div className="row wrap" style={{ marginTop: 8 }}>
          <button className="btn primary" disabled={!text.trim()} onClick={() => capture(false)}>Enregistrer</button>
          <button className="btn" disabled={!text.trim()} onClick={() => capture(true)}>Enregistrer et développer</button>
          
        </div>
        {note && <p className="small muted" style={{ marginTop: 6 }}>{note} {note.includes('format proposé') && <a href="#/ideas">Voir</a>}</p>}
      </div>


      <h2>Cette semaine <span className="muted small">({week.replace('-W', ' · semaine ')})</span></h2>
      <div className="card">
        <WeekBar label="Analyse longue" n={wp.long.length} goal={settings.weeklyLong} />
        <WeekBar label="Analyses courtes" n={wp.short.length} goal={settings.weeklyShort} />
        <p className="small muted" style={{ margin: '6px 0 0' }}>Contenus techniques : {wp.tech.length} (sans quota) · {wp.planned.length} idée(s) planifiée(s) · compté sur : {settings.countOn === 'published' ? 'publication' : 'réalisation'}. <a href="#/planning">Planning →</a></p>
      </div>

      <div>
        <div>
          <h2>Reprendre une lecture</h2>
          {reading.length ? (
            <ul className="list">{reading.map((s) => (
              <li key={s.id} onClick={() => go(`docs/source/${s.id}`)}><div className="item-title">{s.title || s.url}</div><div className="item-meta"><span>{SOURCE_STATES[s.state]}</span>{s.media && <span>{s.media}</span>}{s.localFileId && <span>📎 hors ligne</span>}</div></li>
            ))}</ul>
          ) : <Empty>Aucune lecture en cours.</Empty>}
          {recentNotes.length > 0 && <p className="small" style={{ marginTop: 8 }}>Notes récentes : {recentNotes.map((n, i) => <span key={n.id}>{i ? ' · ' : ''}<a href={`#/docs/note/${n.id}`}>{n.title || 'Notes'}</a></span>)}</p>}
        </div>
      </div>

    </div>
  );
}

export function WeekBar({ label, n, goal }: { label: string; n: number; goal: number }) {
  const pct = goal ? Math.min(100, (n / goal) * 100) : 0;
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="progress"><i style={{ width: `${pct}%` }} /></div>
      <span className="muted">{n} / {goal}</span>
    </div>
  );
}

