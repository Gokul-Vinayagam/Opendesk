import { transformPdf, type Operation } from './operations';
interface Request {
  id: number;
  input: ArrayBuffer;
  operation: Operation;
}
self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, input, operation } = event.data;
  try {
    const outputs = await transformPdf(input, operation);
    const buffers = outputs.map(
      (bytes) =>
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    );
    self.postMessage({ id, buffers }, { transfer: buffers });
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : 'PDF operation failed',
    });
  }
};
