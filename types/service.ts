export interface ApiServiceCategory {
  _id: string;
  name: string;
  description?: string;
}

export interface ApiService {
  _id: string;
  business?: string | {
    _id: string;
    name?: string;
  };
  category?: string | ApiServiceCategory;
  name: string;
  description?: string;
  durationMins: number;
  price: number;
  currency?: string;
  bufferBeforeMins?: number;
  bufferAfterMins?: number;
  isActive: boolean;
  bookingsCount?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface Service {
  _id: string;
  category?: string;
  name: string;
  description: string;
  durationMins: number;
  price: number;
  isActive: boolean;
  bookingsCounts: number;
}

export interface ApiServicesByCategory {
  _id: string;
  name: string;
  description?: string;
  services: ApiService[];
}
