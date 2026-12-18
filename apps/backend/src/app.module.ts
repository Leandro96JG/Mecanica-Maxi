import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { FicheroModule } from './fichero/fichero.module';
import { OrdersModule } from './orders/orders.module';
import { MediaModule } from './media/media.module';
import { CatalogoModule } from './catalogo/catalogo.module';
import { TurnosModule } from './turnos/turnos.module';
import { UsersModule } from './users/users.module';
import { PushModule } from './push/push.module';
import { AnunciosModule } from './anuncios/anuncios.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    AuthModule,
    FicheroModule,
    OrdersModule,
    MediaModule,
    CatalogoModule,
    TurnosModule,
    UsersModule,
    PushModule,
    AnunciosModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
