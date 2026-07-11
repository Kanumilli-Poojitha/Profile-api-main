import { v4 as uuidv4 } from 'uuid';

export interface UserFactory {
  id?: string;
  name?: string;
  email?: string;
  registrationDate?: Date;
}

export function createUserFixture(overrides: UserFactory = {}) {
  return {
    id: overrides.id || uuidv4(),
    name: overrides.name || `Test User ${Math.random().toString(36).substring(7)}`,
    email: overrides.email || `test-${Math.random().toString(36).substring(7)}@example.com`,
    registrationDate: overrides.registrationDate || new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

export function createCreateUserBody(overrides: Partial<{ name: string; email: string }> = {}) {
  return {
    name: overrides.name || `Test User ${Math.random().toString(36).substring(7)}`,
    email: overrides.email || `test-${Math.random().toString(36).substring(7)}@example.com`,
  };
}
