export type PaymentMethod = "Cash" | "Card" | "Online";

export interface UserPayment {
  paymentId: number;
  appointmentId: number;
  amount: number;
  paymentStatus: string;
  paymentMethod: string;
  serviceName: string;
  staffName: string;
  appointmentDate: string;
  appointmentStatus: string;
  createdAt: string;
}

export interface PendingAppointmentPayment {
  appointmentId: number;
  serviceName: string;
  staffName: string;
  appointmentDate: string;
  appointmentStatus: string;
  suggestedAmount: number;
}

export interface PaymentsListResponse {
  payments: UserPayment[];
  pendingAppointments: PendingAppointmentPayment[];
}

export interface CreatePaymentBody {
  appointmentId: number;
  amount: number;
  paymentMethod: PaymentMethod;
}

export interface CreatePaymentResponse {
  paymentId: number;
  success: boolean;
}
