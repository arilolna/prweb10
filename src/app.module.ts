import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NotificationsModule } from './notifications/notifications.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), NotificationsModule, PrescriptionsModule],
})
export class AppModule {}
