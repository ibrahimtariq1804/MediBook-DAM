export interface User {
  UserId: number;
  Email: string;
  FirstName: string;
  LastName: string;
  Phone?: string;
  RoleId: number;
  RoleName?: string;
}

export interface Staff {
  StaffId: number;
  FirstName: string;
  LastName: string;
  Email: string;
  Specialization?: string;
}

export interface Service {
  ServiceId: number;
  ServiceName: string;
  Description?: string;
  DurationMinutes: number;
  BasePrice: number;
}

export interface TimeSlot {
  TimeSlotId: number;
  StaffId: number;
  SlotDate: string;
  StartTime: string;
  EndTime: string;
  IsBooked: boolean;
}

export interface Appointment {
  AppointmentId: number;
  UserId: number;
  StaffId: number;
  ServiceId: number;
  TimeSlotId: number;
  AppointmentDate: string;
  StartTime: string;
  EndTime: string;
  Status: "Scheduled" | "Completed" | "Cancelled" | "NoShow";
  Notes?: string;
  StaffName?: string;
  ServiceName?: string;
}
