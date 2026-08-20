import path from 'path';
import { fileURLToPath } from 'url';
import fastifyStatic from '@fastify/static';
import swaggerParser from '@apidevtools/swagger-parser';
import { logger, safeError } from '../logging/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const openapiDir = path.resolve(__dirname, '../../../../openapi');
const openapiFile = path.join(openapiDir, 'openapi.yaml');
const swaggerLogger = logger.child({ module: 'swagger' });

const swaggerDocPromise = swaggerParser.bundle(openapiFile).catch((err) => {
  swaggerLogger.error('Failed to bundle OpenAPI spec', {
    operation: 'app.error',
    error: safeError(err)
  });
  throw err;
});

export async function swaggerPlugin(fastify) {
  await fastify.register(fastifyStatic, {
    root: openapiDir,
    prefix: '/openapi/',
    decorateReply: false
  });
  fastify.get('/api/docs', async (_req, reply) => {
    try {
      const doc = await swaggerDocPromise;
      reply.type('text/html').send(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>API Docs</title>
            <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist/swagger-ui.css">
          </head>
          <body>
            <div id="swagger-ui"></div>
            <script src="https://unpkg.com/swagger-ui-dist/swagger-ui-bundle.js"></script>
            <script>
              SwaggerUIBundle({
                spec: ${JSON.stringify(doc)},
                dom_id: '#swagger-ui',
                explorer: false,
                persistAuthorization: true,
              });
            </script>
          </body>
        </html>
      `);
    } catch (err) {
      swaggerLogger.error('Swagger UI setup error', {
        operation: 'app.error',
        error: safeError(err)
      });
      reply.code(500).send({ message: 'Unable to load API docs' });
    }
  });
}
