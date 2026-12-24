import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Page, useExtras, box, card, field } from '@/components/extras-shared';
import { addRow, changeRow } from '@/lib/extras.functions';

export const Route = createFileRoute('/okuma')({ component: Reading });

function Reading() {
  const x = useExtras();
  const [start, setStart] = useState(0);
  const [now, setNow] = useState(0);
  const [book, setBook] = useState('');
  const [pages, setPages] = useState('');
  const [score, setScore] = useState(4);
  useEffect(() => {
    setStart(Number(localStorage.getItem('readStart')) || 0);
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const timer = (v: number) => { setStart(v); setNow(Date.now()); localStorage.setItem('readStart', String(v)); };
  const minutes = start ? Math.max(1, (now - start) / 60000) : 0;
  const rows = x.data?.reading ?? [];
  const speed = (r: { pages: number; minutes: number }) => Math.round((r.pages / r.minutes) * 60);
  const top = Math.max(1, ...rows.map(speed));
  const save = async () => {
    const ok = await x.run(() => addRow({ data: { pin: x.pin, table: 'reading_logs', row: { book: book || rows[0]?.book || 'Kitap', pages: Number(pages), minutes: Math.min(1440, minutes), score } } }));
    if (ok) { timer(0); setPages(''); }
  };
  return <Page title="Okuma hızım" x={x}>
    <div style={card}>
      {!start ? <button className={box} onClick={() => timer(Date.now())}>Okumaya başla</button> : <>
        <p>{Math.floor((now - start) / 60000)} dakikadır okuyorsun.</p>
        <input style={field} placeholder={rows[0]?.book ?? 'Kitap adı'} value={book} onChange={(e) => setBook(e.target.value)} />
        <input style={field} type="number" min={1} placeholder="Kaç sayfa okudun?" value={pages} onChange={(e) => setPages(e.target.value)} />
        <label>Ne kadar anladın?<select style={field} value={score} onChange={(e) => setScore(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>
        <p><button className={box} disabled={x.busy || !pages} onClick={save}>Bitir ve kaydet</button> <button onClick={() => timer(0)}>İptal</button></p>
      </>}
    </div>
    {rows.length > 1 && <div style={{ ...card, display: 'flex', alignItems: 'flex-end', gap: 4, height: 130 }} aria-label="Saatte sayfa grafiği">
      {rows.slice(0, 20).reverse().map((r) => <div key={r.id} title={`${speed(r)} sayfa/saat`} style={{ flex: 1, height: `${(speed(r) / top) * 100}%`, background: 'var(--primary)' }} />)}
    </div>}
    {rows.map((r) => <div key={r.id} style={card}><strong>{r.book}</strong>
      <p>{r.pages} sayfa, {Math.round(r.minutes)} dk, saatte {speed(r)} sayfa, anlama {r.score}/5</p>
      <button disabled={x.busy} onClick={() => confirm('Silinsin mi?') && x.run(() => changeRow({ data: { pin: x.pin, table: 'reading_logs', id: r.id } }))}>Sil</button></div>)}
  </Page>;
}
