// Regole di assegnazione targa: solo le targhe con numeri (es. "VF 24491") ospitano al massimo
// un kit cuscini e un gruppo taglio. Le altre (MAGAZZINO, FUORI SERVIZIO) sono libere e in maiuscolo.
export const targaEsclusiva = t => /\d/.test(t || "");
export const normalizzaTarga = t => { const s = (t || "").trim(); return targaEsclusiva(s) ? s : s.toUpperCase(); };

// items: [{ id, tipo: "kit"|"gt", mezzo, tipoMezzo }]
export function targheEsistenti(items) {
  const m = new Map();
  items.forEach(it => { const t = normalizzaTarga(it.mezzo); if (t && !m.has(t)) m.set(t, it.tipoMezzo || ""); });
  return [...m].map(([mezzo, tipoMezzo]) => ({ mezzo, tipoMezzo })).sort((a, b) => a.mezzo.localeCompare(b.mezzo));
}

// Chi occupa già `targa` per il tipo dell'elemento `self` (esclude se stesso).
export function occupante(targa, self, items) {
  if (!targaEsclusiva(targa)) return null;
  return items.find(it => it.tipo === self.tipo && it.id !== self.id && normalizzaTarga(it.mezzo) === targa) || null;
}

export const DISLOCAZIONI = ["Sede Centrale","Magazzino","Montepulciano","Montalcino","Poggibonsi","Piancastagnaio"];
