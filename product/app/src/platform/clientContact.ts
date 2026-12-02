import { Linking } from 'react-native';

export function openClientContact(action: 'write' | 'call', phone: string | null): Promise<unknown> {
  if (!phone || !/^\+[1-9]\d{7,14}$/.test(phone)) return Promise.resolve();
  return Linking.openURL(action === 'write' ? `https://wa.me/${phone.slice(1)}` : `tel:${phone}`);
}
