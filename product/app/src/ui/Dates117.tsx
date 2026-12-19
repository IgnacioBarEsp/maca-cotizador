import type { DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import type { Calendar547 } from '../order/dateStore117';

export type DatesProps547 = {
  today: string;
  canEdit: boolean;
  load: () => Promise<Calendar547>;
  save: (base: Calendar547, next: Calendar547) => Promise<Calendar547>;
  back: () => void;
  newId: () => string;
  alertsOnly: boolean;
  openDates: () => void;
  questions?: DeliveryQuestion[];
  answer?: (id: number, answer: 'theirs' | 'mine') => Promise<void>;
};

export function Dates117(_props: DatesProps547): null {
  return null;
}
