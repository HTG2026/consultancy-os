# Consultancy OS — Document Intelligence

Production-oriented document ingestion service for procurement and consulting workflows.

It accepts mixed office documents, converts them to consistent Markdown with Firecrawl anydoc, and returns normalized metadata ready for contract analysis, embeddings, search, and agent workflows.

## Supported inputs

PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, ODT/ODS/ODP, RTF, EPUB, and CSV.

## Local setup

```bash
npm install
cp .env.example .env
npm run dev
```

The API runs on `http://localhost:3000`.

## Endpoints

### Health

```bash
curl http://localhost:3000/health
```

### Parse a document

```bash
curl -X POST http://localhost:3000/v1/documents/parse \
  -H "x-api-key: change-me" \
  -F "file=@supplier-contract.docx" \
  -F "clientId=acme" \
  -F "documentType=contract"
```

The response includes Markdown, a SHA-256 fingerprint, detected extension, size, and client/document metadata.

## Architecture

```text
Upload -> validation -> anydoc -> normalized Markdown -> downstream analysis
                                                   -> embeddings/vector search
                                                   -> contract and savings agents
```

## Security defaults

- API-key authentication
- Configurable upload-size ceiling
- In-memory parsing with no local file persistence
- SHA-256 document fingerprinting
- Client ID carried through every response for tenant isolation
- Explicit allowlist of supported extensions

Before production deployment, place the service behind your identity provider or API gateway, store originals and parsed outputs in tenant-isolated object storage, add malware scanning, and use a queue for large files.
