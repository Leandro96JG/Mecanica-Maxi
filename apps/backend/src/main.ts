import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe, Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });

  // Confiar en 2 saltos de proxy inverso (Vercel rewrite -> Railway/Render) para que @Ip() lea la IP real del cliente
  app.set('trust proxy', 2);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Límite de payload acorde a firmas digitales en pantallas de alta densidad
  app.useBodyParser('json', { limit: '5mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '5mb' });

  // Prefijo global de API
  app.setGlobalPrefix('api');

  // Validación estricta con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Habilitar CORS para el frontend de Angular (soporta múltiples orígenes separados por coma)
  const rawOrigins = (process.env.FRONTEND_URL || 'http://localhost:4200')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins =
    process.env.NODE_ENV === 'production'
      ? Array.from(new Set(rawOrigins))
      : Array.from(new Set([...rawOrigins, 'http://localhost:4200']));

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  // Documentación Swagger solo en desarrollo/staging
  if (process.env.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Mecánica Gordillo API')
      .setDescription('API REST de gestión de taller, órdenes de servicio, presupuestos interactivos y evidencias multimedia')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  logger.log(`🚀 Servidor backend corriendo en: http://0.0.0.0:${port}/api`);
}
bootstrap();
