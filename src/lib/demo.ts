// Mode visite : la vraie app, ouverte avec « ?visite » dans l'adresse, sur des données d'exemple.
// Tout est isolé de l'app réelle : autre base IndexedDB (sans synchro), stockage local préfixé
// (donc aucune clé d'IA, aucun brouillon de l'app réelle n'est visible), et aucun appel réseau vers une IA.
// Ce module doit être importé en tout premier (main.tsx).

export const IS_DEMO = typeof location !== 'undefined' && new URLSearchParams(location.search).has('visite');
export const DEMO_DB_NAME = 'cinema-idea-lab-visite';
export const DEMO_LINK = 'https://deepboy23.github.io/cinema-idea-lab/?visite';

export const DEMO_AI_MESSAGE = 'Visite sans clé : l’assistant n’est simulé que dans « Créer ». Pour essayer la vraie IA partout, colle une clé Gemini (gratuite) dans Paramètres : elle reste sur cet appareil, dans la visite seulement.';
/** Renseigné par lib/ai.ts : vrai quand une clé a été saisie dans la visite (l'IA réelle est alors autorisée). */
export const demoAI = { real: () => false };

if (IS_DEMO) {
  // 1. Stockage local séparé : chaque clé est préfixée « visite: ».
  const P = 'visite:';
  for (const proto of [Storage.prototype]) {
    const get = proto.getItem, set = proto.setItem, del = proto.removeItem, key = proto.key;
    proto.getItem = function (k: string) { return get.call(this, P + k); };
    proto.setItem = function (k: string, v: string) { return set.call(this, P + k, v); };
    proto.removeItem = function (k: string) { return del.call(this, P + k); };
    proto.clear = function () {
      const mine: string[] = [];
      for (let i = 0; i < this.length; i++) { const k = key.call(this, i); if (k?.startsWith(P)) mine.push(k); }
      mine.forEach((k) => del.call(this, k));
    };
  }
  // 2. Aucun appel aux IA tant qu'aucune clé n'a été saisie dans la visite.
  const realFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!demoAI.real() && /generativelanguage\.googleapis|api\.openai|api\.anthropic|claude\.ai\/api/.test(url)) return Promise.reject(new Error(DEMO_AI_MESSAGE));
    return realFetch(input, init);
  };
}

/** Recommencer la visite de zéro (efface uniquement la base et le stockage de la visite). */
export async function resetDemo() {
  if (!IS_DEMO) return;
  try { localStorage.clear(); sessionStorage.clear(); } catch { /* */ }
  await new Promise((r) => { const q = indexedDB.deleteDatabase(DEMO_DB_NAME); q.onsuccess = q.onerror = q.onblocked = r; });
  location.reload();
}
