import {
  BadRequestException,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module';
import { setupOpenApi } from './common/config/open-api.config';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const configService = app.get(ConfigService);

  const globalPrefix =
    configService.get<string>('API_GLOBAL_PREFIX') ?? 'api/chat';

  app.setGlobalPrefix(globalPrefix);

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.use(helmet());
  app.use(compression());
  app.use(cookieParser());

  app.enableCors({
    origin: true,
    credentials: true,
  });

  app.useGlobalFilters(new GlobalExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors) => {
        const details = errors.map((error) => ({
          property: error.property,
          constraints: error.constraints,
        }));

        return new BadRequestException({
          message: 'Validation failed',
          errorCode: 'VALIDATION_FAILED',
          details,
        });
      },
    }),
  );

  setupOpenApi(app, configService, globalPrefix);

  const port = Number(configService.get<string>('APP_PORT') ?? 3000);

  await app.listen(port);

  console.log(`CHAT_SERVICE_STARTED port=${port}`);
  console.log(`SWAGGER_URL http://localhost:${port}/${globalPrefix}/docs`);
}

bootstrap();