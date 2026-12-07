const bearerAuth = { bearerAuth: [] as string[] };
const cookieAuth = { cookieAuth: [] as string[] };

export const openapiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'PowerPlant360 API',
    version: '0.1.0',
    description:
      'Plant-scoped, role-based API for the PowerPlant360 power plant management platform. ' +
      'Authentication uses an HttpOnly access-token cookie plus an opaque rotating refresh token, ' +
      'or a Bearer access token for API clients. State-changing authenticated requests must echo the ' +
      'CSRF cookie value in the X-CSRF-Token header.',
    license: { name: 'Proprietary' },
  },
  servers: [{ url: '/api/v1', description: 'Current API version' }],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'RBAC' },
    { name: 'Departments' },
    { name: 'Plants' },
    { name: 'Units' },
    { name: 'Equipment' },
    { name: 'Dashboard' },
    { name: 'Audit' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'pp360_at' },
    },
    schemas: {
      Problem: {
        type: 'object',
        properties: {
          type: { type: 'string' },
          title: { type: 'string' },
          status: { type: 'integer' },
          detail: { type: 'string' },
          code: { type: 'string' },
          errors: {},
          requestId: { type: 'string' },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          totalPages: { type: 'integer' },
          hasNext: { type: 'boolean' },
          hasPrevious: { type: 'boolean' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'LOCKED'] },
          roles: { type: 'array', items: { type: 'string' } },
          permissions: { type: 'array', items: { type: 'string' } },
          plantIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
          isSuperAdmin: { type: 'boolean' },
        },
      },
      Plant: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          code: { type: 'string' },
          name: { type: 'string' },
          type: { type: 'string' },
          status: { type: 'string' },
          installedCapacityMw: { type: 'number' },
          timezone: { type: 'string' },
        },
      },
      Unit: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          plantId: { type: 'string', format: 'uuid' },
          code: { type: 'string' },
          name: { type: 'string' },
          capacityMw: { type: 'number' },
          status: { type: 'string' },
        },
      },
      Equipment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          plantId: { type: 'string', format: 'uuid' },
          unitId: { type: ['string', 'null'], format: 'uuid' },
          code: { type: 'string' },
          name: { type: 'string' },
          status: { type: 'string' },
          criticality: { type: 'string' },
          condition: { type: 'string' },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: 'Authentication required or session invalid',
        content: {
          'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } },
        },
      },
      Forbidden: {
        description: 'Permission or plant scope denied',
        content: {
          'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } },
        },
      },
      NotFound: {
        description: 'Resource not found',
        content: {
          'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } },
        },
      },
      Validation: {
        description: 'Validation failed',
        content: {
          'application/problem+json': { schema: { $ref: '#/components/schemas/Problem' } },
        },
      },
    },
  },
  security: [bearerAuth, cookieAuth],
  paths: {
    '/health/live': {
      get: {
        tags: ['Health'],
        summary: 'Liveness probe',
        security: [],
        responses: { '200': { description: 'Process is alive' } },
      },
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        summary: 'Readiness probe',
        security: [],
        responses: {
          '200': { description: 'Dependencies reachable' },
          '503': { description: 'Degraded' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in with email and password',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Signed in; sets auth cookies' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/auth/firebase': {
      post: {
        tags: ['Auth'],
        summary: 'Exchange a Firebase ID token for a PowerPlant360 session',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['idToken'],
                properties: { idToken: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Signed in; sets auth cookies' },
          '403': { description: 'Account not provisioned' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate the refresh token and issue a new access token',
        security: [],
        responses: {
          '200': { description: 'Refreshed; sets auth cookies' },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Sign out of the current session',
        security: [],
        responses: { '204': { description: 'Signed out' } },
      },
    },
    '/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke every session for the current user',
        responses: { '204': { description: 'Signed out everywhere' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get the authenticated user, roles, permissions, and plant scope',
        responses: {
          '200': {
            description: 'Current user',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { data: { $ref: '#/components/schemas/User' } },
                },
              },
            },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change the current password and revoke other sessions',
        responses: { '204': { description: 'Password changed' } },
      },
    },
    '/auth/sessions': {
      get: {
        tags: ['Auth'],
        summary: 'List active sessions for the current user',
        responses: { '200': { description: 'Active sessions' } },
      },
    },
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'List users',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'role', in: 'query', schema: { type: 'string' } },
          { name: 'plantId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Paginated users' } },
      },
      post: {
        tags: ['Users'],
        summary: 'Create a pre-provisioned user',
        responses: {
          '201': { description: 'Created' },
          '409': { description: 'Duplicate email or employee number' },
        },
      },
    },
    '/users/{id}': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      get: {
        tags: ['Users'],
        summary: 'Get a user',
        responses: { '200': { description: 'User' } },
      },
      patch: {
        tags: ['Users'],
        summary: 'Update a user',
        responses: { '200': { description: 'Updated' } },
      },
      delete: {
        tags: ['Users'],
        summary: 'Deactivate a user',
        responses: { '204': { description: 'Deactivated' } },
      },
    },
    '/users/{id}/roles': {
      put: {
        tags: ['Users'],
        summary: 'Replace a user role set',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Updated' } },
      },
    },
    '/users/{id}/plants': {
      put: {
        tags: ['Users'],
        summary: 'Replace a user plant scope',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Updated' } },
      },
    },
    '/rbac/roles': {
      get: {
        tags: ['RBAC'],
        summary: 'List roles and permissions',
        responses: { '200': { description: 'Roles' } },
      },
    },
    '/rbac/roles/{id}/permissions': {
      put: {
        tags: ['RBAC'],
        summary: 'Replace role permissions',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Updated' } },
      },
    },
    '/rbac/permissions': {
      get: {
        tags: ['RBAC'],
        summary: 'List permission catalog',
        responses: { '200': { description: 'Permissions' } },
      },
    },
    '/departments': {
      get: {
        tags: ['Departments'],
        summary: 'List departments in scope',
        responses: { '200': { description: 'Departments' } },
      },
      post: {
        tags: ['Departments'],
        summary: 'Create a department',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/plants': {
      get: {
        tags: ['Plants'],
        summary: 'List plants in scope',
        responses: { '200': { description: 'Paginated plants' } },
      },
      post: {
        tags: ['Plants'],
        summary: 'Create a plant',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/plants/{id}': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      get: {
        tags: ['Plants'],
        summary: 'Get a plant',
        responses: {
          '200': { description: 'Plant' },
          '403': { $ref: '#/components/responses/Forbidden' },
        },
      },
      patch: {
        tags: ['Plants'],
        summary: 'Update a plant',
        responses: { '200': { description: 'Updated' } },
      },
      delete: {
        tags: ['Plants'],
        summary: 'Archive a plant',
        responses: { '204': { description: 'Archived' } },
      },
    },
    '/units': {
      get: {
        tags: ['Units'],
        summary: 'List units in scope',
        parameters: [
          { name: 'plantId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Paginated units' } },
      },
      post: {
        tags: ['Units'],
        summary: 'Create a unit',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/units/{id}': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      get: {
        tags: ['Units'],
        summary: 'Get a unit',
        responses: { '200': { description: 'Unit' } },
      },
      patch: {
        tags: ['Units'],
        summary: 'Update a unit',
        responses: { '200': { description: 'Updated' } },
      },
      delete: {
        tags: ['Units'],
        summary: 'Delete a unit',
        responses: { '204': { description: 'Deleted' } },
      },
    },
    '/equipment': {
      get: {
        tags: ['Equipment'],
        summary: 'List equipment in scope',
        responses: { '200': { description: 'Paginated equipment' } },
      },
      post: {
        tags: ['Equipment'],
        summary: 'Register equipment',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/equipment/{id}': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      get: {
        tags: ['Equipment'],
        summary: 'Get equipment',
        responses: { '200': { description: 'Equipment' } },
      },
      patch: {
        tags: ['Equipment'],
        summary: 'Update equipment',
        responses: { '200': { description: 'Updated' } },
      },
      delete: {
        tags: ['Equipment'],
        summary: 'Archive equipment',
        responses: { '204': { description: 'Archived' } },
      },
    },
    '/equipment-categories': {
      get: {
        tags: ['Equipment'],
        summary: 'List equipment categories',
        responses: { '200': { description: 'Categories' } },
      },
      post: {
        tags: ['Equipment'],
        summary: 'Create an equipment category',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/dashboard/overview': {
      get: {
        tags: ['Dashboard'],
        summary: 'Plant-scoped operational dashboard',
        parameters: [{ name: 'plantId', in: 'query', schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Dashboard metrics' } },
      },
    },
    '/audit-logs': {
      get: {
        tags: ['Audit'],
        summary: 'Query audit logs',
        parameters: [
          { name: 'action', in: 'query', schema: { type: 'string' } },
          { name: 'entityType', in: 'query', schema: { type: 'string' } },
          { name: 'actorId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { '200': { description: 'Paginated audit logs' } },
      },
    },
  },
} as const;
