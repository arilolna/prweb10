import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventsGateway } from '../notifications/events.gateway';
import { MailService } from '../notifications/mail.service';
import { buildPrescriptionEmail } from '../notifications/templates/prescription-email.template';
import { UpdatePrescriptionStatusDto } from './dto/update-prescription-status.dto';
import { Prescription, PrescriptionStatus } from './entities/prescription.entity';

const now = () => new Date().toISOString();

@Injectable()
export class PrescriptionsService {
  private readonly logger = new Logger(PrescriptionsService.name);
  private readonly appUrl: string;

  /** Демонстраційне сховище в пам’яті (для цієї практичної роботи база даних не потрібна). */
  private readonly prescriptions = new Map<string, Prescription>(
    [
      {
        id: '101',
        patientName: 'Олена Коваленко',
        patientEmail: 'client@example.com',
        doctor: 'Др. Іван Мельник',
        items: [
          { name: 'Амоксицилін 500 мг', dosage: '1 капсула 3 рази на день, 7 днів', quantity: 2 },
          { name: 'Лізиноприл 10 мг', dosage: '1 таблетка вранці', quantity: 1 },
        ],
        status: PrescriptionStatus.PENDING,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: '102',
        patientName: 'Андрій Шевченко',
        patientEmail: 'andrii@example.com',
        doctor: 'Др. Марія Бондар',
        items: [{ name: 'Метформін 850 мг', dosage: '1 таблетка 2 рази на день', quantity: 3 }],
        status: PrescriptionStatus.PENDING,
        createdAt: now(),
        updatedAt: now(),
      },
      {
        id: '103',
        patientName: 'Ірина Петренко',
        patientEmail: 'iryna@example.com',
        doctor: 'Др. Олег Гнатюк',
        items: [{ name: 'Цефтриаксон 1 г', dosage: '1 ін’єкція на добу, 5 днів', quantity: 5 }],
        status: PrescriptionStatus.PENDING,
        createdAt: now(),
        updatedAt: now(),
      },
    ].map((p) => [p.id, p] as [string, Prescription]),
  );

  constructor(
    private readonly eventsGateway: EventsGateway,
    private readonly mailService: MailService,
    config: ConfigService,
  ) {
    this.appUrl = config.get<string>('APP_URL', 'http://localhost:3000');
  }

  findAll(): Prescription[] {
    return [...this.prescriptions.values()];
  }

  findOne(id: string): Prescription {
    const prescription = this.prescriptions.get(id);
    if (!prescription) {
      throw new NotFoundException(`Рецепт №${id} не знайдено`);
    }
    return prescription;
  }

  /**
   * Комплексний сценарій: зміна статусу рецепта -> (1) WebSocket-подія в кімнату
   * `prescription_<id>` та (2) HTML-лист пацієнтові.
   */
  async updateStatus(id: string, dto: UpdatePrescriptionStatusDto) {
    const prescription = this.findOne(id);
    prescription.status = dto.status;
    prescription.updatedAt = now();

    const room = `prescription_${id}`;
    const event =
      dto.status === PrescriptionStatus.REJECTED ? 'prescriptionRejected' : 'prescriptionApproved';

    // 1. Миттєве сповіщення підписників кімнати
    const subscribers = await this.eventsGateway.emitToRoom(room, event, {
      prescriptionId: id,
      status: dto.status,
      message: this.statusMessage(dto.status),
      pharmacistComment: dto.pharmacistComment ?? null,
      updatedAt: prescription.updatedAt,
    });

    // 2. Лист із HTML-шаблоном на пошту пацієнта
    const to = dto.customerEmail ?? prescription.patientEmail;
    const { subject, html } = buildPrescriptionEmail({
      prescriptionId: id,
      patientName: prescription.patientName,
      doctor: prescription.doctor,
      status: dto.status,
      items: prescription.items,
      pharmacistComment: dto.pharmacistComment,
      updatedAt: prescription.updatedAt,
      actionUrl: `${this.appUrl}/client.html?room=${room}`,
    });

    let emailSent = true;
    let messageId: string | undefined;
    try {
      ({ messageId } = await this.mailService.sendNotificationEmail(to, subject, html));
    } catch (error) {
      emailSent = false;
      this.logger.error(`Не вдалося надіслати лист на ${to}: ${(error as Error).message}. Чи запущено Mailpit (docker compose up -d)?`);
    }

    return {
      success: emailSent,
      message: emailSent
        ? 'Статус рецепта оновлено, сповіщення надіслано в кімнату та на пошту'
        : 'Статус рецепта оновлено, сповіщення в кімнату надіслано, але лист відправити не вдалося (перевірте SMTP/Mailpit)',
      prescriptionId: id,
      status: dto.status,
      websocket: { room, event, subscribers },
      email: { to, sent: emailSent, messageId: messageId ?? null },
    };
  }

  private statusMessage(status: PrescriptionStatus): string {
    switch (status) {
      case PrescriptionStatus.APPROVED:
        return 'Рецепт верифіковано фармацевтом';
      case PrescriptionStatus.READY_FOR_PICKUP:
        return 'Ліки готові до видачі';
      case PrescriptionStatus.REJECTED:
        return 'Рецепт відхилено';
      default:
        return 'Статус рецепта змінено';
    }
  }
}
