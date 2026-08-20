/**
 * Port: IImageProxyPort
 *
 * Defines the contract for retrieving files intended to be proxied as images.
 * Application commands use this port to fetch image content without knowing
 * which storage backend or SDK is in use.
 *
 *
 * @typedef {Object} IImageProxyPort
 * @property {(key: string) => Promise<ProxiedImageFile>} getFile
 *   Retrieves a file by its storage key.
 *   Returns a streaming body and content-type.
 *   Throws if the key does not exist or the backend returns an error.
 */

/**
 * @typedef {Object} ProxiedImageFile
 * @property {AsyncIterable<Buffer>} body  - Streaming file content.
 * @property {string} contentType          - MIME type (e.g. "image/jpeg").
 */

export {};
