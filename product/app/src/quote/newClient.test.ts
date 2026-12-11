import { describe, expect, it } from 'vitest';
import { clientToAdd, phoneOwner, phoneProblem, sameNameClients, searchedPhone, startNewClient } from './newClient';
import type { ClientRecord } from './repository';

const person = (id: string, name: string, phone: string | null = null): ClientRecord =>
  ({ id, name, phone, channel: 'whatsapp', notes: null, createdAt: '2026-03-03T18:00:00Z' }) as ClientRecord;
const clients = [person('rosa', 'Rosa Linda Peña', '+525500000142'), person('lia', 'Lía Ficticia')];

describe('P-05 · clienta nueva', () => {
  it('ofrece agregar un nombre que nadie tiene y un teléfono completo sin dueña', () => {
    expect(clientToAdd(clients, ' Rosa Linda ')).toBe('Rosa Linda');
    expect(clientToAdd(clients, 'rosa linda PENA')).toBeNull();
    expect(clientToAdd(clients, '55 0000 0199')).toBe('55 0000 0199');
    expect(clientToAdd(clients, '+52 1 55 0000 0142')).toBeNull();
    expect(clientToAdd(clients, '55 0000')).toBeNull();
    expect(clientToAdd(clients, '  ')).toBeNull();
  });

  it('lo buscado llega a su campo: el nombre al nombre y el teléfono al teléfono', () => {
    expect(startNewClient(' Rosa Linda ', null)).toEqual({ from: 'Rosa Linda', name: 'Rosa Linda', phone: '' });
    expect(startNewClient('55 0000 0199', null)).toEqual({ from: '55 0000 0199', name: '', phone: '55 0000 0199' });
    expect(startNewClient('55 00', null)).toEqual({ from: '55 00', name: '', phone: '' });
    expect(searchedPhone('Rosa 55 0000 0199')).toBeNull();
  });

  it('conserva lo escrito para la misma búsqueda y nunca pasa el teléfono de una persona a otra', () => {
    const kept = { from: 'Rosa Linda', name: 'Rosa Linda Mora', phone: '55 0000 01' };
    expect(startNewClient('Rosa Linda', kept)).toBe(kept);
    expect(startNewClient('Carmen', kept)).toEqual({ from: 'Carmen', name: 'Carmen', phone: '' });
    expect(startNewClient('', kept)).toEqual({ from: '', name: '', phone: '' });
  });

  it('reconoce a la dueña del teléfono en cualquier formato y solo con el número completo', () => {
    expect(phoneOwner(clients, '55 0000 0142')?.id).toBe('rosa');
    expect(phoneOwner(clients, '+52 1 (55) 0000-0142')?.id).toBe('rosa');
    expect(phoneOwner(clients, '55 0000 014')).toBeNull();
    expect(phoneOwner(clients, '')).toBeNull();
    expect(phoneOwner([person('vieja', 'Ficha antigua', '55 0000 0142')], '5500000142')?.id).toBe('vieja');
  });

  it('avisa de un nombre igual sin mayúsculas ni acentos, no de uno parecido', () => {
    expect(sameNameClients(clients, 'ROSA LINDA PENA').map(({ id }) => id)).toEqual(['rosa']);
    expect(sameNameClients(clients, 'Rosa Linda')).toEqual([]);
    expect(sameNameClients(clients, ' ')).toEqual([]);
  });

  it('el teléfono es opcional, pero no puede quedar a medias', () => {
    expect(phoneProblem('')).toBeNull();
    expect(phoneProblem('55 0000 0142')).toBeNull();
    expect(phoneProblem('55 00')).toBe('Revisa el número o deja el campo vacío.');
  });
});
