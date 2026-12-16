import { Linking } from 'react-native';
import { completePhone } from '../quote/phone';

/** `write` abre WhatsApp; `sms`, un mensaje de texto. Quien llama decide cuál: un teléfono no dice que haya WhatsApp. */
export function openClientContact(action: 'write' | 'sms' | 'call', phone: string | null): Promise<unknown> {
  if (!phone || completePhone(phone) !== phone) return Promise.resolve();
  return Linking.openURL(action === 'write' ? `https://wa.me/${phone.slice(1)}` : `${action === 'sms' ? 'sms' : 'tel'}:${phone}`);
}
