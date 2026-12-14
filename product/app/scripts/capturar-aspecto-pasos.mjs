// Ayudas compartidas por las partes flujos, borrar y ajustes de capturar-aspecto.mjs.
// `cap` toma una captura nombrada y, si un paso falla, anota qué botones había a la vista para corregir el nombre.
export function pasos(env, group, start) {
  const { shot, failures, current, open, phone, tab, settle } = env;
  let n = start;
  const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = (label) => (label instanceof RegExp ? label : new RegExp('^' + escape(label)));
  const target = (page, label) => {
    const re = pattern(label);
    return page.getByRole('button', { name: re }).filter({ visible: true })
      .or(page.getByRole('tab', { name: re }).filter({ visible: true }))
      .or(page.getByRole('switch', { name: re }).filter({ visible: true }))
      .or(page.getByRole('radio', { name: re }).filter({ visible: true }))
      .or(page.getByRole('link', { name: re }).filter({ visible: true }))
      .or(page.getByText(re).filter({ visible: true })).first();
  };
  const go = async (page, label, wait = 450) => { await target(page, label).click(); await page.waitForTimeout(wait); };
  const type = async (page, label, value) => { await page.getByRole('textbox', { name: pattern(label) }).filter({ visible: true }).first().fill(value); };
  const buttons = (page) => page.evaluate(() => [...document.querySelectorAll('[role=button],button,[role=tab],[role=switch]')]
    .filter((e) => e.getClientRects().length).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 38)).slice(0, 16).join(' | ')).catch(() => '');
  /** Corre `act` y toma la captura `label`; si falla, lo anota con los botones que había. */
  const cap = async (page, label, description, act) => {
    const name = `${n}-${group}-${label}`;
    n += 1;
    try {
      if (act) await act();
      await shot(page, name, description);
    } catch (error) {
      failures.push(`${current.part}/${name}: ${String(error.message).split('\n').find((line) => line.trim())?.slice(0, 110)} [${await buttons(page)}]`);
    }
  };
  const fresh = (query = '?presupuesto', extra = {}) => open(phone, false, { query, ...extra });
  const back = async (page) => { await page.evaluate(() => globalThis.backFixture()); await settle(page); };
  return { go, type, cap, fresh, back, target, pattern, tab };
}
