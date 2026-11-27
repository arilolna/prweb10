import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/** Дозволені імена кімнат: латиниця, цифри, «_» та «-» (наприклад, prescription_101). */
const ROOM_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

@WebSocketGateway({ cors: { origin: '*' } })
export class EventsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(EventsGateway.name);

  afterInit(): void {
    this.logger.log('EventsGateway initialized');
  }

  handleConnection(client: Socket): void {
    this.logger.log(`Клієнт підключився: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Клієнт відключився: ${client.id}`);
  }

  // ---------- Рівень 1: ping/pong та широкомовлення ----------

  /** Клієнт надсилає 'ping' -> у відповідь він отримує подію 'pong' із поточним таймстемпом. */
  @SubscribeMessage('ping')
  handlePing(@MessageBody() payload?: unknown) {
    return { event: 'pong', data: { timestamp: Date.now(), iso: new Date().toISOString(), echo: payload ?? null } };
  }

  /** Широкомовлення: текст від одного клієнта отримують УСІ підключені сокети (подія 'globalAlert'). */
  @SubscribeMessage('broadcastNotification')
  handleBroadcast(@MessageBody() message: string, @ConnectedSocket() client: Socket): void {
    const data = { message, from: client.id, timestamp: new Date().toISOString() };
    this.server.emit('globalAlert', data);
    this.logger.log(`Широкомовне сповіщення від ${client.id}: ${message}`);
  }

  // ---------- Рівень 2: кімнати ----------

  /** Підписка на кімнату (наприклад, prescription_101). Приєднання виконує сервер. */
  @SubscribeMessage('joinRoom')
  async handleJoinRoom(@MessageBody() roomId: string, @ConnectedSocket() client: Socket) {
    const room = this.validateRoom(roomId);
    await client.join(room);
    this.logger.log(`Клієнт ${client.id} приєднався до кімнати: ${room}`);
    return { event: 'joinedRoom', data: { room } };
  }

  @SubscribeMessage('leaveRoom')
  async handleLeaveRoom(@MessageBody() roomId: string, @ConnectedSocket() client: Socket) {
    const room = this.validateRoom(roomId);
    await client.leave(room);
    this.logger.log(`Клієнт ${client.id} вийшов з кімнати: ${room}`);
    return { event: 'leftRoom', data: { room } };
  }

  /**
   * Адресне сповіщення: подію отримують лише сокети, що перебувають у кімнаті roomId.
   * Повертає кількість підписників, яким доставлено подію.
   */
  async emitToRoom(roomId: string, event: string, data: unknown): Promise<number> {
    const recipients = (await this.server.in(roomId).fetchSockets()).length;
    this.server.to(roomId).emit(event, data);
    this.logger.log(
      `Сповіщення надіслано в кімнату ${roomId}: ${JSON.stringify({ event, ...(data as object) })} (підписників: ${recipients})`,
    );
    return recipients;
  }

  /** Кількість активних WebSocket-підключень (використовується в SSE-потоці). */
  getActiveConnections(): number {
    return this.server?.sockets?.sockets?.size ?? 0;
  }

  private validateRoom(roomId: unknown): string {
    if (typeof roomId !== 'string' || !ROOM_PATTERN.test(roomId)) {
      throw new WsException('Некоректна назва кімнати (дозволено A-Z, a-z, 0-9, _ та -, до 64 символів)');
    }
    return roomId;
  }
}
