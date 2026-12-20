import { expect, it, vi } from 'vitest';
import { openClientContact } from './clientContact';

const { openURL } = vi.hoisted(() => ({ openURL: vi.fn().mockResolvedValue(undefined) }));
vi.mock('react-native', () => ({ Linking: { openURL } }));

it('entrega el control a WhatsApp, a los mensajes o al marcador, solo con el teléfono E.164', async () => {
  await openClientContact('write', '+525550000001');
  await openClientContact('sms', '+525550000001');
  await openClientContact('call', '+525550000001');
  expect(openURL.mock.calls).toEqual([['https://wa.me/525550000001'], ['sms:+525550000001'], ['tel:+525550000001']]);
});

it('no intenta contactar cuando falta un E.164', async () => {
  openURL.mockClear();
  await openClientContact('write', null);
  await openClientContact('call', '555 000 0001');
  // Files saved before #250 can keep half a Mexican number.
  await openClientContact('write', '+5255000001');
  expect(openURL).not.toHaveBeenCalled();
});

it('abre Instagram solo con un usuario canónico confirmado, sin enlaces inventados', async () => {
  openURL.mockClear();
  await openClientContact('instagram', 'maca_flor');
  await openClientContact('instagram', 'maca.flor');
  await openClientContact('instagram', '@Maca_Flor');
  await openClientContact('instagram', 'https://www.instagram.com/maca.flor/');
  await openClientContact('instagram', 'no vale!!');
  await openClientContact('instagram', 'https://example.test/maca_flor');
  await openClientContact('instagram', null);
  expect(openURL.mock.calls).toEqual([
    ['https://www.instagram.com/maca_flor/'],
    ['https://www.instagram.com/maca.flor/'],
  ]);
});
