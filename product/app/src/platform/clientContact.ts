import { Linking } from 'react-native';
import { completePhone } from '../quote/phone';
import { isCanonicalInstagram117 } from '../quote/clientTypes117';

/** `write` abre WhatsApp; `sms`, un mensaje de texto; `instagram`, un perfil confirmado. Quien llama decide el destino. */
export function openClientContact(action: 'write' | 'sms' | 'call' | 'instagram', value: string | null): Promise<unknown> {
  if (action === 'instagram') {
    if (!isCanonicalInstagram117(value)) return Promise.resolve();
    return Linking.openURL(`https://www.instagram.com/${value}/`);
  }
  const phone = value;
  if (!phone || completePhone(phone) !== phone) return Promise.resolve();
  return Linking.openURL(action === 'write' ? `https://wa.me/${phone.slice(1)}` : `${action === 'sms' ? 'sms' : 'tel'}:${phone}`);
}
