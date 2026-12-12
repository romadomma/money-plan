import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module } from '@nestjs/common';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import * as schema from './db/schema.js';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      useFactory: () => {
        const connection = process.env.DB_FILE ?? 'data/money-plan.sqlite';
        if (connection !== ':memory:') {
          mkdirSync(dirname(connection), { recursive: true });
        }
        return { drizzle, connection, schema };
      },
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
