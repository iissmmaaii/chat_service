import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function setupOpenApi(
  app: INestApplication,
  configService: ConfigService,
  globalPrefix: string,
): void {
  const title =
    configService.get<string>('SWAGGER_TITLE') ??
    'CypherVault Chat Service API';

  const description =
    configService.get<string>('SWAGGER_DESCRIPTION') ??
    'Chat service REST APIs';

  const version = configService.get<string>('SWAGGER_VERSION') ?? '1.0.0';

  const serverUrl =
    configService.get<string>('SWAGGER_SERVER_URL') ??
    `http://localhost:3000/${globalPrefix}`;

  const swaggerConfig = new DocumentBuilder()
    .setTitle(title)
    .setDescription(description)
    .setVersion(version)
    .addServer(serverUrl, 'API Gateway')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT access token from IAM service',
      },
      'JWT',
    )
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup(`${globalPrefix}/docs`, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
    customSiteTitle: 'CypherVault Chat Service API',
  });
}
