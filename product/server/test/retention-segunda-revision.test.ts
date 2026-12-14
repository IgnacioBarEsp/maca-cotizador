// Segunda revisión adversarial de #222 (nube, 11 dic 2026). Datos ficticios. Las pruebas que fallan en c2d3b86 son
// hallazgos de informe-222-segunda-revision.md: describen lo que pide D-019 / la especificación, no lo que hace hoy.
import { env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import type { Fields } from '../../shared/src/protocol/types';
import { runRetention } from '../src/backup';
import { newClient, quoteFields, serverRecord } from './helpers';

const step = { do: async (_name: string, callback: () => Promise<unknown>) => callback() } as unknown as WorkflowStep;
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const imageKey = () => crypto.randomUUID().replaceAll('-', '');

async function fieldsOf(entity: string, id: string): Promise<Fields> {
  return JSON.parse((await serverRecord(entity, id))?.fields ?? '{}') as Fields;
}

describe('segunda revisión de #222', () => {
  it('H3: un teléfono con el reloj atrasado hace que la retención borre esta noche a una clienta registrada hoy', async () => {
    const device = await newClient();
    // La clienta se registra hoy, pero el reloj del teléfono marca hace 800 días (batería agotada, fecha manual).
    await device.engine.create('client', 'cl-reloj', {
      createdBy: device.link.uid, createdAt: ago(800), name: 'Clienta Ficticia Reloj', phone: '+523510000077', channel: 'whatsapp',
    });
    expect(await device.engine.sync()).toMatchObject({ state: 'synced', pushed: 1 });
    await runRetention(env, step);
    // La propia descripción del cambio dice que el plazo no depende del reloj del teléfono.
    expect(await fieldsOf('client', 'cl-reloj')).toMatchObject({ name: 'Clienta Ficticia Reloj', phone: '+523510000077' });
  });

  it('H4: un borrador que se está trabajando sin conexión pierde la foto nueva y el título cuando su retención corre', async () => {
    const device = await newClient();
    const old = imageKey();
    // Borrador creado hace 91 días y sincronizado; hoy la florista lo retoma sin conexión.
    await device.engine.create('quote', 'q-vivo', quoteFields(device, 1000, { createdAt: ago(91), imageKeys: JSON.stringify([old]) }));
    expect(await device.engine.sync()).toMatchObject({ state: 'synced', pushed: 1 });
    const fresh = imageKey();
    await device.engine.update('quote', 'q-vivo', { title: 'Ramo ficticio corregido' });
    await device.engine.update('quote', 'q-vivo', { imageKeys: JSON.stringify([old, fresh]) });

    await runRetention(env, step);
    const report = await device.engine.sync();

    // Lo que se reporta y lo que queda, para el informe.
    const server = await fieldsOf('quote', 'q-vivo');
    console.info('H4', JSON.stringify({ report, server, failed: await device.store.listFailed(), conflicts: await device.store.listConflicts() }));
    // Escenario de la especificación: «the server saves what it still accepts». El título no es un dato personal.
    expect(server.title).toBe('Ramo ficticio corregido');
  });
});
