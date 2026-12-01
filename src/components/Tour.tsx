import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, X, ChevronLeft, ChevronRight, RotateCcw, Play, Pause } from 'lucide-react';
import { IS_DEMO, resetDemo } from '../lib/demo';
import { seedDemo } from '../lib/demoSeed';

/** Une étape de la visite. `page` = écran concerné (pour le bouton « ? »), `go` = où l'emmener, `sel` = ce qu'on met en lumière. */
interface Step { page: string; go?: string; sel?: string; has?: string; up?: string; title: string; text: string }

const IDEA = 'ideas/sib1';
export const STEPS: Step[] = [
  { page: '', go: '', title: 'Bienvenue dans Cinema Lab', text: 'D’une observation de film à une vidéo publiée, étape par étape. Tout fonctionne ici, sur des exemples : crée, modifie, rien ne casse. Laisse-toi guider ou explore seul.' },
  { page: '', go: '', sel: '.home-entries', title: '1 · Créer ou reprendre', text: 'Deux portes d’entrée. Créer : une phrase devient des idées et des angles ; « Plusieurs à la fois » ouvre le Bac à idées pour une grosse session. Mes idées : tout ce que tu as déjà commencé.' },
  { page: '', go: '', sel: '.to-finish', title: 'À finir', text: 'Pour reprendre là où tu t’es arrêté : tes idées épinglées d’abord, puis les plus avancées. Chaque ligne montre l’étape atteinte et la suivante. L’épingle met une idée en priorité, même peu avancée.' },
  { page: '', go: '', sel: '.bar-row', up: '.card', title: 'L’objectif de la semaine', text: 'Ton rythme de publication (analyses longues, analyses courtes). Il se remplit tout seul quand une idée est réalisée ou publiée, et renvoie vers le Planning.' },
  { page: 'creer', go: 'creer', sel: 'textarea, .seed-folded', up: '.card', title: '2 · Créer : une phrase → plusieurs idées', text: 'Écris une phrase, une idée ou même un bout de script. L’assistant en tire plusieurs idées de vidéos. Essaie : touche « ✦ Générer des idées » (pendant la visite, la réponse est simulée).' },
  { page: 'creer', go: 'creer', title: 'Ce que l’assistant renvoie', text: 'Chaque idée proposée arrive avec : des angles à cocher, les formats qui lui vont, le temps estimé (doc, tournage, montage) et une structure de post Hook · Intro · Angles · Contradiction · Conclusion. « Garder et développer » crée la fiche. Si tu en gardes plusieurs, elles sont rangées ensemble : la première devient l’idée principale, les autres ses variantes.' },
  { page: 'ideas', go: 'ideas', sel: '.stage-tabs', title: '3 · Idées (la Bibliothèque)', text: 'L’onglet « Idées » en bas de l’écran (« Bibliothèque » sur ordinateur) : toutes tes idées, rangées en trois étapes : Dans les nuages (en travail), À filmer (script prêt), Filmées. Une idée avance toute seule d’un onglet à l’autre quand tu la finalises ou la coches « filmée ».' },
  { page: 'ideas', go: 'ideas', sel: '.idea-card', title: 'Lire une carte', text: 'Une carte = une idée. Sa couleur dit son état (légende en bas de page), la barre et le % ce qui est fait, « manque » ce qu’il reste à faire. « #7 » est son numéro de création ; en haut à droite, l’heure de sa dernière modification.' },
  { page: 'ideas', go: 'ideas', sel: '.ic-drawer-btn', title: 'Les variantes', text: 'Plusieurs versions d’une même idée ne s’éparpillent pas : elles sont rangées sous l’idée principale, dans ce tiroir (V2, V3…). Celles gardées « pour plus tard » y sont signalées.' },
  { page: 'ideas', go: 'ideas', sel: '.idea-card', title: 'Appui long : menu ou déplacement', text: 'Reste appuyé sur une carte : une barre se remplit. Relâche après le repère (0,5 s) → menu : importance, épingler, idée principale ou variante. Continue jusqu’au bout (1,1 s) → la carte se décroche : glisse-la sur une autre idée pour en faire une variante.' },
  { page: 'ideas', go: 'ideas', sel: 'details.filters', title: 'Filtres et tris', text: 'Repliés pour garder l’écran calme : par œuvre, par difficulté de documentation, et tri par activité, numéro, création ou priorité.' },
  { page: 'idea', go: IDEA, sel: '.estimate-bar', title: '4 · La fiche d’une idée', text: 'Tout le travail d’une idée se fait ici. En haut, le temps estimé (documentation, tournage, montage), recalculé en direct à chaque modification. « Ré-estimer avec l’IA » donne un avis plus fin.' },
  { page: 'idea', go: IDEA, sel: '.guide', title: 'Le guide en 6 étapes', text: 'L’idée → Documentation → Angle → Structure → Script → Finaliser. Chaque étape validée fait avancer la carte dans la Bibliothèque. Dans chaque étape, le bouton ✦ demande à l’IA de t’aider sur ce point précis (trouver des angles, proposer une structure, écrire une première version du script…).' },
  { page: 'idea', go: IDEA, sel: '.guide', title: 'Structure et script', text: 'La structure découpe la vidéo en temps forts, chacun avec sa durée en secondes et son texte. « ✓ Valider ce temps fort » le date et le grise ; le modifier retire la validation. Le script a deux onglets : la version de l’IA et « Ma version », que tu réécris avec ta voix.' },
  { page: 'idea', go: IDEA, sel: 'a[href$="/recap"]', title: 'Finaliser → À filmer', text: 'Quand le script est prêt, « Finaliser » fait passer l’idée « À filmer ». La fiche récap rassemble alors tout ce qu’il faut pour le tournage.' },
  { page: 'recap', go: `${IDEA}/recap`, sel: '.recap', title: 'La fiche récap', text: 'Une page claire pour tourner : hook, structure minutée, script, angle, sources. Elle s’exporte en PDF (ou s’imprime) pour l’avoir sur le plateau ou la confier à un monteur.' },
  { page: 'atelier', go: 'atelier', sel: '.tiles', title: '5 · L’Atelier éditorial', text: 'Des outils pour travailler une idée en profondeur : trouver de vraies sources sur le web, construire l’idée, relire un script sans le réécrire, écrire avec aide, tester si l’angle tient. Sans clé IA, chaque outil donne un prompt à copier dans Gemini ou ChatGPT, et tu colles la réponse.' },
  { page: 'bac', go: 'bac', title: '6 · Le Bac à idées', text: 'Pour vider ta tête d’un coup : colle une liste en vrac (notes de téléphone, idées de la semaine). L’assistant la découpe en idées séparées, chacune avec son format et son temps estimé, et tu valides une par une ce qui entre dans la Bibliothèque.' },
  { page: 'docs', go: 'docs', title: '7 · La Documentation', text: 'Tes sources (articles, interviews, making-of) et tes notes de lecture. Dans une note, les faits, tes interprétations et les hypothèses sont séparés : une vidéo d’analyse ne présente jamais une hypothèse comme un fait. Chaque source est rattachée aux idées qu’elle nourrit.' },
  { page: 'formats', go: 'formats', title: '8 · Les Formats', text: 'Tes types de vidéos : durée, promesse au spectateur, structure type. L’assistant s’en sert pour proposer à chaque idée le format qui lui va le mieux.' },
  { page: 'films', go: 'films', title: '9 · La Filmothèque', text: 'Les œuvres que tu cites, avec les scènes repérées et tes notes. Une idée liée à un film le retrouve ici, et inversement.' },
  { page: 'planning', go: 'planning', title: '10 · Le Planning', text: 'Place tes idées sur les semaines à venir pour tenir ton rythme de publication, et vois d’un coup d’œil ce qui sort quand.' },
  { page: 'stats', go: 'stats', title: '11 · Les Statistiques', text: 'Combien d’idées passent de l’observation à la publication, combien de temps ça prend, et à quelle étape elles bloquent le plus souvent.' },
  { page: '', go: '', sel: '[aria-label="Noter une amélioration"]', title: 'Faire évoluer l’app', text: 'Sur chaque écran, ce bouton note une remarque sur l’app (avec une capture si besoin), sans quitter la page. Toutes les remarques se retrouvent dans « Améliorations ».' },
  { page: '', go: '', sel: '.tour-help', title: 'C’est à toi', text: 'Ce bouton « ? » réexplique l’écran où tu te trouves, à tout moment. Explore librement : crée une idée, glisse une carte, génère des idées dans Créer. Tout est un exemple.' },
];

/** Écran courant, au format des `page` des étapes. */
export function pageOf(hash: string) {
  const p = hash.replace(/^#\/?/, '').split('?')[0];
  if (/^ideas\/[^/]+\/recap/.test(p)) return 'recap';
  if (/^ideas\/[^/]+/.test(p)) return 'idea';
  return p.split('/')[0];
}

function findEl(s: Step): HTMLElement | null {
  if (!s.sel) return null;
  const all = [...document.querySelectorAll<HTMLElement>(s.sel)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed');
  const el = s.has ? all.find((e) => e.textContent?.includes(s.has!)) : all[0];
  return (el && s.up ? (el.closest(s.up) as HTMLElement | null) ?? el : el) ?? null;
}

const OPEN_EVENT = 'cil-tour-open';
/** Bouton « ? » de la barre du haut : réexplique l'écran courant. */
export function TourHelpButton() {
  if (!IS_DEMO) return null;
  return <button className="round-btn tour-help" aria-label="Explication de cet écran" title="Explication de cet écran" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: 'page' }))}><HelpCircle size={19} /></button>;
}

/** Visite guidée (uniquement avec « ?visite » dans l'adresse). */
export function Tour() {
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [k, setK] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [auto, setAuto] = useState(false); // mode auto : la visite avance toute seule
  const bubbleRef = useRef<HTMLDivElement>(null);
  // La bulle reste toujours entière à l'écran (iPhone : barre d'état en haut, menu et barre de Safari en bas).
  useLayoutEffect(() => {
    const b = bubbleRef.current; if (!b) return;
    b.style.translate = '';
    const br = b.getBoundingClientRect(), minTop = 52, maxBottom = window.innerHeight - 96;
    if (br.top < minTop) b.style.translate = `0 ${minTop - br.top}px`;
    else if (br.bottom > maxBottom && br.top - (br.bottom - maxBottom) >= minTop) b.style.translate = `0 ${maxBottom - br.bottom}px`;
  });

  useEffect(() => {
    if (!IS_DEMO) return;
    seedDemo().catch(() => { /* */ });
    try {
      if (!localStorage.getItem('cil.create.draft')) localStorage.setItem('cil.create.draft', JSON.stringify('Dans Her, tout le monde porte du corail sauf quand Theodore est seul.'));
      if (!sessionStorage.getItem('cil.tour.shown')) { sessionStorage.setItem('cil.tour.shown', '1'); setSteps(STEPS); setK(0); }
    } catch { /* */ }
    const open = (e: Event) => {
      setAuto(false);
      if ((e as CustomEvent).detail === 'all') { setSteps(STEPS); setK(0); return; }
      const here = pageOf(location.hash);
      const mine = STEPS.filter((s) => s.page === here && (here !== '' || s.sel !== '.tour-help'));
      setSteps(mine.length ? mine.map((s) => ({ ...s, go: undefined })) : [{ page: here, title: 'Cet écran', text: 'Cet écran n’a pas encore d’explication détaillée. Relance la visite complète pour voir comment tout s’enchaîne.' }]);
      setK(0);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  const step = steps?.[k];
  const dwell = step ? Math.min(15000, Math.max(6000, 3000 + step.text.length * 40)) : 0;
  useEffect(() => {
    if (!auto || !steps || !step) return;
    const t = window.setTimeout(() => { if (k < steps.length - 1) setK(k + 1); else { setAuto(false); setSteps(null); } }, dwell + (step.go !== undefined ? 700 : 0));
    return () => clearTimeout(t);
  }, [auto, steps, step, k, dwell]);
  const measure = useCallback(() => { if (step) { const el = findEl(step); setRect(el ? el.getBoundingClientRect() : null); } }, [step]);

  // Aller à l'écran de l'étape, attendre l'élément, le centrer.
  useEffect(() => {
    if (!step) return;
    if (step.go !== undefined && pageOf(location.hash) !== pageOf('#/' + step.go)) location.hash = '/' + step.go;
    setRect(null);
    let tries = 0; let t = 0;
    const look = () => {
      const el = findEl(step);
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); t = window.setTimeout(measure, 450); return; }
      if (++tries < 25) t = window.setTimeout(look, 80);
    };
    t = window.setTimeout(look, step.go !== undefined ? 250 : 0);
    return () => clearTimeout(t);
  }, [step, measure]);
  useLayoutEffect(() => {
    if (!step) return;
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true);
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); };
  }, [step, measure]);

  if (!IS_DEMO || !steps || !step) return null;
  const close = () => { setSteps(null); setAuto(false); };
  const last = k === steps.length - 1;
  const vw = window.innerWidth, vh = window.innerHeight;
  const W = Math.min(380, vw - 32);
  // Bulle sous l'élément s'il y a la place, sinon au-dessus ; centrée si pas d'élément.
  let style: React.CSSProperties = { width: W, left: (vw - W) / 2, top: Math.max(80, vh / 2 - 140) };
  if (rect) {
    const left = Math.min(Math.max(16, rect.left + rect.width / 2 - W / 2), vw - W - 16);
    const below = rect.bottom + 14, roomBelow = vh - below - 110;
    style = roomBelow > 230 ? { width: W, left, top: below } : { width: W, left, bottom: Math.max(100, vh - rect.top + 14) };
    if (rect.height > vh * 0.6) style = { width: W, left, bottom: 110 };
  }
  return createPortal(
    <div className="tour" role="dialog" aria-label="Visite guidée">
      {rect ? <div className="tour-spot" style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }} /> : <div className="tour-dim" />}
      <div className="tour-bubble" style={style} ref={bubbleRef}>
        <div className="tour-head">
          <span className="tour-count">{k + 1} / {steps.length}</span>
          <button className="icon-btn" aria-label="Fermer la visite" onClick={close}><X size={16} /></button>
        </div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        {auto && <div className="tour-timer" key={k} style={{ animationDuration: `${dwell + (step.go !== undefined ? 700 : 0)}ms` }} />}
        {steps === STEPS && k === 0 && !auto ? (
          <div className="tour-foot tour-choice">
            <button className="btn sm ghost" onClick={close}>Explorer seul</button>
            <button className="btn sm" onClick={() => setK(1)}>Pas à pas <ChevronRight size={15} /></button>
            <button className="btn sm primary" onClick={() => { setAuto(true); setK(1); }}><Play size={14} /> Mode auto</button>
          </div>
        ) : (
          <div className="tour-foot">
            <button className="btn sm ghost" disabled={k === 0} onClick={() => setK(k - 1)}><ChevronLeft size={15} /> Retour</button>
            <button className="btn sm ghost" onClick={() => setAuto(!auto)} aria-label={auto ? 'Mettre en pause' : 'Lecture automatique'}>{auto ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Auto</>}</button>
            {last ? <button className="btn sm primary" onClick={close}>Terminer</button>
              : <button className="btn sm primary" onClick={() => setK(k + 1)}>Suivant <ChevronRight size={15} /></button>}
          </div>
        )}
        {last && steps !== STEPS && <button className="link-btn tiny tour-all" onClick={() => { setSteps(STEPS); setK(0); }}>Revoir la visite complète</button>}
      </div>
    </div>,
    document.body,
  );
}

/** Bandeau discret « Visite » : rappelle que ce sont des exemples, permet de relancer ou de recommencer. */
export function DemoBanner() {
  const [dots, setDots] = useState(() => { try { return localStorage.getItem('cil.infodots') !== '0'; } catch { return true; } });
  if (!IS_DEMO) return null;
  const toggle = () => { const v = !dots; setDots(v); window.dispatchEvent(new CustomEvent('cil-infodots', { detail: v })); };
  return (
    <div className="demo-banner">
      <span>Visite · données d’exemple</span>
      <button onClick={() => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: 'all' }))}>Visite guidée</button>
      <button className={dots ? 'on' : ''} onClick={toggle} aria-pressed={dots} title="Afficher ou masquer les pastilles d’explication">ⓘ {dots ? 'on' : 'off'}</button>
      <button onClick={() => { if (confirm('Effacer tout ce que tu as fait dans la visite et repartir des exemples ?')) resetDemo(); }} aria-label="Recommencer la visite"><RotateCcw size={13} /></button>
    </div>
  );
}
