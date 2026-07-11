// Domain model for User
export interface User {
  id: string;
  name: string;
  email: string;
  registrationDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface EnrichedData {
  score: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  lastActivity: string;
  tags: string[];
  metadata: Record<string, unknown>;
}

export interface EnrichedUser extends User {
  enrichedData: EnrichedData | null;
  enrichedDataStatus: 'available' | 'unavailable';
  message?: string;
}
