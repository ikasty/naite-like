/**
 * Example production code with Naite traces
 */

import { Naite } from '../../dist/index.js';

export interface User {
  id: number;
  name: string;
  email: string;
  age: number;
}

/**
 * Fetch user by ID (simulated)
 */
export async function getUserById(userId: number): Promise<User | null> {
  Naite.t('step', 'getUserById started');
  Naite.t('input:userId', userId);

  // Simulate database query
  Naite.t('step', 'Querying database');
  await new Promise(resolve => setTimeout(resolve, 10));

  if (userId < 0) {
    Naite.t('validation', 'Invalid user ID');
    Naite.t('result', null);
    return null;
  }

  const user: User = {
    id: userId,
    name: `User ${userId}`,
    email: `user${userId}@example.com`,
    age: 20 + userId,
  };

  Naite.t('step', 'User found');
  Naite.t('result', user);

  return user;
}

/**
 * Process user data with validation
 */
export function processUserData(user: User): { valid: boolean; data?: any; error?: string } {
  Naite.t('step', 'processUserData started');
  Naite.t('input:user', user);

  // Validate user
  Naite.t('step', 'Validating user');
  if (!user.email.includes('@')) {
    Naite.t('validation', 'Invalid email');
    return { valid: false, error: 'Invalid email format' };
  }

  if (user.age < 18) {
    Naite.t('validation', 'Underage user');
    return { valid: false, error: 'User must be 18 or older' };
  }

  Naite.t('validation', 'Valid user');

  // Transform data
  Naite.t('step', 'Transforming data');
  const processed = {
    userId: user.id,
    displayName: user.name.toUpperCase(),
    emailDomain: user.email.split('@')[1],
    isAdult: true,
  };

  Naite.t('processed', processed);
  Naite.t('step', 'Processing complete');

  return { valid: true, data: processed };
}

/**
 * Complex business logic that may fail partway through
 */
export async function complexUserOperation(userId: number): Promise<string> {
  Naite.t('operation:step', 'Starting complex operation');

  Naite.t('operation:step', 'Fetching user');
  const user = await getUserById(userId);
  Naite.t('operation:user', user);

  if (!user) {
    Naite.t('operation:step', 'User not found');
    throw new Error('User not found');
  }

  Naite.t('operation:step', 'Processing user');
  const result = processUserData(user);
  Naite.t('operation:result', result);

  if (!result.valid) {
    Naite.t('operation:step', 'Validation failed');
    throw new Error(result.error);
  }

  Naite.t('operation:step', 'Operation complete');
  return `Processed user: ${result.data.displayName}`;
}
