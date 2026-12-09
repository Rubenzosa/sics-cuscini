import { targheEsistenti, occupante, targaEsclusiva } from "./spostamento";

const items = [
  { id: "k1", tipo: "kit", mezzo: "VF 1", tipoMezzo: "APS" },
  { id: "g1", tipo: "gt", mezzo: "VF 1", tipoMezzo: "APS" },
  { id: "k2", tipo: "kit", mezzo: "MAGAZZINO" },
  { id: "k3", tipo: "kit", mezzo: "MAGAZZINO" },
];

test("targhe uniche e ordinate", () => {
  expect(targheEsistenti(items).map(t => t.mezzo)).toEqual(["MAGAZZINO", "VF 1"]);
});
test("kit e gruppo taglio possono condividere la targa", () => {
  expect(occupante("VF 1", { id: "k9", tipo: "kit" }, items)?.id).toBe("k1");
  expect(occupante("VF 1", { id: "g9", tipo: "gt" }, items)?.id).toBe("g1");
});
test("se stesso non conta; MAGAZZINO sempre libero", () => {
  expect(occupante("VF 1", { id: "k1", tipo: "kit" }, items)).toBeNull();
  expect(occupante("MAGAZZINO", { id: "k9", tipo: "kit" }, items)).toBeNull();
});

test("Magazzino/MAGAZZINO unificati in maiuscolo; targa senza numeri mai esclusiva", () => {
  const t = targheEsistenti([{ id: "a", tipo: "kit", mezzo: "Magazzino" }, { id: "b", tipo: "kit", mezzo: "MAGAZZINO" }]);
  expect(t.map(x => x.mezzo)).toEqual(["MAGAZZINO"]);
  expect(targaEsclusiva("FUORI SERVIZIO")).toBe(false);
  expect(targaEsclusiva("VF 24491")).toBe(true);
});
