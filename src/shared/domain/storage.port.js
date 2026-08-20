/**
 * @typedef {Object} StorageUploadInput
 * @property {string} filename       - Original file name.
 * @property {string} mimetype       - MIME type of the file.
 * @property {Buffer | AsyncIterable<Buffer>} data - File content.
 */

/**
 * @typedef {Object} StorageFile
 * @property {AsyncIterable<Buffer>} body  - Streaming file content.
 * @property {string} contentType          - MIME type of the retrieved file.
 */

export {};
