import React, { useState, useEffect } from "react";
import { getAllKits, getAllGruppiTaglio, spostaKit } from "../firebase/service";
import { targheEsistenti, occupante, targaEsclusiva, normalizzaTarga, DISLOCAZIONI } from "../spostamento";

const COLL = { kit: "kits", gt: "gruppi_taglio" };
const nome = it => `${it.tipo === "kit" ? "Kit" : "Gruppo"} ${it.numero} — ${it.nome}`;

// Cambio rapido targa / dislocazione di un kit (tipo="kit") o gruppo taglio (tipo="gt").
// Targa occupata da un altro dello stesso tipo → avviso e scelta di dove metterlo.
export default function SpostaModal({ item, tipo, campo, onClose, onDone }) {
  const [tutti, setTutti] = useState([]);
  const [targa, setTarga] = useState(normalizzaTarga(item.mezzo));
  const [disl, setDisl] = useState(item.dislocazione || DISLOCAZIONI[0]);
  const [motivo, setMotivo] = useState("");
  const [altraTarga, setAltraTarga] = useState(targaEsclusiva(item.mezzo) ? item.mezzo.trim() : "");
  const [altraDisl, setAltraDisl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([getAllKits(), getAllGruppiTaglio()]).then(([k, g]) =>
      setTutti([...k.map(x => ({ ...x, tipo: "kit" })), ...g.map(x => ({ ...x, tipo: "gt" }))]));
  }, []);

  const self = { id: item.id, tipo };
  const targhe = targheEsistenti(tutti);
  const tipoMezzoDi = t => (t === normalizzaTarga(item.mezzo) ? item.tipoMezzo : targhe.find(x => x.mezzo === t)?.tipoMezzo) || "";
  const occ = targa !== normalizzaTarga(item.mezzo) ? occupante(targa, self, tutti) : null;
  const liberePerAltro = targhe.filter(t => t.mezzo !== targa && (t.mezzo === normalizzaTarga(item.mezzo) || !occupante(t.mezzo, occ || self, tutti)));
  const invariato = targa === (item.mezzo || "") && disl === (item.dislocazione || "");
  const manca = occ && (!altraTarga || !altraDisl);

  // Effetto sul vecchio occupante: spostato per primo, così la targa si libera prima dell'assegnazione.
  // shortcut: due scritture sequenziali, non atomiche; se la seconda fallisce l'altro è già spostato.
  async function conferma() {
    setSaving(true);
    try {
      if (occ) await spostaKit(occ.id, tipoMezzoDi(altraTarga), altraTarga, altraDisl, `Liberata per ${nome({ ...item, tipo })}`, COLL[tipo]);
      await spostaKit(item.id, tipoMezzoDi(targa), targa, disl, motivo, COLL[tipo]);
      await onDone();
      onClose();
    } catch (e) { alert("Errore: " + e.message); setSaving(false); }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Sposta {nome({ ...item, tipo })}</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
          <div className="form-group"><label>Targa</label>
            <select autoFocus={campo === "targa"} value={targa} onChange={e => setTarga(e.target.value)}>
              {targhe.map(t => <option key={t.mezzo} value={t.mezzo}>{t.mezzo}{t.tipoMezzo ? ` — ${t.tipoMezzo}` : ""}</option>)}
            </select></div>
          <div className="form-group"><label>Dislocazione</label>
            <select autoFocus={campo === "dislocazione"} value={disl} onChange={e => setDisl(e.target.value)}>
              {DISLOCAZIONI.map(d => <option key={d} value={d}>{d}</option>)}
            </select></div>
          <div className="form-group" style={{ gridColumn:"1 / -1" }}><label>Motivo (facoltativo)</label>
            <input value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="es. Mezzo in manutenzione"/></div>
        </div>

        {occ && (
          <div className="section-blue" style={{ marginTop:14 }}>
            <div className="section-label blue">⚠ Targa {targa} già occupata da {nome(occ)}</div>
            <div style={{ fontSize:12, margin:"4px 0 10px" }}>Se procedi, sposti anche quello. Dove lo metti?</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
              <div className="form-group"><label>Nuova targa di {nome(occ).split(" — ")[0]}</label>
                <select value={altraTarga} onChange={e => setAltraTarga(e.target.value)}>
                  <option value="">— scegli —</option>
                  {liberePerAltro.map(t => <option key={t.mezzo} value={t.mezzo}>{t.mezzo}{t.tipoMezzo ? ` — ${t.tipoMezzo}` : ""}</option>)}
                </select></div>
              <div className="form-group"><label>Nuova dislocazione</label>
                <select value={altraDisl} onChange={e => setAltraDisl(e.target.value)}>
                  <option value="">— scegli —</option>
                  {DISLOCAZIONI.map(d => <option key={d} value={d}>{d}</option>)}
                </select></div>
            </div>
          </div>
        )}

        <div style={{ display:"flex", justifyContent:"flex-end", gap:10, marginTop:20 }}>
          <button className="btn btn-secondary" onClick={onClose}>Annulla</button>
          <button className="btn btn-primary" onClick={conferma} disabled={saving || invariato || manca || !tutti.length}>
            {saving ? "Salvataggio..." : occ ? `Procedi e sposta anche ${nome(occ).split(" — ")[0]}` : "Conferma"}
          </button>
        </div>
      </div>
    </div>
  );
}
