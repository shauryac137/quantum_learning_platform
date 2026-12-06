import { describe, expect, it } from 'vitest';
import { MESSAGES, type Language } from './i18n';

const LANGUAGES: Language[] = ['en', 'hi'];

describe('i18n dictionary', () => {
  it('has identical keys in English and Hindi', () => {
    const enKeys = new Set(Object.keys(MESSAGES.en));
    const hiKeys = new Set(Object.keys(MESSAGES.hi));
    expect([...hiKeys].filter((key) => !enKeys.has(key))).toEqual([]);
    expect([...enKeys].filter((key) => !hiKeys.has(key))).toEqual([]);
  });

  it('has no empty Hindi values', () => {
    for (const [key, value] of Object.entries(MESSAGES.hi)) {
      expect(value.trim().length, key).toBeGreaterThan(0);
    }
  });

  it('covers both languages', () => {
    for (const language of LANGUAGES) {
      expect(Object.keys(MESSAGES[language]).length).toBeGreaterThan(100);
    }
  });
});