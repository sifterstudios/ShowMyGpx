import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GpxError, MAX_FILE_BYTES, parseGpx } from '../lib/gpx';
import { messageOf, saveRoute } from '../lib/supabase';
import { ErrorNote } from './Status';
import { Button } from './ui/button';

export function Uploader() {
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async (file: File | undefined) => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (file.size > MAX_FILE_BYTES) throw new GpxError('This file is larger than 25 MB. Try exporting it with fewer points.');
      const id = await saveRoute(parseGpx(await file.text(), file.name));
      navigate(`/routes/${id}`);
    } catch (e) {
      setError(e instanceof GpxError ? e.message : messageOf(e));
      setBusy(false);
    } finally {
      // Lets the same file be chosen again after an error.
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void open(e.dataTransfer.files[0]); }}
        className={`on-tar overflow-hidden rounded text-white transition-colors ${over ? 'bg-tar-light' : 'bg-tar'}`}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5 sm:p-8">
          <Button size="lg" className="w-full sm:w-auto" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Reading your route…' : 'Choose a GPX file'}</Button>
          <p className="hidden text-xl font-bold sm:block">{over ? 'Let go to add it' : 'or drop it here'}</p>
        </div>
        <input ref={input} type="file" accept=".gpx,application/gpx+xml" className="hidden" aria-label="GPX file"
          onChange={(e) => void open(e.target.files?.[0])} />
      </div>
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
    </div>
  );
}
