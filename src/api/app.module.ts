import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-sqlite';
import * as schema from './db/schema.js';
import { ApiModule } from './api/api.module.js';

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
    ApiModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe(),
    },
  ],
})
export class AppModule {}
