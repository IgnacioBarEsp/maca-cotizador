import { Linking } from 'react-native';
import { completePhone } from '../quote/phone';

export function openClientContact(action: 'write' | 'call', phone: string | null): Promise<unknown> {
  if (!phone || completePhone(phone) !== phone) return Promise.resolve();
  return Linking.openURL(action === 'write' ? `https://wa.me/${phone.slice(1)}` : `tel:${phone}`);
}
