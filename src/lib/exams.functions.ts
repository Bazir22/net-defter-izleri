import { createServerFn } from '@tanstack/react-start';
import { readSchema, writeSchema, deleteSchema, totalNet } from './exams';

export const getExams = createServerFn({ method: 'GET' }).inputValidator((data) => readSchema.parse(data)).handler(async ({ data }) => {
  const { readExams } = await import('./exams.server');
  return readExams(data.type, data.page);
});
export const addExam = createServerFn({ method: 'POST' }).inputValidator((data) => writeSchema.parse(data)).handler(async ({ data }) => {
  const { verifyWritePin } = await import('./exams.server');
  const verification = await verifyWritePin(data.pin);
  if (!verification.ok) return { ok: false, error: verification.error };
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { error } = await supabaseAdmin.from('exams').insert({ ...data.exam, total_net: totalNet(data.exam.scores) });
  return error ? { ok: false, error: 'Deneme kaydedilemedi. Yeniden dene.' } : { ok: true, error: '' };
});
export const removeExam = createServerFn({ method: 'POST' }).inputValidator((data) => deleteSchema.parse(data)).handler(async ({ data }) => {
  const { verifyWritePin } = await import('./exams.server');
  const verification = await verifyWritePin(data.pin);
  if (!verification.ok) return { ok: false, error: verification.error };
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: deleted, error } = await supabaseAdmin.from('exams').delete().eq('id', data.id).select('id');
  return error || !deleted?.length ? { ok: false, error: 'Deneme silinemedi. Yeniden dene.' } : { ok: true, error: '' };
});
