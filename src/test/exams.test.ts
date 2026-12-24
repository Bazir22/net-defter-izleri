import { describe, expect, it } from 'vitest';
import { SUBJECTS, examSchema, net, totalNet } from '../lib/exams';

describe('Deneme kuralları', () => {
  it('Net = D - Y/4', () => { expect(net({ correct: 30, wrong: 8 })).toBe(28); expect(net({ correct: 0, wrong: 4 })).toBe(-1); });
  it('Ders netlerini toplar', () => expect(totalNet({ Türkçe: { correct: 30, wrong: 4 }, Fen: { correct: 10, wrong: 8 } })).toBe(37));
  it.each(['TYT', 'AYT'] as const)('%s ders soru limitlerini uygular', (type) => {
    const limits = type === 'TYT' ? [40, 20, 40, 20] : [40, 14, 13, 13];
    expect(SUBJECTS[type].map((s) => s.max)).toEqual(limits);
    const scores = Object.fromEntries(SUBJECTS[type].map((s) => [s.name, { correct: s.max, wrong: 0 }]));
    const exam = { exam_type: type, exam_date: '2026-12-24', publisher: 'Test', scores };
    expect(examSchema.safeParse(exam).success).toBe(true);
    for (const subject of SUBJECTS[type]) expect(examSchema.safeParse({ ...exam, scores: { ...scores, [subject.name]: { correct: subject.max, wrong: 1 } } }).success).toBe(false);
  });
  it('Eksik, fazladan ders ve negatif/kesirli sonuç kabul etmez', () => {
    const exam = { exam_type: 'TYT', exam_date: '2026-12-24', publisher: 'Test', scores: Object.fromEntries(SUBJECTS.TYT.map((s) => [s.name, { correct: 0, wrong: 0 }])) };
    expect(examSchema.safeParse({ ...exam, scores: {} }).success).toBe(false);
    expect(examSchema.safeParse({ ...exam, scores: { ...exam.scores, Fizik: { correct: 0, wrong: 0 } } }).success).toBe(false);
    for (const correct of [-1, 0.5]) expect(examSchema.safeParse({ ...exam, scores: { ...exam.scores, Türkçe: { correct, wrong: 0 } } }).success).toBe(false);
  });
});
