import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FileController } from '../file.controller.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeReply() {
  const headers = {};
  const reply = {
    _body: null,
    header(key, value) {
      headers[key.toLowerCase()] = value;
      return reply;
    },
    code(status) {
      reply._status = status;
      return reply;
    },
    send(body) {
      reply._body = body;
      return reply;
    },
    getHeaders: () => headers
  };
  return reply;
}

function makeProxyFileCommand(result = { buffer: Buffer.from('fake-image'), contentType: 'image/png' }) {
  return { execute: vi.fn().mockResolvedValue(result) };
}

function makeController(proxyFileCommand) {
  return new FileController({
    uploadFileCommand: { execute: vi.fn() },
    uploadFileToS3Command: { execute: vi.fn() },
    getUploadJobStatusQuery: { execute: vi.fn() },
    deleteFileCommand: { execute: vi.fn() },
    proxyFileCommand: proxyFileCommand ?? makeProxyFileCommand()
  });
}

// ── proxyFile ────────────────────────────────────────────────────────────────

describe('FileController.proxyFile', () => {
  let controller;

  beforeEach(() => {
    controller = makeController();
  });

  it('sets Cross-Origin-Resource-Policy: cross-origin so browsers can load the file cross-origin', async () => {
    const request = { query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/test.png', raw: '1' } };
    const reply = makeReply();

    await controller.proxyFile(request, reply);

    expect(reply.getHeaders()['cross-origin-resource-policy']).toBe('cross-origin');
  });

  it('sets Access-Control-Allow-Origin: * to allow any origin', async () => {
    const request = { query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/test.png', raw: '1' } };
    const reply = makeReply();

    await controller.proxyFile(request, reply);

    expect(reply.getHeaders()['access-control-allow-origin']).toBe('*');
  });

  it('sets Cache-Control for long-term caching', async () => {
    const request = { query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/test.png', raw: '1' } };
    const reply = makeReply();

    await controller.proxyFile(request, reply);

    expect(reply.getHeaders()['cache-control']).toBe('public, max-age=31536000');
  });

  it('sets Content-Type from the proxied file', async () => {
    const request = { query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/test.png', raw: '1' } };
    const reply = makeReply();

    await controller.proxyFile(request, reply);

    expect(reply.getHeaders()['content-type']).toBe('image/png');
  });

  it('sends the file buffer as body in raw mode', async () => {
    const fakeBuffer = Buffer.from('fake-image-data');
    const cmd = makeProxyFileCommand({ buffer: fakeBuffer, contentType: 'image/jpeg' });
    controller = makeController(cmd);

    const request = { query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/photo.jpg', raw: '1' } };
    const reply = makeReply();

    await controller.proxyFile(request, reply);

    expect(reply._body).toBe(fakeBuffer);
  });

  it('calls proxyFileCommand.execute with the url from query params', async () => {
    const cmd = makeProxyFileCommand();
    controller = makeController(cmd);

    const url = 'https://bucket.s3.us-east-1.amazonaws.com/uploads/test.png';
    await controller.proxyFile({ query: { url, raw: '1' } }, makeReply());

    expect(cmd.execute).toHaveBeenCalledWith({ url });
  });

  it('returns HTML wrapper with correct title when label is set and raw is not 1', async () => {
    const request = {
      url: '/api/v1/common/proxy-file?url=https%3A%2F%2Fbucket.s3.us-east-1.amazonaws.com%2Fuploads%2Fdoc.pdf&label=My+Doc',
      query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/doc.pdf', label: 'My Doc' }
    };
    const reply = makeReply();

    await controller.proxyFile(request, reply);

    expect(reply.getHeaders()['content-type']).toBe('text/html; charset=utf-8');
    expect(reply._body).toContain('<title>My Doc</title>');
    expect(reply._body).toContain('raw=1');
  });

  it('does not call execute when returning HTML wrapper', async () => {
    const cmd = makeProxyFileCommand();
    controller = makeController(cmd);

    const request = {
      url: '/api/v1/common/proxy-file?url=https%3A%2F%2Fbucket.s3.amazonaws.com%2Fuploads%2Fdoc.pdf&label=Test',
      query: { url: 'https://bucket.s3.us-east-1.amazonaws.com/uploads/doc.pdf', label: 'Test' }
    };
    await controller.proxyFile(request, makeReply());

    expect(cmd.execute).not.toHaveBeenCalled();
  });
});
