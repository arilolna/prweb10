import { IsEmail, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrescriptionStatus } from '../entities/prescription.entity';

export const ALLOWED_TARGET_STATUSES = [
  PrescriptionStatus.APPROVED,
  PrescriptionStatus.READY_FOR_PICKUP,
  PrescriptionStatus.REJECTED,
];

export class UpdatePrescriptionStatusDto {
  @IsIn(ALLOWED_TARGET_STATUSES, {
    message: `Статус має бути одним із: ${ALLOWED_TARGET_STATUSES.join(', ')}`,
  })
  status: PrescriptionStatus;

  /** Email отримувача. Якщо не вказано, використовується пошта пацієнта з рецепта. */
  @IsOptional()
  @IsEmail({}, { message: 'Вкажіть коректну електронну пошту' })
  customerEmail?: string;

  /** Коментар фармацевта (необов’язково), відображається в листі. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  pharmacistComment?: string;
}
