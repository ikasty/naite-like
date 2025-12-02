/**
 * Example tests using Naite
 *
 * Run with: NODE_ENV=test node --loader tsx examples/tests/user-service.test.ts
 * Or use vitest: vitest examples/tests
 */

import { describe, it, expect } from 'vitest';
import { Naite, runWithContext } from '../../dist/index.js';
import { getUserById, processUserData, complexUserOperation } from '../src/user-service.js';

describe('User Service', () => {
  describe('getUserById', () => {
    it('should fetch user successfully', async () => {
      await runWithContext(async () => {
        const user = await getUserById(5);

        // Verify result
        expect(user).toEqual({
          id: 5,
          name: 'User 5',
          email: 'user5@example.com',
          age: 25,
        });

        // Verify execution flow using Naite traces
        expect(Naite.get('step').result()).toEqual([
          'getUserById started',
          'Querying database',
          'User found',
        ]);

        expect(Naite.get('input:userId').first()).toBe(5);
        expect(Naite.get('validation').first()).toBeUndefined();
      });
    });

    it('should handle invalid user ID', async () => {
      await runWithContext(async () => {
        const user = await getUserById(-1);

        expect(user).toBeNull();

        // Check trace for validation failure
        expect(Naite.get('validation').first()).toBe('Invalid user ID');
        expect(Naite.get('result').first()).toBeNull();
      });
    });
  });

  describe('processUserData', () => {
    it('should process valid user', async () => {
      await runWithContext(() => {
        const result = processUserData({
          id: 1,
          name: 'John Doe',
          email: 'john@example.com',
          age: 25,
        });

        expect(result.valid).toBe(true);
        expect(result.data).toEqual({
          userId: 1,
          displayName: 'JOHN DOE',
          emailDomain: 'example.com',
          isAdult: true,
        });

        // Verify all steps were executed
        expect(Naite.get('step').last()).toBe('Processing complete');
        expect(Naite.get('validation').first()).toBe('Valid user');
      });
    });

    it('should reject invalid email', async () => {
      await runWithContext(() => {
        const result = processUserData({
          id: 1,
          name: 'John Doe',
          email: 'invalid-email',
          age: 25,
        });

        expect(result.valid).toBe(false);
        expect(result.error).toBe('Invalid email format');

        // Check where validation failed
        expect(Naite.get('validation').first()).toBe('Invalid email');
        expect(Naite.get('step').last()).toBe('Validating user');
      });
    });

    it('should reject underage user', async () => {
      await runWithContext(() => {
        const result = processUserData({
          id: 1,
          name: 'Young User',
          email: 'young@example.com',
          age: 16,
        });

        expect(result.valid).toBe(false);
        expect(result.error).toBe('User must be 18 or older');

        // Trace shows exactly where it failed
        expect(Naite.get('validation').first()).toBe('Underage user');
      });
    });
  });

  describe('complexUserOperation', () => {
    it('should complete complex operation', async () => {
      await runWithContext(async () => {
        const result = await complexUserOperation(10);

        expect(result).toBe('Processed user: USER 10');

        // Verify the entire operation flow
        const steps = Naite.get('operation:step').result();
        expect(steps).toEqual([
          'Starting complex operation',
          'Fetching user',
          'Processing user',
          'Operation complete',
        ]);

        // Check intermediate data
        const user = Naite.get('operation:user').first();
        expect(user).toHaveProperty('id', 10);

        const operationResult = Naite.get('operation:result').first();
        expect(operationResult.valid).toBe(true);
      });
    });

    it('should trace partial execution on error', async () => {
      await runWithContext(async () => {
        try {
          await complexUserOperation(-1);
          throw new Error('Should have thrown');
        } catch (error) {
          expect((error as Error).message).toBe('User not found');
        }

        // Even though it failed, we can see exactly where
        const steps = Naite.get('operation:step').result();
        expect(steps).toEqual([
          'Starting complex operation',
          'Fetching user',
          'User not found',
        ]);

        // We can see the operation got user = null
        expect(Naite.get('operation:user').first()).toBeNull();
      });
    });

    it('should trace complex filtering scenarios', async () => {
      await runWithContext(async () => {
        await complexUserOperation(5);

        // Query with patterns
        const allSteps = Naite.get('*:step').result();
        expect(allSteps.length).toBeGreaterThan(5);

        // Filter by data conditions
        const validations = Naite.get('validation')
          .where('data', '=', 'Valid user')
          .result();
        expect(validations).toHaveLength(1);
      });
    });
  });
});
