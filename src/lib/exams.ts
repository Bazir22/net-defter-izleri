import { z } from 'zod';

export const SUBJECTS = {
  TYT: [{ name: 'Türkçe', max: 40 }, { name: 'Sosyal', max: 20 }, { name: 'Matematik', max: 40 }, { name: 'Fen', max: 20 }],
  AYT: [{ name: 'Matematik', max: 40 }, { name: 'Fizik', max: 14 }, { name: 'Kimya', max: 13 }, { name: 'Biyoloji', max: 13 }],
} as const;
export type ExamType = keyof typeof SUBJECTS;
export type Score = { correct: number; wrong: number };
export type Scores = Record<string, Score>;
export const net = (score: Score) => score.correct - score.wrong / 4;
export const totalNet = (scores: Scores) => Object.values(scores).reduce((sum, score) => sum + net(score), 0);
const scoreSchema = z.object({ correct: z.number().int().min(0).max(40), wrong: z.number().int().min(0).max(40) }).strict();
export const examSchema = z.object({
  exam_type: z.enum(['TYT', 'AYT']),
  exam_date: z.iso.date(),
  publisher: z.string().trim().min(1, 'Yayın adını gir.').max(100),
  scores: z.record(z.string(), scoreSchema),
}).strict().superRefine((value, ctx) => {
  const subjects = SUBJECTS[value.exam_type];
  if (Object.keys(value.scores).length !== subjects.length) ctx.addIssue({ code: 'custom', message: 'Tüm dersleri doldur.' });
  for (const subject of subjects) {
    const score = value.scores[subject.name];
    if (!score || score.correct + score.wrong > subject.max) ctx.addIssue({ code: 'custom', message: `${subject.name}: doğru ve yanlış toplamı ${subject.max} soruyu aşamaz.` });
  }
});
export const pinSchema = z.string().min(1).max(128);
export const writeSchema = z.object({ pin: pinSchema, exam: examSchema }).strict();
export const deleteSchema = z.object({ pin: pinSchema, id: z.uuid() }).strict();
export const readSchema = z.object({ type: z.enum(['TYT', 'AYT']), page: z.number().int().min(1).max(100000) });
export type Exam = z.infer<typeof examSchema> & { id: string; total_net: number };
export const formatNet = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
export const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
