import { useEffect, useState } from 'react';

export default function useBpsQuery(load, itemId, enabled = true) {
  const [attempt, setAttempt] = useState(0);
  const requestKey = (itemId ?? 'list') + ':' + attempt;
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;

    const controller = new AbortController();
    const timeout = setTimeout(() => {
      setResult({ requestKey, status: 'error', message: 'Koneksi ke Supabase habis waktu.' });
      controller.abort();
    }, 12000);

    load({ bookId: itemId, signal: controller.signal })
      .then((items) => {
        if (!controller.signal.aborted) setResult({ requestKey, status: 'ready', items });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ requestKey, status: 'error', message: error.message });
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [load, itemId, enabled, requestKey]);

  return {
    ...(result?.requestKey === requestKey ? result : { status: 'loading' }),
    retry: () => setAttempt((count) => count + 1),
  };
}
