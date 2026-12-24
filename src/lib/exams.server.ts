import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { examSchema, type Exam } from './exams';

export async function readExams(type: 'TYT' | 'AYT', page: number) {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const client = createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
  const summaryResult = await client.rpc('exam_summary', { p_type: type });
  if (summaryResult.error) throw new Error('Denemeler yüklenemedi. Lütfen yeniden dene.');
  const summary = summaryResult.data as { count: number; average: number; best: number };
  const safePage = Math.min(page, Math.max(1, Math.ceil(summary.count / 8)));
  const load = async (start: number, count: number) => {
    const results: Exam[] = [];
    while (results.length < count) {
      const { data, error } = await client.from('exams').select('id,exam_type,exam_date,publisher,scores,total_net').eq('exam_type', type).order('exam_date', { ascending: false }).order('id', { ascending: false }).range(start + results.length, start + count - 1);
      if (error) throw new Error('Denemeler yüklenemedi. Lütfen yeniden dene.');
      if (!data.length) break;
      for (const row of data) results.push({ ...examSchema.parse({ exam_type: row.exam_type, exam_date: row.exam_date, publisher: row.publisher, scores: row.scores }), id: row.id, total_net: row.total_net });
    }
    return results;
  };
  const [history, graph] = await Promise.all([load((safePage - 1) * 8, 8), load(0, 40)]);
  return { history, graph: graph.reverse(), summary, page: safePage };
}

// Fail closed until the owner approves a durable wrong-attempt protection policy.
export async function verifyWritePin(_pin: string): Promise<{ ok: boolean; error: string }> {
  if (!process.env['NET_DEFTERI_PIN']) return { ok: false, error: 'PIN henüz ayarlanmadı. Kayıt işlemleri kapalı.' };
  return { ok: false, error: 'PIN deneme koruması için onay bekleniyor. Kayıt işlemleri güvenlik için kapalı.' };
}
