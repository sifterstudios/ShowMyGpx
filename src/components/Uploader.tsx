import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';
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
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void open(e.dataTransfer.files[0]); }}
        className={`flex flex-col items-center gap-4 rounded-lg border-2 border-dashed px-4 py-10 text-center ${over ? 'border-primary bg-primary/5' : ''}`}
      >
        <Upload className="h-8 w-8 text-muted-foreground" aria-hidden />
        <Button disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Reading your route…' : 'Choose a GPX file'}</Button>
        <p className="hidden text-sm text-muted-foreground sm:block">or drop it here</p>
        <input ref={input} type="file" accept=".gpx,application/gpx+xml" className="hidden" aria-label="GPX file"
          onChange={(e) => void open(e.target.files?.[0])} />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}
