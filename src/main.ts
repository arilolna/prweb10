import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors(); // дозволяє відкривати client.html з іншого джерела (напр., Live Server)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useStaticAssets(join(process.cwd(), 'public')); // http://localhost:3000/client.html

  const port = parseInt(process.env.PORT ?? '3000', 10);
  await app.listen(port);
  Logger.log(`Застосунок запущено: http://localhost:${port}  |  клієнт: http://localhost:${port}/client.html`, 'Bootstrap');
}
bootstrap();
