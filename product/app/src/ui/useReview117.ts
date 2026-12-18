import { useEffect, useRef, useState } from 'react';
import { readReview117, type Review117 } from '../quote/review117';
import { present117, type Presentation117 } from '../quote/present117';
import type { ReviewProps117 } from './reviewProps117';
import { validUntilFor } from '../../../shared/src/domain/quote';

const chosenKeys = (r: Review117): string[] => { const k: string[] = []; for (const p of r.parts) if (p.chosen !== null) k.push(p.chosen); return k; };

export function useReview117(props: ReviewProps117) {
  const [data, setData] = useState<Review117 | null>(null);
  const [proof, setProof] = useState<Presentation117 | null>(null);
  const [notice, setNotice] = useState('');
  const [preparing, setPreparing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [failed, setFailed] = useState(false);
  const propsRef = useRef(props); propsRef.current = props;
  const mountedRef = useRef(true), dataRef = useRef<Review117 | null>(null), proofRef = useRef<Presentation117 | null>(null), proofForRef = useRef<Review117 | null>(null);
  const freshBaseRef = useRef<Parameters<ReviewProps117['write']>[0] | null>(null), confirmedRef = useRef(false), busyRef = useRef(false), writeRef = useRef(false);
  const opRef = useRef(0), readToken = useRef(0), proofToken = useRef(0);
  const clearProof = () => { proofRef.current = null; proofForRef.current = null; setProof(null); };
  const commit = (next: Review117) => {
    dataRef.current = next; setData(next); proofToken.current++; clearProof(); setPreparing(true); setFailed(false); propsRef.current.photos.retain(chosenKeys(next));
  };
  const prepare = (target: Review117) => {
    const token = ++proofToken.current; clearProof(); setPreparing(true); setFailed(false); setNotice('');
    const fail = () => {
      if (!mountedRef.current || token !== proofToken.current || dataRef.current !== target) return;
      if (!propsRef.current.current()) { setPreparing(false); return; }
      clearProof(); setFailed(true); setNotice('No se pudo preparar la presentación. Comprueba la imagen seleccionada.'); setPreparing(false);
    };
    void present117(target, propsRef.current.photos, () => mountedRef.current && propsRef.current.current()).then((pr) => {
      if (!mountedRef.current || token !== proofToken.current || dataRef.current !== target) return;
      if (!propsRef.current.current()) { setPreparing(false); return; }
      if (!pr) { fail(); return; }
      proofRef.current = pr; proofForRef.current = target; setProof(pr); setFailed(false); setNotice(''); setPreparing(false);
    }).catch(fail);
  };
  const load = () => {
    const token = ++readToken.current; setFailed(false); setNotice(''); setPreparing(true);
    const fail = () => {
      if (!mountedRef.current || token !== readToken.current) return;
      if (!propsRef.current.current()) { setPreparing(false); return; }
      dataRef.current = null; setData(null); clearProof(); setFailed(true); setNotice('No se pudo leer la revisión.'); setPreparing(false);
    };
    void readReview117(propsRef.current).then((d) => {
      if (!mountedRef.current || token !== readToken.current) return;
      if (!propsRef.current.current()) { setPreparing(false); return; }
      if (!d) { fail(); return; }
      dataRef.current = d; setData(d); proofToken.current++; clearProof(); setFailed(false); setNotice(''); propsRef.current.photos.retain(chosenKeys(d));
    }).catch(fail);
  };
  const begin = (): number | null => {
    if (busyRef.current || writeRef.current) return null;
    const op = ++opRef.current; busyRef.current = true; setBusy(true); return op;
  };
  const end = (op: number) => { if (op !== opRef.current) return; busyRef.current = false; if (mountedRef.current) setBusy(false); };
  const beginWrite = (): number | null => {
    if (writeRef.current || busyRef.current) return null;
    writeRef.current = true; const op = ++opRef.current; busyRef.current = true; setBusy(true); return op;
  };
  const endWrite = (op: number) => { writeRef.current = false; end(op); };
  const editable = () => { const cur = dataRef.current; return mountedRef.current && propsRef.current.current() && cur !== null && !cur.sent && !confirmedRef.current && !busyRef.current && !writeRef.current; };
  const closeWith = (result: 'draft' | 'sent' | 'undo') => {
    if (!mountedRef.current || !propsRef.current.current()) return;
    confirmedRef.current = false; setConfirmed(false); freshBaseRef.current = null; propsRef.current.close(result);
  };
  const closeNow = () => { const result: 'draft' | 'sent' = confirmedRef.current || dataRef.current?.sent ? 'sent' : 'draft'; closeWith(result); };
  useEffect(() => {
    mountedRef.current = true; load();
    return () => { mountedRef.current = false; readToken.current++; proofToken.current++; opRef.current++; busyRef.current = false; writeRef.current = false; propsRef.current.photos.clear(); };
  }, []);
  useEffect(() => {
    if (!data) { clearProof(); setPreparing(false); return; }
    prepare(data);
    return () => { proofToken.current++; };
  }, [data]);
  const change = (next: Review117) => { const cur = dataRef.current; if (!editable() || !cur || next === cur) return; setNotice(''); commit(next); };
  const pick = (index: number) => {
    const cur = dataRef.current;
    if (!editable() || !cur || !cur.parts[index]) return;
    setNotice(''); const op = begin(); if (op === null) return; const token = op;
    void (async () => {
      try {
        const r = await propsRef.current.photos.pick();
        if (!mountedRef.current || token !== opRef.current || !propsRef.current.current()) return;
        const live = dataRef.current;
        if (!live || live !== cur || live.sent || confirmedRef.current) return;
        if ('cancelled' in r) return;
        if ('problem' in r) { setNotice(r.problem || 'No se pudo elegir la imagen.'); return; }
        const key = propsRef.current.photos.stage(r.image);
        if (!mountedRef.current || token !== opRef.current || !propsRef.current.current()) return;
        const now = dataRef.current;
        if (!now || now !== cur || now.sent || confirmedRef.current) return;
        const parts: Review117['parts'] = now.parts.map((x, i) => i === index ? { ...x, chosen: key, source: 'chosen' as const } : x);
        commit({ ...now, parts });
      } catch { if (mountedRef.current && token === opRef.current && propsRef.current.current()) setNotice('No se pudo elegir la imagen.'); }
      finally { end(token); }
    })();
  };
  const toggleFolio = (checked: boolean) => {
    const cur = dataRef.current;
    if (!editable() || !cur) return;
    setNotice('');
    if (!checked) {
      if (cur.folio === null) return;
      const op = begin(); if (op === null) return; commit({ ...cur, folio: null }); end(op); return;
    }
    const op = begin(); if (op === null) return; const token = op;
    void (async () => {
      try {
        const reserved = await propsRef.current.reserve(cur.version);
        if (!mountedRef.current || token !== opRef.current || !propsRef.current.current()) return;
        const live = dataRef.current;
        if (!live || live !== cur || live.sent || confirmedRef.current) return;
        if (reserved === null) { setNotice('No se pudo reservar el folio.'); return; }
        commit({ ...live, folio: reserved });
      } catch { if (mountedRef.current && token === opRef.current && propsRef.current.current()) setNotice('No se pudo reservar el folio.'); }
      finally { end(token); }
    })();
  };
  const retry = () => { if (!mountedRef.current || !propsRef.current.current() || busyRef.current || writeRef.current) return; if (dataRef.current) prepare(dataRef.current); else load(); };
  const confirm = () => {
    const cur = dataRef.current, p = proofRef.current;
    if (!editable() || !cur || !p || proofForRef.current !== cur) return;
    const now = propsRef.current.port.deps.now();
    const minExpiry = validUntilFor(new Date(now), 1), maxExpiry = validUntilFor(new Date(now), 60);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cur.expiry) || cur.expiry < minExpiry || cur.expiry > maxExpiry) { setNotice('La confirmación ha expirado.'); return; }
    const op = beginWrite(); if (op === null) return; setNotice(''); const token = op;
    void (async () => {
      try {
        const saved = await propsRef.current.write(propsRef.current.base, { kind: 'confirm', choice: p.choice, sentAt: now, validUntil: cur.expiry }, p.staged);
        if (!mountedRef.current || token !== opRef.current || !propsRef.current.current()) return;
        if (!saved) { setNotice('No se pudo confirmar la revisión.'); return; }
        if (dataRef.current !== cur || confirmedRef.current) return;
        freshBaseRef.current = saved; confirmedRef.current = true; setConfirmed(true); setNotice('');
      } catch { if (mountedRef.current && token === opRef.current && propsRef.current.current()) setNotice('No se pudo confirmar la revisión.'); }
      finally { endWrite(token); }
    })();
  };
  const undo = () => {
    if (!mountedRef.current || !propsRef.current.current() || busyRef.current || writeRef.current) return;
    const cur = dataRef.current, wasConfirmed = confirmedRef.current, sent = cur?.sent === true;
    if ((!wasConfirmed && !sent) || !cur) { closeNow(); return; }
    const base = wasConfirmed ? freshBaseRef.current ?? propsRef.current.base : propsRef.current.base;
    const op = beginWrite(); if (op === null) return; setNotice(''); const token = op;
    void (async () => {
      try {
        const saved = await propsRef.current.write(base, { kind: 'undo' });
        if (!mountedRef.current || token !== opRef.current || !propsRef.current.current()) return;
        if (saved) { confirmedRef.current = false; setConfirmed(false); freshBaseRef.current = null; closeWith('undo'); }
        else setNotice('No se pudo deshacer. Vuelve a intentarlo.');
      } catch { if (mountedRef.current && token === opRef.current && propsRef.current.current()) setNotice('No se pudo deshacer. Vuelve a intentarlo.'); }
      finally { endWrite(token); }
    })();
  };
  const close = () => { if (mountedRef.current && propsRef.current.current() && !writeRef.current) closeNow(); };
  const visibleProof = proof !== null && proofForRef.current === data ? proof : null;
  return { data, proof: visibleProof, notice, preparing, busy, confirmed, failed, change, pick, toggleFolio, retry, confirm, undo, close };
}
