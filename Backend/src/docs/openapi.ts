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
      'or a Bearer access token for API clients. Cookie-authenticated state-changing requests must ' +
      'echo the CSRF cookie value in the X-CSRF-Token header; Bearer-token requests are exempt.',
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
    { name: 'Operations' },
    { name: 'Maintenance' },
    { name: 'Inventory' },
    { name: 'Procurement' },
    { name: 'Workforce' },
    { name: 'Safety' },
    { name: 'Documents' },
    { name: 'Notifications' },
    { name: 'Settings' },
    { name: 'Workflows' },
    { name: 'Search' },
    { name: 'Reports' },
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

    // Operations ------------------------------------------------------------
    '/shift-definitions': {
      get: {
        tags: ['Operations'],
        summary: 'List shift definitions',
        parameters: [{ name: 'plantId', in: 'query', schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Shift definitions' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Create a shift definition',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/shift-assignments': {
      get: {
        tags: ['Operations'],
        summary: 'List shift assignments',
        responses: { '200': { description: 'Paginated assignments' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Assign a user to a shift',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/shift-logs': {
      get: {
        tags: ['Operations'],
        summary: 'List shift logs',
        responses: { '200': { description: 'Paginated shift logs' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Create a shift log',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/generation': {
      get: {
        tags: ['Operations'],
        summary: 'List generation records',
        responses: { '200': { description: 'Paginated generation records' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Record generation for a unit interval',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/generation/{id}/verify': {
      post: {
        tags: ['Operations'],
        summary: 'Verify a generation record',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Verified' } },
      },
    },
    '/outages': {
      get: {
        tags: ['Operations'],
        summary: 'List outage records',
        responses: { '200': { description: 'Paginated outages' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Record an outage',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/operational-events': {
      get: {
        tags: ['Operations'],
        summary: 'List operational events',
        responses: { '200': { description: 'Paginated events' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Log an operational event',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/unit-status-events': {
      get: {
        tags: ['Operations'],
        summary: 'List unit status changes',
        responses: { '200': { description: 'Paginated status events' } },
      },
      post: {
        tags: ['Operations'],
        summary: 'Record a unit status change',
        responses: { '201': { description: 'Created' } },
      },
    },

    // Maintenance -----------------------------------------------------------
    '/work-orders': {
      get: {
        tags: ['Maintenance'],
        summary: 'List work orders',
        responses: { '200': { description: 'Paginated work orders' } },
      },
      post: {
        tags: ['Maintenance'],
        summary: 'Create a work order',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/work-orders/{id}': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      get: {
        tags: ['Maintenance'],
        summary: 'Get a work order',
        responses: { '200': { description: 'Work order' } },
      },
      patch: {
        tags: ['Maintenance'],
        summary: 'Update a work order',
        responses: { '200': { description: 'Updated' } },
      },
      delete: {
        tags: ['Maintenance'],
        summary: 'Archive a work order',
        responses: { '204': { description: 'Archived' } },
      },
    },
    '/work-orders/{id}/decision': {
      post: {
        tags: ['Maintenance'],
        summary: 'Approve or reject a work order',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Decision recorded' } },
      },
    },
    '/work-orders/{id}/assign': {
      post: {
        tags: ['Maintenance'],
        summary: 'Assign a work order',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Assigned' } },
      },
    },
    '/maintenance-plans': {
      get: {
        tags: ['Maintenance'],
        summary: 'List maintenance plans',
        responses: { '200': { description: 'Paginated plans' } },
      },
      post: {
        tags: ['Maintenance'],
        summary: 'Create a maintenance plan',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/equipment-failures': {
      get: {
        tags: ['Maintenance'],
        summary: 'List equipment failures',
        responses: { '200': { description: 'Paginated failures' } },
      },
      post: {
        tags: ['Maintenance'],
        summary: 'Record an equipment failure',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/inspections': {
      get: {
        tags: ['Maintenance'],
        summary: 'List equipment inspections',
        responses: { '200': { description: 'Paginated inspections' } },
      },
      post: {
        tags: ['Maintenance'],
        summary: 'Record an inspection',
        responses: { '201': { description: 'Created' } },
      },
    },

    // Inventory -------------------------------------------------------------
    '/warehouses': {
      get: {
        tags: ['Inventory'],
        summary: 'List warehouses',
        responses: { '200': { description: 'Warehouses' } },
      },
      post: {
        tags: ['Inventory'],
        summary: 'Create a warehouse',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/inventory-items': {
      get: {
        tags: ['Inventory'],
        summary: 'List inventory items',
        responses: { '200': { description: 'Paginated items' } },
      },
      post: {
        tags: ['Inventory'],
        summary: 'Create an inventory item',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/stock': {
      get: {
        tags: ['Inventory'],
        summary: 'List stock levels',
        responses: { '200': { description: 'Stock levels' } },
      },
    },
    '/stock/receive': {
      post: {
        tags: ['Inventory'],
        summary: 'Receive stock into a warehouse',
        responses: { '201': { description: 'Transaction recorded' } },
      },
    },
    '/stock/issue': {
      post: {
        tags: ['Inventory'],
        summary: 'Issue stock from a warehouse',
        responses: { '201': { description: 'Transaction recorded' } },
      },
    },
    '/stock/transfer': {
      post: {
        tags: ['Inventory'],
        summary: 'Transfer stock between warehouses in a plant',
        responses: { '201': { description: 'Transactions recorded' } },
      },
    },
    '/stock/adjust': {
      post: {
        tags: ['Inventory'],
        summary: 'Adjust a stock balance',
        responses: { '201': { description: 'Transaction recorded' } },
      },
    },
    '/stock-reservations': {
      get: {
        tags: ['Inventory'],
        summary: 'List stock reservations',
        responses: { '200': { description: 'Paginated reservations' } },
      },
      post: {
        tags: ['Inventory'],
        summary: 'Reserve stock for a work order',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/stock-reservations/{id}/release': {
      post: {
        tags: ['Inventory'],
        summary: 'Release a stock reservation',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Released' } },
      },
    },
    '/goods-receipts': {
      get: {
        tags: ['Inventory'],
        summary: 'List goods receipts',
        responses: { '200': { description: 'Paginated receipts' } },
      },
      post: {
        tags: ['Inventory'],
        summary: 'Create a goods receipt',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/goods-issues': {
      get: {
        tags: ['Inventory'],
        summary: 'List goods issues',
        responses: { '200': { description: 'Paginated issues' } },
      },
      post: {
        tags: ['Inventory'],
        summary: 'Create a goods issue',
        responses: { '201': { description: 'Created' } },
      },
    },

    // Procurement -----------------------------------------------------------
    '/suppliers': {
      get: {
        tags: ['Procurement'],
        summary: 'List suppliers',
        responses: { '200': { description: 'Paginated suppliers' } },
      },
      post: {
        tags: ['Procurement'],
        summary: 'Create a supplier',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/purchase-requisitions': {
      get: {
        tags: ['Procurement'],
        summary: 'List purchase requisitions',
        responses: { '200': { description: 'Paginated requisitions' } },
      },
      post: {
        tags: ['Procurement'],
        summary: 'Create a purchase requisition',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/purchase-orders': {
      get: {
        tags: ['Procurement'],
        summary: 'List purchase orders',
        responses: { '200': { description: 'Paginated orders' } },
      },
      post: {
        tags: ['Procurement'],
        summary: 'Create a purchase order',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/purchase-orders/{id}/decision': {
      post: {
        tags: ['Procurement'],
        summary: 'Approve or reject a purchase order',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Decision recorded' } },
      },
    },

    // Workforce -------------------------------------------------------------
    '/employees': {
      get: {
        tags: ['Workforce'],
        summary: 'List employees',
        responses: { '200': { description: 'Paginated employees' } },
      },
      post: {
        tags: ['Workforce'],
        summary: 'Create an employee',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/attendance': {
      get: {
        tags: ['Workforce'],
        summary: 'List attendance records',
        responses: { '200': { description: 'Paginated attendance' } },
      },
      post: {
        tags: ['Workforce'],
        summary: 'Record attendance',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/leave-requests': {
      get: {
        tags: ['Workforce'],
        summary: 'List leave requests',
        responses: { '200': { description: 'Paginated leave requests' } },
      },
      post: {
        tags: ['Workforce'],
        summary: 'Create a leave request',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/leave-requests/{id}/decision': {
      post: {
        tags: ['Workforce'],
        summary: 'Approve or reject a leave request',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Decision recorded' } },
      },
    },
    '/skills': {
      get: {
        tags: ['Workforce'],
        summary: 'List skills',
        responses: { '200': { description: 'Skills' } },
      },
      post: {
        tags: ['Workforce'],
        summary: 'Create a skill',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/training-records': {
      get: {
        tags: ['Workforce'],
        summary: 'List training records',
        responses: { '200': { description: 'Paginated training records' } },
      },
      post: {
        tags: ['Workforce'],
        summary: 'Create a training record',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/certifications': {
      get: {
        tags: ['Workforce'],
        summary: 'List certifications',
        responses: { '200': { description: 'Paginated certifications' } },
      },
      post: {
        tags: ['Workforce'],
        summary: 'Create a certification',
        responses: { '201': { description: 'Created' } },
      },
    },

    // Safety ----------------------------------------------------------------
    '/safety-incidents': {
      get: {
        tags: ['Safety'],
        summary: 'List safety incidents',
        responses: { '200': { description: 'Paginated incidents' } },
      },
      post: {
        tags: ['Safety'],
        summary: 'Report a safety incident',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/hazards': {
      get: {
        tags: ['Safety'],
        summary: 'List hazards',
        responses: { '200': { description: 'Paginated hazards' } },
      },
      post: {
        tags: ['Safety'],
        summary: 'Record a hazard',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/risk-assessments': {
      get: {
        tags: ['Safety'],
        summary: 'List risk assessments',
        responses: { '200': { description: 'Paginated assessments' } },
      },
      post: {
        tags: ['Safety'],
        summary: 'Create a risk assessment',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/permits': {
      get: {
        tags: ['Safety'],
        summary: 'List permits to work',
        responses: { '200': { description: 'Paginated permits' } },
      },
      post: {
        tags: ['Safety'],
        summary: 'Create a permit to work',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/permits/{id}/decision': {
      post: {
        tags: ['Safety'],
        summary: 'Approve or reject a permit to work',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Decision recorded' } },
      },
    },
    '/permits/{id}/activate': {
      post: {
        tags: ['Safety'],
        summary: 'Activate an approved permit',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Activated' } },
      },
    },
    '/corrective-actions': {
      get: {
        tags: ['Safety'],
        summary: 'List corrective actions',
        responses: { '200': { description: 'Paginated corrective actions' } },
      },
      post: {
        tags: ['Safety'],
        summary: 'Create a corrective action',
        responses: { '201': { description: 'Created' } },
      },
    },

    // Documents -------------------------------------------------------------
    '/document-categories': {
      get: {
        tags: ['Documents'],
        summary: 'List document categories',
        responses: { '200': { description: 'Categories' } },
      },
      post: {
        tags: ['Documents'],
        summary: 'Create a document category',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/documents': {
      get: {
        tags: ['Documents'],
        summary: 'List documents',
        responses: { '200': { description: 'Paginated documents' } },
      },
      post: {
        tags: ['Documents'],
        summary: 'Register a document and its first version',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/documents/{id}/decision': {
      post: {
        tags: ['Documents'],
        summary: 'Approve or reject a document',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Decision recorded' } },
      },
    },
    '/documents/{id}/versions': {
      post: {
        tags: ['Documents'],
        summary: 'Add a new version to a document',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '201': { description: 'Version created' } },
      },
    },
    '/documents/{id}/content': {
      parameters: [
        { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
      ],
      get: {
        tags: ['Documents'],
        summary: 'Download the current document content',
        responses: {
          '200': {
            description: 'Binary content',
            content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
          },
        },
      },
      put: {
        tags: ['Documents'],
        summary: 'Upload binary content as a new document version',
        description:
          'Send the raw bytes as the request body. Optionally supply X-File-Name and X-Mime-Type headers.',
        parameters: [
          {
            name: 'X-File-Name',
            in: 'header',
            required: false,
            schema: { type: 'string', maxLength: 255 },
          },
          {
            name: 'X-Mime-Type',
            in: 'header',
            required: false,
            schema: { type: 'string', maxLength: 200 },
          },
        ],
        requestBody: {
          required: true,
          content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
        },
        responses: { '201': { description: 'Version uploaded' } },
      },
    },

    // Notifications ---------------------------------------------------------
    '/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List the current user notifications',
        responses: { '200': { description: 'Paginated notifications' } },
      },
    },
    '/notifications/unread-count': {
      get: {
        tags: ['Notifications'],
        summary: 'Count unread notifications',
        responses: { '200': { description: 'Unread count' } },
      },
    },
    '/notifications/read-all': {
      post: {
        tags: ['Notifications'],
        summary: 'Mark all notifications as read',
        responses: { '200': { description: 'Updated count' } },
      },
    },

    // Settings --------------------------------------------------------------
    '/settings': {
      get: {
        tags: ['Settings'],
        summary: 'List system settings',
        responses: { '200': { description: 'Settings' } },
      },
    },
    '/settings/{key}': {
      parameters: [
        { name: 'key', in: 'path', required: true, schema: { type: 'string' } },
      ],
      get: {
        tags: ['Settings'],
        summary: 'Get a setting',
        responses: { '200': { description: 'Setting' } },
      },
      put: {
        tags: ['Settings'],
        summary: 'Create or replace a setting',
        responses: { '200': { description: 'Saved' } },
      },
      delete: {
        tags: ['Settings'],
        summary: 'Delete a setting',
        responses: { '204': { description: 'Deleted' } },
      },
    },

    // Workflows -------------------------------------------------------------
    '/workflow-definitions': {
      get: {
        tags: ['Workflows'],
        summary: 'List workflow definitions',
        responses: { '200': { description: 'Definitions' } },
      },
      post: {
        tags: ['Workflows'],
        summary: 'Create a workflow definition',
        responses: { '201': { description: 'Created' } },
      },
    },
    '/workflows': {
      get: {
        tags: ['Workflows'],
        summary: 'List workflow instances',
        responses: { '200': { description: 'Paginated instances' } },
      },
      post: {
        tags: ['Workflows'],
        summary: 'Start an approval workflow for an entity',
        responses: { '201': { description: 'Started' } },
      },
    },
    '/workflows/{id}/decision': {
      post: {
        tags: ['Workflows'],
        summary: 'Approve or reject the current workflow step',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Advanced or completed' } },
      },
    },
    '/workflows/{id}/cancel': {
      post: {
        tags: ['Workflows'],
        summary: 'Cancel a running workflow',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Cancelled' } },
      },
    },

    // Search and reports ----------------------------------------------------
    '/search': {
      get: {
        tags: ['Search'],
        summary: 'Permission-aware global search',
        parameters: [
          { name: 'q', in: 'query', required: true, schema: { type: 'string', minLength: 2 } },
          { name: 'types', in: 'query', schema: { type: 'string' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 20 } },
        ],
        responses: { '200': { description: 'Grouped search results' } },
      },
    },
    '/reports/generation': {
      get: {
        tags: ['Reports'],
        summary: 'Generation totals by unit',
        responses: { '200': { description: 'Generation report' } },
      },
    },
    '/reports/outages': {
      get: {
        tags: ['Reports'],
        summary: 'Outage counts and downtime',
        responses: { '200': { description: 'Outage report' } },
      },
    },
    '/reports/maintenance': {
      get: {
        tags: ['Reports'],
        summary: 'Work order and downtime totals',
        responses: { '200': { description: 'Maintenance report' } },
      },
    },
    '/reports/inventory': {
      get: {
        tags: ['Reports'],
        summary: 'Inventory totals and low-stock items',
        responses: { '200': { description: 'Inventory report' } },
      },
    },
    '/reports/safety': {
      get: {
        tags: ['Reports'],
        summary: 'Safety incident and permit totals',
        responses: { '200': { description: 'Safety report' } },
      },
    },
    '/reports/attendance': {
      get: {
        tags: ['Reports'],
        summary: 'Attendance totals by status',
        responses: { '200': { description: 'Attendance report' } },
      },
    },
  },
} as const;
