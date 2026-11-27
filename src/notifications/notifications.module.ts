import { Module } from '@nestjs/common';
import { EventsGateway } from './events.gateway';
import { MailService } from './mail.service';
import { NotificationsController } from './notifications.controller';

@Module({
  controllers: [NotificationsController],
  providers: [EventsGateway, MailService],
  exports: [EventsGateway, MailService],
})
export class NotificationsModule {}
