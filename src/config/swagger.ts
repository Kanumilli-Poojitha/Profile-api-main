import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';
import path from 'path';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'User Profile Management API',
      version: '1.0.0',
      description:
        'A resilient User Profile Management API with data enrichment via external service, Circuit Breaker pattern (Opossum), retry with exponential backoff, Repository Pattern, and Unit of Work.',
      contact: {
        name: 'API Support',
        email: 'support@userprofileapi.com',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Local Development Server',
      },
      {
        url: 'http://api.userprofileapi.com',
        description: 'Production Server',
      },
    ],
    tags: [
      {
        name: 'Users',
        description: 'User Profile CRUD operations',
      },
      {
        name: 'Health',
        description: 'API health check endpoints',
      },
    ],
    components: {
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              description: 'Unique user identifier (UUID)',
              example: '550e8400-e29b-41d4-a716-446655440000',
            },
            name: {
              type: 'string',
              minLength: 2,
              maxLength: 100,
              description: 'User full name',
              example: 'Alice Johnson',
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address (unique)',
              example: 'alice@example.com',
            },
            registrationDate: {
              type: 'string',
              format: 'date-time',
              description: 'Date when the user registered',
              example: '2024-01-15T09:00:00.000Z',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Record creation timestamp',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Record last update timestamp',
            },
          },
        },
        CreateUserRequest: {
          type: 'object',
          required: ['name', 'email'],
          properties: {
            name: {
              type: 'string',
              minLength: 2,
              maxLength: 100,
              example: 'John Doe',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'john.doe@example.com',
            },
            registrationDate: {
              type: 'string',
              format: 'date-time',
              description: 'Optional custom registration date (defaults to now)',
              example: '2024-06-01T12:00:00Z',
            },
          },
        },
        UpdateUserRequest: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              minLength: 2,
              maxLength: 100,
              example: 'Jane Doe',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'jane.doe@example.com',
            },
          },
        },
        EnrichedUser: {
          type: 'object',
          allOf: [
            { $ref: '#/components/schemas/User' },
          ],
          properties: {
            enrichedData: {
              type: 'object',
              nullable: true,
              properties: {
                score: {
                  type: 'number',
                  example: 87.5,
                },
                tier: {
                  type: 'string',
                  enum: ['bronze', 'silver', 'gold', 'platinum'],
                  example: 'gold',
                },
                lastActivity: {
                  type: 'string',
                  format: 'date-time',
                },
                tags: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['active', 'premium'],
                },
                metadata: {
                  type: 'object',
                  additionalProperties: true,
                },
              },
            },
            enrichedDataStatus: {
              type: 'string',
              enum: ['available', 'unavailable'],
              example: 'available',
            },
            message: {
              type: 'string',
              nullable: true,
              example: 'External enrichment service unavailable.',
            },
          },
        },
        ErrorResponse: {
          type: 'object',
          required: ['errorCode', 'message', 'details'],
          properties: {
            errorCode: {
              type: 'string',
              example: 'USER_NOT_FOUND',
            },
            message: {
              type: 'string',
              example: 'User with the specified ID was not found.',
            },
            details: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        HealthResponse: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['healthy', 'degraded', 'unhealthy'],
              example: 'healthy',
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
            },
            version: {
              type: 'string',
              example: '1.0.0',
            },
            uptime: {
              type: 'number',
              description: 'Server uptime in seconds',
              example: 3600,
            },
            services: {
              type: 'object',
              properties: {
                database: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', enum: ['connected', 'disconnected'] },
                    latencyMs: { type: 'number' },
                  },
                },
                enrichmentService: {
                  type: 'object',
                  properties: {
                    status: { type: 'string' },
                    circuitBreakerState: {
                      type: 'string',
                      enum: ['closed', 'open', 'half-open'],
                    },
                  },
                },
              },
            },
          },
        },
        PaginatedUsers: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: { $ref: '#/components/schemas/User' },
            },
            pagination: {
              type: 'object',
              properties: {
                total: { type: 'integer', example: 100 },
                page: { type: 'integer', example: 1 },
                limit: { type: 'integer', example: 10 },
                totalPages: { type: 'integer', example: 10 },
              },
            },
          },
        },
      },
      parameters: {
        UserIdParam: {
          in: 'path',
          name: 'id',
          required: true,
          schema: {
            type: 'string',
            format: 'uuid',
          },
          description: 'User UUID',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
        PageParam: {
          in: 'query',
          name: 'page',
          schema: {
            type: 'integer',
            minimum: 1,
            default: 1,
          },
          description: 'Page number',
        },
        LimitParam: {
          in: 'query',
          name: 'limit',
          schema: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            default: 10,
          },
          description: 'Number of results per page',
        },
      },
    },
  },
  apis: [
  path.join(__dirname, '../routes/*.js'),
  path.join(__dirname, '../controllers/*.js'),
],
};

export const swaggerSpec = swaggerJsdoc(options);
