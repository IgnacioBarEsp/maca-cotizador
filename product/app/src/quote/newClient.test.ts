import { describe, expect, it } from 'vitest';
import { clientToAdd, ownerWithoutPlus, phoneOwner, phoneProblem, sameNameClients, searchedPhone, startNewClient } from './newClient';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { searchClients, type ClientRecord } from './repository';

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

  it('un número al que le faltan o le sobran dígitos no se ofrece, no identifica y no se guarda', () => {
    for (const phone of ['5000 0142', '55 0000 014', '55 0000 01421', '+52 55 0000 014', '+52 1 55 0000 014', '52 55 0000 014', '15 0000 0142']) {
      expect(searchedPhone(phone), phone).toBeNull();
      expect(clientToAdd(clients, phone), phone).toBeNull();
      expect(phoneOwner(clients, phone), phone).toBeNull();
      expect(phoneProblem(phone), phone).toBe('Revisa el número o deja el campo vacío.');
    }
    for (const phone of ['52 55 0000 0142', '521 55 0000 0142', '+52 55 0000 0142', '+521 55 0000 0142']) {
      expect(phoneOwner(clients, phone)?.id, phone).toBe('rosa');
      expect(phoneProblem(phone), phone).toBeNull();
    }
    // Other countries keep the rule of the stored data, and need their «+».
    expect(phoneProblem('+1 415 555 0000')).toBeNull();
    expect(phoneProblem('+47 22 00 00 00')).toBeNull();
    expect(phoneProblem('1 415 555 0000')).not.toBeNull();
  });

  it('un número pegado con marcas invisibles es un teléfono, no un nombre', () => {
    const pasted = '\u202A+52 55 0000 0142\u202C';
    expect(searchClients(clients, pasted).map(({ id }) => id)).toEqual(['rosa']);
    expect(clientToAdd(clients, pasted)).toBeNull();
    expect(startNewClient('\u202A+52 55 0000 0199\u202C', null)).toEqual({ from: '+52 55 0000 0199', name: '', phone: '+52 55 0000 0199' });
  });

  it('un «+» de más ofrece a quien ya tiene ese teléfono, sin confundir un número de otro país', () => {
    for (const phone of ['+55 0000 0142', '+5500000142', '(+55) 0000-0142']) {
      expect(phoneOwner(clients, phone), phone).toBeNull();
      expect(ownerWithoutPlus(clients, phone)?.id, phone).toBe('rosa');
      expect(searchClients(clients, '+55 0000 0142').map(({ id }) => id)).toEqual(['rosa']);
      // It can still be a real number of another country: it warns and lets her save.
      expect(phoneProblem(phone), phone).toBeNull();
    }
    for (const phone of ['+55 0000 0199', '+47 22 00 00 00', '+1 415 555 0000', '+55 11 0000 0142', '55 0000 0142', '+52 55 0000 0142', '+55 0000 014', '']) {
      expect(ownerWithoutPlus(clients, phone), phone).toBeNull();
    }
  });

  it('reconoce un número pegado con guiones largos o con la lada del país entre paréntesis', () => {
    for (const phone of ['55 0000–0142', '55 0000‑0142', '55—0000—0142', '(+52) 55 0000 0142', '(+521) 55 0000 0142']) {
      expect(phoneOwner(clients, phone)?.id, phone).toBe('rosa');
      expect(clientToAdd(clients, phone), phone).toBeNull();
    }
    expect(searchClients(clients, '55 0000–0142').map(({ id }) => id)).toEqual(['rosa']);
    expect(phoneProblem('(+1) 415 555 0000')).toBeNull();
    expect(searchedPhone('(+47) 22 00 00 00')).toBe('+47  22 00 00 00');
  });

  it('una búsqueda larguísima llega al nombre ya recortada', () => {
    expect(startNewClient('a'.repeat(200), null).name).toHaveLength(SHORT_TEXT_MAX);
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
