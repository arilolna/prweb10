export enum PrescriptionStatus {
  PENDING = 'PENDING', // очікує перевірки
  APPROVED = 'APPROVED', // верифіковано фармацевтом
  READY_FOR_PICKUP = 'READY_FOR_PICKUP', // ліки зібрано та готові до видачі
  REJECTED = 'REJECTED', // рецепт відхилено
}

export interface PrescriptionItem {
  name: string;
  dosage: string;
  quantity: number;
}

export interface Prescription {
  id: string;
  patientName: string;
  patientEmail: string;
  doctor: string;
  items: PrescriptionItem[];
  status: PrescriptionStatus;
  createdAt: string;
  updatedAt: string;
}
