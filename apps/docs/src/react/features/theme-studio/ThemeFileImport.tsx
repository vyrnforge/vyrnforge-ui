import { useEffect, useId, useRef, useState } from 'react';
import { FileInput } from '@vyrnforge/react/file-input';
import { Loading, LoadingIndicator } from '@vyrnforge/react/loading';
import { Text } from '@vyrnforge/react/text';

/** Real local file reads, independent of draft parsing and theme compilation.
 * A new file or a changed draft invalidates an outstanding read. */
export function ThemeFileImport({ draft, onText, onError }: {
  draft: object;
  onText: (text: string) => void;
  onError: (message: string) => void;
}) {
  const id = useId();
  const request = useRef(0);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState('');
  const reading = useRef(false);
  useEffect(() => {
    if (reading.current) {
      reading.current = false;
      setPending(false);
      setNotice('Theme changed. Choose the file again to import it.');
    }
    return () => { request.current++; };
  }, [draft]);
  async function read(file: File) {
    const current = ++request.current;
    reading.current = true;
    setPending(true);
    setNotice('');
    onError('');
    try {
      if (file.size > 100000) throw new Error('Theme file exceeds 100 KB');
      const content = await file.text();
      if (current === request.current) {
        reading.current = false;
        onText(content);
      }
    } catch (error) {
      if (current === request.current) onError(error instanceof Error ? error.message : String(error));
    } finally {
      if (current === request.current) {
        reading.current = false;
        setPending(false);
      }
    }
  }
  return <div className="vf-docs-studio-field" data-vf-docs-theme-file-import="" style={{ minInlineSize: 0 }}>
    <label htmlFor={id}><Text>Or import a JSON file</Text></label>
    <FileInput id={id} accept=".json,application/json" style={{ inlineSize: '100%', maxInlineSize: '100%', minInlineSize: 0 }}
      aria-busy={pending || undefined} onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (file) void read(file);
      }} />
    <Text as="p" role="status" data-vf-docs-theme-file-status="">{pending ? 'Reading theme file…' : notice}</Text>
    {pending && <Loading size="sm" aria-hidden="true"><LoadingIndicator /></Loading>}
  </div>;
}
