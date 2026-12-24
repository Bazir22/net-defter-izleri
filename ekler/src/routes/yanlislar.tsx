import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { Page, useExtras, box, card, field } from '@/components/extras-shared';
import { addRow, changeRow, uploadTicket } from '@/lib/extras.functions';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/yanlislar')({ component: Mistakes });

const SUBJECTS = ['Türkçe', 'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'Felsefe', 'Din', 'Edebiyat'];
const REASONS = ['Bilmiyordum', 'Dikkatsizlik', 'Süre yetmedi', 'İşlem hatası'];
const empty = { subject: 'Matematik', topic: '', exam: '', reason: 'Bilmiyordum', note: '' };

async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Fotoğraf okunamadı.'))), 'image/jpeg', 0.82));
}

function Mistakes() {
  const x = useExtras();
  const [form, setForm] = useState(empty);
  const [file, setFile] = useState<File | null>(null);
  const [filter, setFilter] = useState('Hepsi');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [round, setRound] = useState(0);
  const set = (k: keyof typeof empty, v: string) => setForm({ ...form, [k]: v });
  const list = (x.data?.mistakes ?? []).filter((m) => (filter === 'Hepsi' || m.subject === filter) && (!onlyOpen || !m.solved));
  const save = async () => {
    const ok = await x.run(async () => {
      if (!file) throw new Error('Fotoğraf ya da video seç.');
      const video = file.type.startsWith('video/');
      if (video && file.size > 30 * 1024 * 1024) throw new Error('Video 30 MB altında olmalı.');
      const body = video ? file : await shrink(file);
      const ext = video ? (file.name.split('.').pop() ?? 'mp4').toLowerCase() : 'jpg';
      const t = await uploadTicket({ data: { pin: x.pin, ext } });
      const { error } = await supabase.storage.from('yanlislar').uploadToSignedUrl(t.path, t.token, body, { contentType: video ? file.type : 'image/jpeg' });
      if (error) throw new Error('Dosya yüklenemedi.');
      await addRow({ data: { pin: x.pin, table: 'mistakes', row: { ...form, path: t.path, is_video: video } } });
    });
    if (ok) { setFile(null); setForm(empty); setRound(round + 1); }
  };
  return <Page title="Yanlış defterim" x={x}>
    <div style={card}>
      <input key={round} style={field} type="file" accept="image/*,video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <select style={field} value={form.subject} onChange={(e) => set('subject', e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
      <input style={field} placeholder="Konu" value={form.topic} onChange={(e) => set('topic', e.target.value)} />
      <input style={field} list="exams" placeholder="Hangi deneme? (seç ya da yaz)" value={form.exam} onChange={(e) => set('exam', e.target.value)} />
      <datalist id="exams">{x.data?.exams.map((e, i) => <option key={i} value={e} />)}</datalist>
      <select style={field} value={form.reason} onChange={(e) => set('reason', e.target.value)}>{REASONS.map((s) => <option key={s}>{s}</option>)}</select>
      <textarea style={field} placeholder="Kısa not" value={form.note} onChange={(e) => set('note', e.target.value)} />
      <p><button className={box} disabled={x.busy} onClick={save}>{x.busy ? 'Bekle…' : 'Deftere ekle'}</button></p>
    </div>
    <select style={field} value={filter} onChange={(e) => setFilter(e.target.value)}>{['Hepsi', ...SUBJECTS].map((s) => <option key={s}>{s}</option>)}</select>
    <label><input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} /> Sadece çözemediklerim</label>
    {list.map((m) => <div key={m.id} style={card}>
      <strong>{m.subject} {m.topic}</strong><p>{m.exam} {m.reason}</p>
      {m.is_video ? <video src={m.url} controls preload="metadata" style={{ width: '100%' }} /> : <a href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt={`${m.subject} yanlışı`} loading="lazy" style={{ width: '100%' }} /></a>}
      {m.note && <details><summary>Notumu göster</summary><p>{m.note}</p></details>}
      <p><button disabled={x.busy} onClick={() => x.run(() => changeRow({ data: { pin: x.pin, table: 'mistakes', id: m.id, solved: !m.solved } }))}>{m.solved ? '✓ Artık çözüyorum' : 'Henüz çözemedim'}</button>{' '}
      <button disabled={x.busy} onClick={() => confirm('Silinsin mi?') && x.run(() => changeRow({ data: { pin: x.pin, table: 'mistakes', id: m.id } }))}>Sil</button></p>
    </div>)}
  </Page>;
}
