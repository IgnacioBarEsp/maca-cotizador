import { expect, it } from "vitest";
import { accept, book, cancel, copy, link, reserve, send } from "../src/domain/sent-quote";

const W = "w:1", P = "p|1", V = "v:1";
const base = {
  workshopId: W, proposalId: P, versionId: V,
  options: [
    { optionId: "o:1", variantId: "x|1", priceCents: 100 },
    { optionId: "o|1", variantId: "x:1", priceCents: 250 },
  ],
};
const fresh = () => send(base);
const A = { workshopId: W, proposalId: P, versionId: V, optionId: "o:1", variantId: "x|1" };
const B = { workshopId: W, proposalId: P, versionId: V, optionId: "o|1", variantId: "x:1" };

it('envía congelado, proyecta y valida opciones', () => {
  const raw = { ...base, options: [{ optionId: "o:1", variantId: "x:1", priceCents: 0, extra: 1 }] };
  const s = send(raw);
  expect(Object.keys(s.options[0]!)).toEqual(["optionId", "variantId", "priceCents"]); expect(s.options).not.toBe(raw.options); expect([s, s.options, s.options[0]].every(Object.isFrozen)).toBe(true);
  const repeated = send({ ...base, options: [{ optionId: "a", variantId: "x", priceCents: 1 }, { optionId: "b", variantId: "x", priceCents: 1 }] });
  expect(repeated.options).toHaveLength(2);
  expect(() => send({ ...base, workshopId: " w" })).toThrow(); expect(() => send({ ...base, proposalId: "p " })).toThrow(); expect(() => send({ ...base, versionId: "" })).toThrow();
  expect(() => send({ ...base, options: [{ optionId: "", variantId: "v", priceCents: 1 }] })).toThrow(); expect(() => send({ ...base, options: [{ optionId: "o", variantId: "v ", priceCents: 1 }] })).toThrow();
  expect(() => send({ ...base, options: new Array<{ optionId: string; variantId: string; priceCents: number }>(2) })).toThrow();
  expect(() => send({ ...base, options: [{ optionId: "o", variantId: "v", priceCents: 1.5 }] })).toThrow(); expect(() => send({ ...base, options: [{ optionId: "o", variantId: "v", priceCents: -1 }] })).toThrow();
  expect(() => send({ ...base, options: [{ optionId: "o", variantId: "v", priceCents: Number.MAX_SAFE_INTEGER + 1 }] })).toThrow();
  expect(() => send({ ...base, options: [{ optionId: "o", variantId: "v", priceCents: 1 }, { optionId: "o", variantId: "v", priceCents: 2 }] })).toThrow();
});

it('acepta B de la versión enviada aunque se consulte A', () => {
  const sent = fresh();
  const a = accept(sent, A);
  expect(sent.accepted).toBeNull(); expect(a.accepted).toBe(sent.options[0]); expect(Object.isFrozen(a) && Object.isFrozen(a.accepted)).toBe(true);
  expect(accept(a, A)).toBe(a); expect(() => accept(a, B)).toThrow();
  const b = accept(sent, B);
  expect(b).not.toBe(a); expect(b.accepted).toBe(sent.options[1]); expect(b.accepted?.priceCents).toBe(250);
  expect(() => accept(sent, { ...A, workshopId: "w:2" })).toThrow(); expect(() => accept(sent, { ...A, proposalId: "p:2" })).toThrow();
  expect(() => accept(sent, { ...A, versionId: "v:2" })).toThrow(); expect(() => accept(sent, { ...A, variantId: "x:1" })).toThrow(); expect(() => accept(sent, { ...A, optionId: "missing" })).toThrow();
});

it('copia sin heredar aceptación ni reserva', () => {
  const sent = accept(fresh(), B);
  const cp = copy(sent, "p|2", "v:2");
  expect(cp.accepted).toBeNull(); expect(cp.options).not.toBe(sent.options); expect(cp.options[1]).toEqual(sent.options[1]); expect(cp.options[1]).not.toBe(sent.options[1]);
  expect(Object.isFrozen(cp) && Object.isFrozen(cp.options) && Object.isFrozen(cp.options[1])).toBe(true);
  expect(() => accept(cp, B)).toThrow(); expect(() => copy(sent, P, "v:2")).toThrow(); expect(() => copy(sent, "p|2", V)).toThrow();
  const b = reserve(book(W), sent, "d:1", "op:1", "f:1");
  const cpAcc = accept(cp, { ...B, proposalId: "p|2", versionId: "v:2" });
  expect(() => link(b, cpAcc, "ord:1")).toThrow(); expect(() => cancel(b, cpAcc)).toThrow();
});

it('reserva, reintenta, vincula y anula sin reutilizar', () => {
  const sent = accept(fresh(), B);
  const b0 = book(W);
  expect(Object.isFrozen(b0) && Object.isFrozen(b0.reservations)).toBe(true); expect(b0.reservations).toHaveLength(0);
  const b1 = reserve(b0, sent, "d:1", "op|1", "folio:1");
  expect(b1.reservations[0]).toMatchObject({ proposalId: P, versionId: V, folio: "folio:1", orderId: null, cancelled: false });
  expect(Object.isFrozen(b1) && Object.isFrozen(b1.reservations) && Object.isFrozen(b1.reservations[0])).toBe(true);
  expect(reserve(b1, sent, "d:1", "op|1", "folio:1")).toBe(b1);
  const b2 = link(b1, sent, "order:1");
  expect(link(b2, sent, "order:1")).toBe(b2); expect(() => link(b2, sent, "order:2")).toThrow();
  const b3 = cancel(b2, sent);
  expect(b3.reservations[0]).toMatchObject({ orderId: "order:1", cancelled: true }); expect(b2.reservations[0]?.cancelled).toBe(false);
  expect(() => cancel(b3, sent)).toThrow(); expect(() => link(b3, sent, "order:1")).toThrow(); expect(() => link(b3, sent, "order:3")).toThrow();
  expect(reserve(b3, sent, "d:1", "op|1", "folio:1")).toBe(b3);
  const other = accept(copy(sent, "p:2", "v:2"), { ...B, proposalId: "p:2", versionId: "v:2" });
  const b4 = reserve(b3, other, "d:2", "op:2", "folio:2");
  expect(() => link(b4, other, "order:1")).toThrow();
});

it('rechaza colisiones de reserva y folio', () => {
  const sent = accept(fresh(), B);
  const b = reserve(book(W), sent, "d:1", "op:1", "f:1");
  const other = copy(sent, "p:2", "v:2");
  expect(() => reserve(b, sent, "d:1", "op:1", "f:2")).toThrow(); expect(() => reserve(b, other, "d:1", "op:1", "f:1")).toThrow();
  expect(() => reserve(b, other, "d:2", "op:2", "f:1")).toThrow(); expect(() => reserve(b, sent, "d:2", "op:2", "f:2")).toThrow();
  expect(reserve(b, other, "d:2", "op:1", "f:2").reservations).toHaveLength(2);
});

it('rechaza enlaces y anulaciones inválidas', () => {
  const sent = fresh();
  const b = reserve(book(W), sent, "d:1", "op:1", "f:1");
  expect(() => link(b, sent, "ord:1")).toThrow();
  const acc = accept(sent, B);
  const forgedPrice = JSON.parse(JSON.stringify(acc));
  forgedPrice.accepted.priceCents = 251;
  expect(() => accept(forgedPrice, B)).toThrow();
  expect(() => link(b, forgedPrice, "ord:1")).toThrow();
  const linkedB = link(b, JSON.parse(JSON.stringify(acc)), "ord:1");
  expect(linkedB.reservations[0]?.orderId).toBe("ord:1");
  expect(linkedB.reservations[0]?.accepted?.priceCents).toBe(250);
  expect(() => link(linkedB, accept(sent, A), "ord:1")).toThrow();
  const altered = JSON.parse(JSON.stringify(sent));
  altered.options[0].priceCents = 101;
  expect(() => reserve(b, altered, "d:1", "op:1", "f:1")).toThrow();
  const alteredAccepted = accept(altered, B);
  expect(() => link(b, alteredAccepted, "ord:1")).toThrow();
  expect(() => cancel(b, alteredAccepted)).toThrow();
  let priceReads = 0;
  const priceValues = [1, 0, -1];
  const getterSent = send({
    workshopId: W,
    proposalId: "p:getter",
    versionId: "v:getter",
    options: [{
      optionId: "o:getter",
      variantId: "v:getter",
      get priceCents() {
        const value = priceValues[priceReads];
        priceReads++;
        if (value === undefined) {
          throw new Error("read");
        }
        return value;
      },
    }],
  });
  expect(priceReads).toBe(1);
  expect(getterSent.options[0]?.priceCents).toBe(1);
  const duplicate = JSON.parse(JSON.stringify(fresh()));
  duplicate.options[1].optionId = duplicate.options[0].optionId;
  expect(() => reserve(book(W), duplicate, "d:2", "op:2", "f:2")).toThrow();
  const empty = JSON.parse(JSON.stringify(fresh()));
  empty.options = [];
  expect(() => reserve(book(W), empty, "d:3", "op:3", "f:3")).toThrow();
  const badVersion = JSON.parse(JSON.stringify(fresh()));
  badVersion.versionId = " v:bad ";
  expect(() => reserve(book(W), badVersion, "d:4", "op:4", "f:4")).toThrow();
  const stale = accept(copy(acc, "p:2", "v:2"), { ...B, proposalId: "p:2", versionId: "v:2" });
  expect(() => link(b, stale, "ord:1")).toThrow(); expect(() => cancel(b, stale)).toThrow();
  const emptyOther = book("w:2");
  expect(() => reserve(emptyOther, acc, "d:1", "op:1", "f:1")).toThrow(); expect(() => link(emptyOther, acc, "ord:1")).toThrow(); expect(() => cancel(emptyOther, acc)).toThrow();
  const s2 = accept(send({ ...base, workshopId: "w:2" }), { ...B, workshopId: "w:2" });
  const w2 = reserve(emptyOther, s2, "d:1", "op:1", "f:1");
  expect(w2.workshopId).toBe("w:2"); expect(w2.reservations).toHaveLength(1);
});
