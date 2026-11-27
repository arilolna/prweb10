import { PrescriptionStatus } from '../../prescriptions/entities/prescription.entity';

export interface PrescriptionEmailData {
  prescriptionId: string;
  patientName: string;
  doctor: string;
  status: PrescriptionStatus;
  items: { name: string; dosage: string; quantity: number }[];
  pharmacistComment?: string;
  updatedAt: string;
  actionUrl: string;
}

const STATUS_VIEW: Record<string, { subject: string; heading: string; lead: string; badge: string; color: string; button: string }> = {
  [PrescriptionStatus.APPROVED]: {
    subject: 'Ваш рецепт верифіковано фармацевтом',
    heading: 'Рецепт верифіковано',
    lead: 'Фармацевт перевірив ваш електронний рецепт і підтвердив його. Ми вже готуємо замовлення.',
    badge: 'ВЕРИФІКОВАНО',
    color: '#1b8a5a',
    button: 'Переглянути рецепт',
  },
  [PrescriptionStatus.READY_FOR_PICKUP]: {
    subject: 'Ваші ліки готові до видачі',
    heading: 'Ліки готові до видачі',
    lead: 'Ваше замовлення за рецептом зібрано. Ви можете забрати ліки в аптеці, взявши із собою документ, що посвідчує особу.',
    badge: 'ГОТОВО ДО ВИДАЧІ',
    color: '#0b6fb8',
    button: 'Відстежити замовлення',
  },
  [PrescriptionStatus.REJECTED]: {
    subject: 'Рецепт не пройшов верифікацію',
    heading: 'Рецепт відхилено',
    lead: 'На жаль, фармацевт не зміг підтвердити цей рецепт. Зверніться до лікаря або до нашої аптеки за роз’ясненнями.',
    badge: 'ВІДХИЛЕНО',
    color: '#c0392b',
    button: 'Деталі рецепта',
  },
};

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Адаптивний HTML-лист (табличний макет із inline-стилями для поштових клієнтів). */
export function buildPrescriptionEmail(data: PrescriptionEmailData): { subject: string; html: string } {
  const view = STATUS_VIEW[data.status] ?? STATUS_VIEW[PrescriptionStatus.APPROVED];
  const date = new Date(data.updatedAt).toLocaleString('uk-UA', { dateStyle: 'long', timeStyle: 'short' });

  const rows = data.items
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e6ecf1;font-size:14px;color:#1f2d3d;">${escapeHtml(item.name)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #e6ecf1;font-size:14px;color:#5a6b7b;">${escapeHtml(item.dosage)}</td>
          <td align="right" style="padding:10px 12px;border-bottom:1px solid #e6ecf1;font-size:14px;color:#1f2d3d;">${item.quantity} уп.</td>
        </tr>`,
    )
    .join('');

  const comment = data.pharmacistComment
    ? `<tr><td style="padding:0 32px 24px;">
         <div style="background:#f4f8fb;border-left:4px solid ${view.color};padding:12px 16px;font-size:14px;color:#33475b;">
           <strong>Коментар фармацевта:</strong><br>${escapeHtml(data.pharmacistComment)}
         </div></td></tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(view.subject)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .container { width: 100% !important; }
      .pad { padding-left: 18px !important; padding-right: 18px !important; }
      .btn a { display: block !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background:#eef2f6;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f6;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:12px;overflow:hidden;">
        <tr>
          <td class="pad" style="background:${view.color};padding:24px 32px;color:#ffffff;">
            <div style="font-size:22px;font-weight:bold;">&#128138; Здоров’я &middot; Онлайн-аптека</div>
            <div style="font-size:13px;opacity:.9;margin-top:4px;">Рецепт № ${escapeHtml(data.prescriptionId)}</div>
          </td>
        </tr>
        <tr>
          <td class="pad" style="padding:28px 32px 8px;">
            <span style="display:inline-block;background:${view.color};color:#fff;font-size:12px;font-weight:bold;letter-spacing:.5px;padding:4px 10px;border-radius:12px;">${view.badge}</span>
            <h1 style="margin:14px 0 8px;font-size:24px;color:#1f2d3d;">${escapeHtml(view.heading)}</h1>
            <p style="margin:0;font-size:15px;line-height:1.55;color:#33475b;">Вітаємо, ${escapeHtml(data.patientName)}! ${escapeHtml(view.lead)}</p>
          </td>
        </tr>
        <tr>
          <td class="pad" style="padding:20px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e6ecf1;border-radius:8px;border-collapse:separate;">
              <tr style="background:#f4f8fb;">
                <th align="left" style="padding:10px 12px;font-size:12px;color:#5a6b7b;text-transform:uppercase;">Препарат</th>
                <th align="left" style="padding:10px 12px;font-size:12px;color:#5a6b7b;text-transform:uppercase;">Дозування</th>
                <th align="right" style="padding:10px 12px;font-size:12px;color:#5a6b7b;text-transform:uppercase;">Кількість</th>
              </tr>${rows}
            </table>
          </td>
        </tr>
        <tr>
          <td class="pad" style="padding:0 32px 20px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;color:#33475b;">
              <tr><td style="padding:4px 0;color:#5a6b7b;">Лікар</td><td align="right" style="padding:4px 0;">${escapeHtml(data.doctor)}</td></tr>
              <tr><td style="padding:4px 0;color:#5a6b7b;">Статус</td><td align="right" style="padding:4px 0;font-weight:bold;color:${view.color};">${view.badge}</td></tr>
              <tr><td style="padding:4px 0;color:#5a6b7b;">Оновлено</td><td align="right" style="padding:4px 0;">${escapeHtml(date)}</td></tr>
            </table>
          </td>
        </tr>
        ${comment}
        <tr>
          <td class="pad btn" align="center" style="padding:4px 32px 32px;">
            <a href="${escapeHtml(data.actionUrl)}" style="display:inline-block;background:${view.color};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 28px;border-radius:8px;">${escapeHtml(view.button)}</a>
          </td>
        </tr>
        <tr>
          <td class="pad" style="background:#f4f8fb;padding:18px 32px;font-size:12px;color:#7a8a99;line-height:1.5;">
            Це автоматичне повідомлення, будь ласка, не відповідайте на нього. Лікарські засоби мають протипоказання, перед застосуванням проконсультуйтеся з лікарем.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject: `${view.subject} (№ ${data.prescriptionId})`, html };
}
