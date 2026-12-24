import { useCallback, useEffect, useState } from 'react';
import { listExtras } from '@/lib/extras.functions';

export type Data = Awaited<ReturnType<typeof listExtras>>;
export const box = 'ink-button';
export const card = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8, padding: 14, marginTop: 12 };
export const field = { display: 'block', width: '100%', padding: 9, border: '1px solid var(--border)', borderRadius: 6, background: 'var(--card)', marginTop: 8 };

export function useExtras() {
  const [data, setData] = useState<Data | null>(null);
  const [msg, setMsg] = useState('');
  const [pin, setPinState] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => setData(await listExtras()), []);
  useEffect(() => {
    setPinState(localStorage.getItem('netPin') ?? '');
    load().catch((e) => setMsg(e.message));
  }, [load]);
  const setPin = (v: string) => { setPinState(v); localStorage.setItem('netPin', v); };
  const run = async (job: () => Promise<unknown>) => {
    setBusy(true); setMsg('');
    try { await job(); await load(); return true; }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Olmadı.'); return false; }
    finally { setBusy(false); }
  };
  return { data, msg, setMsg, pin, setPin, busy, run };
}

export function Page({ title, x, children }: { title: string; x: ReturnType<typeof useExtras>; children: React.ReactNode }) {
  return <main style={{ maxWidth: 560, margin: 'auto', padding: 16 }}>
    <nav style={{ display: 'flex', gap: 14, fontWeight: 700 }}><a href="/">Netler</a><a href="/okuma">Okuma</a><a href="/yanlislar">Yanlış Defteri</a></nav>
    <h1 style={{ fontFamily: 'var(--font-hand)', fontSize: 44, margin: '12px 0' }}><span className="highlight">{title}</span></h1>
    <input style={field} type="password" placeholder="PIN (ekleme ve silme için)" value={x.pin} onChange={(e) => x.setPin(e.target.value)} />
    {x.msg && <p role="alert" className="form-error">{x.msg}</p>}
    {x.data ? children : <p>Yükleniyor…</p>}
  </main>;
}
