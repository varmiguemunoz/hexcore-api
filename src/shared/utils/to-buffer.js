export async function toBuffer(file) {
  if (!file) throw new Error('File payload missing');
  if (file.buffer) return file.buffer;
  if (file.data) return file.data;
  if (typeof file.toBuffer === 'function') return file.toBuffer();
  if (file.file && file.file.readable) {
    const chunks = [];
    for await (const chunk of file.file) chunks.push(chunk);
    return Buffer.concat(chunks);
  }
  if (file instanceof Buffer) return file;
  throw new Error('Unable to read file buffer');
}
