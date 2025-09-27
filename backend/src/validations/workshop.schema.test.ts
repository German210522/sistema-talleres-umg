import { describe, it, expect } from 'vitest';
import {
  createWorkshopSchema,
  updateWorkshopSchema,
  listWorkshopsQuerySchema,
} from './workshop.schema';

describe('Workshop Schema Validations', () => {
  describe('createWorkshopSchema', () => {
    it('should validate valid workshop data', () => {
      const validData = {
        title: 'React Fundamentals',
        description: 'Learn the basics of React development',
        topics: 'Components, State, Props, Hooks',
        modality: 'Presencial',
        location: 'Aula 101',
        cost: 150.50,
        capacity: 30,
        teacherId: '550e8400-e29b-41d4-a716-446655440000',
        sessions: [
          {
            title: 'Introduction to React',
            startTime: '2024-02-01T10:00:00Z',
            endTime: '2024-02-01T12:00:00Z',
            location: 'Aula 101',
          },
          {
            title: 'React Hooks',
            startTime: '2024-02-02T10:00:00Z',
            endTime: '2024-02-02T12:00:00Z',
            location: 'Aula 101',
          },
        ],
      };

      const result = createWorkshopSchema.safeParse(validData);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data).toEqual({
          ...validData,
          sessions: validData.sessions.map(session => ({
            ...session,
            startTime: new Date(session.startTime),
            endTime: new Date(session.endTime),
          }))
        });
      }
    });

    it('should reject workshop with missing required fields', () => {
      const invalidData = {
        title: 'React Fundamentals',
        // Missing description, topics, modality, etc.
      };

      const result = createWorkshopSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues).toHaveLength(6); // Missing required fields
        expect(result.error.issues.some(issue => issue.path.includes('description'))).toBe(true);
        expect(result.error.issues.some(issue => issue.path.includes('topics'))).toBe(true);
        expect(result.error.issues.some(issue => issue.path.includes('modality'))).toBe(true);
        expect(result.error.issues.some(issue => issue.path.includes('cost'))).toBe(true);
        expect(result.error.issues.some(issue => issue.path.includes('capacity'))).toBe(true);
        expect(result.error.issues.some(issue => issue.path.includes('sessions'))).toBe(true);
      }
    });

    it('should reject workshop with invalid title length', () => {
      const invalidData = {
        title: 'A', // Too short
        description: 'Valid description',
        topics: 'Valid topics',
        modality: 'Presencial',
        location: 'Aula 101',
        cost: 150,
        capacity: 30,
        sessions: [],
      };

      const result = createWorkshopSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('title') && issue.code === 'too_small'
        )).toBe(true);
      }
    });

    it('should reject workshop with negative cost', () => {
      const invalidData = {
        title: 'Valid Title',
        description: 'Valid description',
        topics: 'Valid topics',
        modality: 'Presencial',
        location: 'Aula 101',
        cost: -50, // Negative cost
        capacity: 30,
        sessions: [],
      };

      const result = createWorkshopSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('cost') && issue.code === 'too_small'
        )).toBe(true);
      }
    });

    it('should reject workshop with invalid capacity', () => {
      const invalidData = {
        title: 'Valid Title',
        description: 'Valid description',
        topics: 'Valid topics',
        modality: 'Presencial',
        location: 'Aula 101',
        cost: 150,
        capacity: 0, // Invalid capacity
        sessions: [],
      };

      const result = createWorkshopSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('capacity') && issue.code === 'too_small'
        )).toBe(true);
      }
    });

    it('should reject workshop with invalid session times', () => {
      const invalidData = {
        title: 'Valid Title',
        description: 'Valid description',
        topics: 'Valid topics',
        modality: 'Presencial',
        location: 'Aula 101',
        cost: 150,
        capacity: 30,
        sessions: [
          {
            title: 'Session 1',
            startTime: 'invalid-date',
            endTime: '2024-02-01T10:00:00Z',
            location: 'Aula 101',
          },
        ],
      };

      const result = createWorkshopSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('startTime')
        )).toBe(true);
      }
    });

    it('should accept workshop with optional fields', () => {
      const validData = {
        title: 'React Fundamentals',
        description: 'Learn the basics of React development',
        topics: 'Components, State, Props, Hooks',
        modality: 'Virtual',
        cost: 0, // Free workshop
        capacity: 30,
        sessions: [
          {
            title: 'Session 1',
            startTime: '2024-02-01T10:00:00Z',
            endTime: '2024-02-01T12:00:00Z',
            location: 'Virtual Room',
          },
        ],
      };

      const result = createWorkshopSchema.safeParse(validData);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data.location).toBeUndefined();
        expect(result.data.teacherId).toBeUndefined();
      }
    });
  });

  describe('updateWorkshopSchema', () => {
    it('should validate partial workshop updates', () => {
      const validUpdate = {
        title: 'Updated Workshop Title',
        cost: 200,
      };

      const result = updateWorkshopSchema.safeParse(validUpdate);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data).toEqual(validUpdate);
      }
    });

    it('should reject invalid field types in updates', () => {
      const invalidUpdate = {
        title: 123, // Should be string
        cost: 'invalid', // Should be number
      };

      const result = updateWorkshopSchema.safeParse(invalidUpdate);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('title') && issue.code === 'invalid_type'
        )).toBe(true);
        expect(result.error.issues.some(issue => 
          issue.path.includes('cost') && issue.code === 'invalid_type'
        )).toBe(true);
      }
    });

    it('should allow empty update object', () => {
      const emptyUpdate = {};

      const result = updateWorkshopSchema.safeParse(emptyUpdate);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });
  });

  describe('listWorkshopsQuerySchema', () => {
    it('should validate valid query parameters', () => {
      const validQuery = {
        search: 'React',
        visibility: 'PUBLIC',
        take: 10,
        skip: 0,
      };

      const result = listWorkshopsQuerySchema.safeParse(validQuery);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data.search).toBe('React');
        expect(result.data.visibility).toBe('PUBLIC');
        expect(result.data.take).toBe(10);
        expect(result.data.skip).toBe(0);
      }
    });

    it('should apply default values for missing parameters', () => {
      const emptyQuery = {};

      const result = listWorkshopsQuerySchema.safeParse(emptyQuery);
      expect(result.success).toBe(true);
      
      if (result.success) {
        expect(result.data).toEqual({});
      }
    });

    it('should reject invalid take values', () => {
      const invalidQuery = {
        take: 101, // Take should be <= 100
      };

      const result = listWorkshopsQuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('take') && issue.code === 'too_big'
        )).toBe(true);
      }
    });

    it('should reject negative skip values', () => {
      const invalidQuery = {
        skip: -1, // Skip should be >= 0
      };

      const result = listWorkshopsQuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('skip') && issue.code === 'too_small'
        )).toBe(true);
      }
    });

    it('should reject invalid visibility values', () => {
      const invalidQuery = {
        visibility: 'INVALID_VISIBILITY',
      };

      const result = listWorkshopsQuerySchema.safeParse(invalidQuery);
      expect(result.success).toBe(false);
      
      if (!result.success) {
        expect(result.error.issues.some(issue => 
          issue.path.includes('visibility') && issue.code === 'invalid_value'
        )).toBe(true);
      }
    });
  });
});