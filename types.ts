
export interface Booking {
  id: string;
  visitorName: string;
  visitorIc: string;
  prisonerName: string;
  prisonerId: string;
  relationship: string;
  date: string;
  timeSlot: string;
  status: 'Menunggu' | 'Diterima' | 'Dibatalkan';
  createdAt: string;
}

export type AppView = 'home' | 'book' | 'status' | 'rules' | 'assistant' | 'slots' | 'maintenance';

export interface Message {
  role: 'user' | 'model';
  text: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'visitor';
  provider: 'email' | 'google' | 'facebook' | 'tiktok' | 'system';
  avatar: string;
}

export type DayOfWeek = 'Isnin' | 'Selasa' | 'Rabu' | 'Khamis' | 'Jumaat' | 'Sabtu' | 'Ahad';

export interface SlotConfig {
  weekly: Record<DayOfWeek, string[]>;
  special: Record<string, string[]>; // YYYY-MM-DD -> string[]
}
