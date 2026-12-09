import type { Operation } from './operations';
interface Response {
  id: number;
  buffers?: ArrayBuffer[];
  error?: string;
}
export function runPdfOperation(
  input: ArrayBuffer,
  operation: Operation,
  signal: AbortSignal,
): Promise<ArrayBuffer[]> {
  const worker = new Worker(new URL('./operations.worker.ts', import.meta.url), { type: 'module' });
  return new Promise((resolve, reject) => {
    const abort = () => {
      worker.terminate();
      reject(new DOMException('Operation cancelled.', 'AbortError'));
    };
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = (event: MessageEvent<Response>) => {
      signal.removeEventListener('abort', abort);
      worker.terminate();
      const response = event.data;
      if (response.error) reject(new Error(response.error));
      else resolve(response.buffers ?? []);
    };
    worker.onerror = (event) => {
      signal.removeEventListener('abort', abort);
      worker.terminate();
      reject(new Error(event.message));
    };
    worker.postMessage({ id: 1, input, operation }, [input]);
  });
}
