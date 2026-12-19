// «Arreglo sorpresa» web v1.17 (#566): the full garden of 8 stamps, «Elige la entrega» with the first day the client
// can pick up her gift (rule 5 of connect-workshop-club-web-v117) and «Confirmar canje». Without a full garden it
// shows the v1.17 empty state with «Abrir la ficha».
import { useState } from 'react';
import { addDays } from '../../../shared/src/domain/club-gift-day117';
import { giftDayNote117, GIFT_CARD_MAX, GIFT_TIME_NOTE117, type Club117, type GiftPickup117 } from '../club/club117';
import { GIFT_PICKUP_TIME } from '../club/clubFlorece';
import { Blooms117, Lotus117 } from './ClubPanel117.web';
import { clubDay117 } from './clubDay117';

export type RewardProps117 = {
  name: string;
  club: Club117 | null;
  back: () => void;
  confirm: (pickup: GiftPickup117) => Promise<void>;
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export function Reward117({ name, club, back, confirm }: RewardProps117) {
  const [day, setDay] = useState(club?.firstDay ?? '');
  const [time, setTime] = useState(GIFT_PICKUP_TIME);
  const [card, setCard] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (club === null || !club.canRedeem) {
    return (
      <div className="stack" data-workshop-screen="Reward117" data-testid="club-reward-screen">
        <div className="empty">
          <Lotus117 />
          Ya no hay un jardín completo disponible.
          <div><button type="button" className="link" data-testid="club-reward-back" onClick={back}>Abrir la ficha</button></div>
        </div>
      </div>
    );
  }

  const note = day ? giftDayNote117(day, club.today, club.calendar) : 'Elige un día hábil con dos días de anticipación.';
  const submit = async (): Promise<void> => {
    if (busy) return;
    if (!day || giftDayNote117(day, club.today, club.calendar) !== null) {
      setErr('Elige un día disponible con dos días de anticipación.');
      return;
    }
    if (!TIME.test(time)) {
      setErr(GIFT_TIME_NOTE117);
      return;
    }
    setErr('');
    setBusy(true);
    try {
      await confirm({ date: day, time, card });
    } catch (error) {
      setErr(error instanceof Error && error.message ? error.message : 'No se guardó el canje. Vuelve a intentar.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack" data-workshop-screen="Reward117" data-testid="club-reward-screen" aria-busy={busy}>
      <div className="spread wrap title">
        <div><h1>Arreglo sorpresa</h1></div>
        <span className="tag gold">Canje · 8 sellos</span>
      </div>
      <div className="stack">
        <div className="panel stack garden">
          <h2>{name}</h2>
          <Blooms117 count={8} />
          <p>Al confirmar, inicia un jardín nuevo. El regalo queda guardado en el taller y puedes deshacer el canje antes de entregarlo.</p>
        </div>
        <div className="panel stack giftForm">
          <h2>Elige la entrega</h2>
          <p>{`De lunes a sábado, con dos días de anticipación. Primer día disponible para recoger, ${club.firstDay ? clubDay117(club.firstDay) : 'sin fecha disponible'}.`}</p>
          {club.notices.map((notice) => (
            <div className="notice warn" key={`${notice.name}-${notice.from}`}>{`Alta demanda · ${notice.name} · ${clubDay117(notice.from)} – ${clubDay117(notice.to)}`}</div>
          ))}
          <label>
            Día del regalo
            <input type="date" data-testid="club-gift-day" min={addDays(club.today, 2)} value={day} onChange={(event) => setDay(event.target.value)} />
          </label>
          <div data-testid="club-gift-note">
            {note === null ? <span className="tag green">Día disponible</span> : <div className="notice warn">{note}</div>}
          </div>
          <label>
            Hora de recolección
            <input type="time" data-testid="club-gift-time" value={time} onChange={(event) => setTime(event.target.value)} />
          </label>
          <label>
            Texto de la tarjeta
            <textarea data-testid="club-gift-card" maxLength={GIFT_CARD_MAX} value={card} onChange={(event) => setCard(event.target.value)} />
          </label>
          <div className="spread wrap"><span className="dim">Arreglo sorpresa</span><b>Sin costo</b></div>
          <div className="spread wrap"><span className="dim">Por cobrar</span><b>$0</b></div>
          <div role="alert" data-testid="club-gift-error">{err}</div>
        </div>
      </div>
      <div className="actions sticky">
        <button type="button" className="btn light" data-testid="club-reward-cancel" onClick={back}>Volver</button>
        <button type="button" className="btn" data-testid="club-reward-confirm" disabled={busy} onClick={() => { void submit(); }}>Confirmar canje</button>
      </div>
    </div>
  );
}
