import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { toMarkdownBytes } from '@firecrawl/anydoc';

const app = Fastify({ logger: true });
const maxFileBytes = Number(process.env.MAX_FILE_BYTES ?? 25 * 1024 * 1024);
const apiKey = process.env.API_KEY ?? 'change-me';
const supportedExtensions = new Set([
  '.pdf', '.doc', '.docx', '.docm', '.ppt', '.pptx', '.pptm', '.pps', '.ppsx',
  '.xls', '.xlsx', '.xlsm', '.xlsb', '.odt', '.ods', '.odp', '.rtf', '.epub', '.csv'
]);

await app.register(multipart, {
  limits: { files: 1, fileSize: maxFileBytes }
});

app.get('/health', async () => ({ status: 'ok', service: 'document-intelligence' }));

app.post('/v1/documents/parse', async (request, reply) => {
  if (request.headers['x-api-key'] !== apiKey) {
    return reply.code(401).send({ error: 'Unauthorized' });
  }

  const part = await request.file();
  if (!part) return reply.code(400).send({ error: 'A file is required' });

  const extension = extname(part.filename).toLowerCase();
  if (!supportedExtensions.has(extension)) {
    return reply.code(415).send({ error: `Unsupported file type: ${extension || 'unknown'}` });
  }

  const fields = part.fields as Record<string, { value?: unknown }>;
  const clientId = String(fields.clientId?.value ?? '').trim();
  if (!clientId) return reply.code(400).send({ error: 'clientId is required for tenant isolation' });

  const buffer = await part.toBuffer();
  const explicitFormat = extension === '.csv' ? 'csv' : undefined;
  const markdown = explicitFormat
    ? await toMarkdownBytes(buffer, explicitFormat)
    : await toMarkdownBytes(buffer);

  return {
    documentId: createHash('sha256').update(buffer).digest('hex'),
    clientId,
    documentType: String(fields.documentType?.value ?? 'other'),
    filename: part.filename,
    extension,
    bytes: buffer.byteLength,
    markdown,
    parsedAt: new Date().toISOString()
  };
});

const port = Number(process.env.PORT ?? 3000);
await app.listen({ port, host: '0.0.0.0' });
