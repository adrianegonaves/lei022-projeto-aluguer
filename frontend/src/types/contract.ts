export type Role = "USER" | "ADMIN";

export type VehicleCategory = "ECONOMY" | "COMPACT" | "SUV" | "VAN";
export type VehicleStatus = "AVAILABLE" | "RENTED" | "MAINTENANCE";
export type RentalStatus = "ACTIVE" | "COMPLETED";
export type OutboxEventType = "RENTAL_CREATED" | "RENTAL_RETURNED";
export type OutboxEventStatus = "PENDING" | "PROCESSED";

export type User = {
  id: number;
  email: string;
  role: Role;
  createdAt: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type Vehicle = {
  id: number;
  brand: string;
  model: string;
  plate: string;
  year: number;
  category: VehicleCategory;
  dailyRate: number;
  status: VehicleStatus;
  photoUrl: string | null;
  createdAt: string;
  rentals?: Rental[];
};

export type Rental = {
  id: number;
  vehicleId: number;
  userId: number;
  startDate: string;
  endDate: string;
  returnedAt: string | null;
  totalPrice: number;
  status: RentalStatus;
  createdAt: string;
};

export type OutboxEvent = {
  id: number;
  type: OutboxEventType;
  rentalId: number;
  status: OutboxEventStatus;
  createdAt: string;
  processedAt: string | null;
};

export type PageMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type Paginated<T> = {
  data: T[];
  meta: PageMeta;
};

export type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail: string;
};

export type FleetUpdatedEvent = {
  type: "fleet:updated";
  vehicleId: number;
  status: VehicleStatus;
  at: string;
};
