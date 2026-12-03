import { createSpecialDatesStore } from '../specialDates/dates';

export const phoneSpecialDates = createSpecialDatesStore({
  async read(key) {
    return localStorage.getItem(key);
  },
  async write(key, json) {
    localStorage.setItem(key, json);
  },
});
