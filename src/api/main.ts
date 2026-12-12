import { NestFactory } from '@nestjs/core';
import express, { type Express } from 'express';
import { join } from 'node:path';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');

  const server: Express = app.getHttpAdapter().getInstance();
  const webRoot = join(import.meta.dirname, '../src/web/dist');
  const webStatic = express.static(webRoot, { index: false });

  server.use('/{*path}', (req, res, next) => {
    if (req.originalUrl === '/api' || req.originalUrl.startsWith('/api/')) {
      next();
      return;
    }

    // The named wildcard rewrites req.url to its remainder. Restore the
    // original path so express.static looks up the file that was requested.
    req.url = req.originalUrl;
    webStatic(req, res, (error) => {
      if (error) {
        next(error);
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      res.sendFile(join(webRoot, 'index.html'), (sendError) => {
        if (sendError) next(sendError);
      });
    });
  });

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
