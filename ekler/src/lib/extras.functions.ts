import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

/* eslint-disable @typescript-eslint/no-explicit-any */
const db = async () => (await import('@/integrations/supabase/client.server')).supabaseAdmin as any;
const check = async (pin: string) => {
  const r = await (await import('./exams.server')).verifyWritePin(pin);
  if (!r.ok) throw new Error(r.error);
};
const pin = z.string().min(1).max(128);
const text = z.string().trim().max(200);
const table = z.enum(['reading_logs', 'mistakes']);
const row = z.union([
  z.object({ book: text.min(1), pages: z.number().int().min(1).max(5000), minutes: z.number().min(1).max(1440), score: z.number().int().min(1).max(5) }).strict(),
  z.object({ subject: text.min(1), topic: text, exam: text, reason: text, note: z.string().max(1000), path: z.string().regex(/^[\w-]+\.\w+$/), is_video: z.boolean() }).strict(),
]);

export const listExtras = createServerFn({ method: 'GET' }).handler(async () => {
  const c = await db();
  const [r, m, e] = await Promise.all([
    c.from('reading_logs').select('*').order('created_at', { ascending: false }),
    c.from('mistakes').select('*').order('created_at', { ascending: false }),
    c.from('exams').select('exam_type,publisher,exam_date').order('exam_date', { ascending: false }),
  ]);
  if (r.error || m.error || e.error) throw new Error('Yüklenemedi. Veritabanı kurulumunu kontrol et.');
  const url = (path: string): string => c.storage.from('yanlislar').getPublicUrl(path).data.publicUrl;
  return {
    reading: r.data as any[],
    mistakes: (m.data as any[]).map((x) => ({ ...x, url: url(x.path) })),
    exams: (e.data as any[]).map((x) => `${x.exam_type} ${x.publisher} (${x.exam_date})`),
  };
});
export const addRow = createServerFn({ method: 'POST' }).inputValidator((d) => z.object({ pin, table, row }).parse(d)).handler(async ({ data }) => {
  await check(data.pin);
  const { error } = await (await db()).from(data.table).insert(data.row);
  if (error) throw new Error('Kaydedilemedi.');
});
export const changeRow = createServerFn({ method: 'POST' }).inputValidator((d) => z.object({ pin, table, id: z.uuid(), solved: z.boolean().optional() }).parse(d)).handler(async ({ data }) => {
  await check(data.pin);
  const c = await db();
  if (data.solved !== undefined) {
    const { error } = await c.from('mistakes').update({ solved: data.solved }).eq('id', data.id);
    if (error) throw new Error('Güncellenemedi.');
    return;
  }
  const { data: old, error } = await c.from(data.table).delete().eq('id', data.id).select('*');
  if (error) throw new Error('Silinemedi.');
  if (old?.[0]?.path) await c.storage.from('yanlislar').remove([old[0].path]);
});
export const uploadTicket = createServerFn({ method: 'POST' }).inputValidator((d) => z.object({ pin, ext: z.string().regex(/^[a-z0-9]{2,5}$/) }).parse(d)).handler(async ({ data }) => {
  await check(data.pin);
  const path = `${crypto.randomUUID()}.${data.ext}`;
  const { data: t, error } = await (await db()).storage.from('yanlislar').createSignedUploadUrl(path);
  if (error) throw new Error('Yükleme açılamadı. "yanlislar" deposunu kontrol et.');
  return { path, token: t.token as string };
});
