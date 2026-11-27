import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { interval, map, Observable, startWith } from 'rxjs';
import { EventsGateway } from './events.gateway';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly eventsGateway: EventsGateway) {}

  /**
   * Server-Sent Events: односторонній потік «сервер -> клієнт».
   * Кожні 5 секунд клієнт отримує системні показники (перша подія надходить одразу).
   * GET /notifications/events/stream
   */
  @Sse('events/stream')
  stream(): Observable<MessageEvent> {
    return interval(5000).pipe(
      startWith(-1),
      map((index) => ({
        type: 'metrics',
        data: {
          status: 'ok',
          tick: index + 2,
          activeConnections: this.eventsGateway.getActiveConnections(),
          serverTime: new Date().toISOString(),
          uptimeSeconds: Math.round(process.uptime()),
        },
      })),
    );
  }
}
