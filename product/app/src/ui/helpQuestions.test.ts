import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HELP_QUESTIONS } from './helpQuestions';

const SRC = join(__dirname, '..');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !name.includes('.test.') && name !== 'helpQuestions.ts' ? [path] : [];
  });
}

const APP_TEXT = sources(SRC).map((path) => readFileSync(path, 'utf8')).join('\n');
const quoted = (text: string) => [...text.matchAll(/«([^«»]+)»/g)].map((match) => match[1]);

describe('preguntas de Ayuda (#175)', () => {
  it('tiene once preguntas con identificador único y las cuatro aprobadas primero', () => {
    expect(HELP_QUESTIONS).toHaveLength(11);
    expect(new Set(HELP_QUESTIONS.map((item) => item.id)).size).toBe(HELP_QUESTIONS.length);
    expect(HELP_QUESTIONS.slice(0, 4).map((item) => item.id)).toEqual(['pendientes', 'compartir', 'sin-internet', 'vigencia-anticipo']);
  });

  it('cada pregunta es una pregunta completa y cada respuesta termina en punto', () => {
    for (const { question, answer } of HELP_QUESTIONS) {
      expect(question).toMatch(/¿[^?]+\?$/);
      expect(answer.trim()).toMatch(/\.$/);
      expect(answer.length).toBeLessThanOrEqual(220);
    }
  });

  it('cada nombre entre «» existe en la app de esta versión', () => {
    for (const { question, answer } of HELP_QUESTIONS) {
      for (const label of quoted(question + ' ' + answer)) expect(APP_TEXT, label).toContain(label);
    }
  });

  it('no trae datos de contacto ni enlaces', () => {
    for (const { answer } of HELP_QUESTIONS) {
      expect(answer).not.toMatch(/\d{7,}|https?:|wa\.me|@|\+\d/);
    }
  });
});
