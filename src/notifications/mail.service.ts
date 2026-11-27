import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.get<string>('SMTP_HOST', 'localhost'),
      port: parseInt(config.get<string>('SMTP_PORT', '1025'), 10),
      secure: false,
      ignoreTLS: true, // локальна SMTP-пастка (Mailpit) працює без шифрування й автентифікації
    });
    this.from = config.get<string>('MAIL_FROM', 'Онлайн-аптека «Здоров’я» <no-reply@pharmacy.local>');
  }

  async sendNotificationEmail(to: string, subject: string, htmlContent: string): Promise<{ messageId: string }> {
    const info = await this.transporter.sendMail({
      from: this.from,
      to,
      subject,
      html: htmlContent,
      text: htmlContent.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    });
    this.logger.log(`Лист успішно надіслано на адресу ${to} (Message ID: ${info.messageId})`);
    return { messageId: info.messageId };
  }
}
