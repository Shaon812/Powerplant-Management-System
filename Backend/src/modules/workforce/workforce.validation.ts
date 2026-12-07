import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.ts';

export const workforceIdParamSchema = z.object({ id: z.string().uuid() });

const dateRange = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

export const employmentStatusEnum = z.enum([
  'ACTIVE',
  'ON_LEAVE',
  'SUSPENDED',
  'RESIGNED',
  'RETIRED',
  'TERMINATED',
]);

export const listEmployeesQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  employmentStatus: employmentStatusEnum.optional(),
  search: z.string().trim().max(200).optional(),
  sort: z.string().trim().max(60).optional(),
});

export const createEmployeeSchema = z.object({
  employeeNo: z.string().trim().min(1).max(40),
  userId: z.string().uuid().optional(),
  plantId: z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  designation: z.string().trim().min(1).max(120),
  qualification: z.string().trim().max(200).optional(),
  email: z.string().trim().email().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
  employmentStatus: employmentStatusEnum.default('ACTIVE'),
  joinedAt: z.coerce.date().optional(),
  shiftTeam: z.string().trim().max(60).optional(),
});

export const updateEmployeeSchema = z
  .object({
    userId: z.string().uuid().nullable().optional(),
    plantId: z.string().uuid().nullable().optional(),
    departmentId: z.string().uuid().nullable().optional(),
    firstName: z.string().trim().min(1).max(100).optional(),
    lastName: z.string().trim().min(1).max(100).optional(),
    designation: z.string().trim().min(1).max(120).optional(),
    qualification: z.string().trim().max(200).nullable().optional(),
    email: z.string().trim().email().max(200).nullable().optional(),
    phone: z.string().trim().max(40).nullable().optional(),
    employmentStatus: employmentStatusEnum.optional(),
    joinedAt: z.coerce.date().nullable().optional(),
    shiftTeam: z.string().trim().max(60).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const listSkillsQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
});

export const createSkillSchema = z.object({
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional(),
});

export const addEmployeeSkillSchema = z.object({
  skillId: z.string().uuid(),
  level: z.number().int().min(1).max(5).default(1),
  certifiedAt: z.coerce.date().optional(),
});

export const attendanceStatusEnum = z.enum([
  'PRESENT',
  'ABSENT',
  'LATE',
  'HALF_DAY',
  'LEAVE',
  'HOLIDAY',
]);

export const listAttendanceQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  employeeId: z.string().uuid().optional(),
  status: attendanceStatusEnum.optional(),
  ...dateRange,
});

export const createAttendanceSchema = z.object({
  employeeId: z.string().uuid(),
  date: z.coerce.date(),
  shiftDefinitionId: z.string().uuid().optional(),
  checkIn: z.coerce.date().optional(),
  checkOut: z.coerce.date().optional(),
  status: attendanceStatusEnum.default('PRESENT'),
  notes: z.string().trim().max(1000).optional(),
});

export const updateAttendanceSchema = z
  .object({
    shiftDefinitionId: z.string().uuid().nullable().optional(),
    checkIn: z.coerce.date().nullable().optional(),
    checkOut: z.coerce.date().nullable().optional(),
    status: attendanceStatusEnum.optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const leaveStatusEnum = z.enum(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']);

export const listLeaveRequestsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  employeeId: z.string().uuid().optional(),
  status: leaveStatusEnum.optional(),
  ...dateRange,
});

export const createLeaveRequestSchema = z.object({
  employeeId: z.string().uuid(),
  type: z.string().trim().min(1).max(80),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  reason: z.string().trim().min(1).max(2000),
});

export const decideLeaveRequestSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']),
});

export const trainingStatusEnum = z.enum([
  'PLANNED',
  'IN_PROGRESS',
  'COMPLETED',
  'EXPIRED',
  'CANCELLED',
]);

export const listTrainingQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  employeeId: z.string().uuid().optional(),
  status: trainingStatusEnum.optional(),
});

export const createTrainingSchema = z.object({
  employeeId: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  provider: z.string().trim().max(200).optional(),
  completedAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date().optional(),
  status: trainingStatusEnum.default('PLANNED'),
});

export const updateTrainingSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    provider: z.string().trim().max(200).nullable().optional(),
    completedAt: z.coerce.date().nullable().optional(),
    expiresAt: z.coerce.date().nullable().optional(),
    status: trainingStatusEnum.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export const certificationStatusEnum = z.enum([
  'VALID',
  'EXPIRING_SOON',
  'EXPIRED',
  'REVOKED',
]);

export const listCertificationsQuerySchema = paginationSchema.extend({
  plantId: z.string().uuid().optional(),
  employeeId: z.string().uuid().optional(),
  status: certificationStatusEnum.optional(),
});

export const createCertificationSchema = z.object({
  employeeId: z.string().uuid(),
  name: z.string().trim().min(1).max(200),
  issuedAt: z.coerce.date(),
  expiresAt: z.coerce.date(),
  status: certificationStatusEnum.default('VALID'),
});

export const updateCertificationSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    issuedAt: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
    status: certificationStatusEnum.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { message: 'At least one field is required' });

export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type AddEmployeeSkillInput = z.infer<typeof addEmployeeSkillSchema>;
export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
export type ListAttendanceQuery = z.infer<typeof listAttendanceQuerySchema>;
export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>;
export type ListLeaveRequestsQuery = z.infer<typeof listLeaveRequestsQuerySchema>;
export type CreateTrainingInput = z.infer<typeof createTrainingSchema>;
export type UpdateTrainingInput = z.infer<typeof updateTrainingSchema>;
export type ListTrainingQuery = z.infer<typeof listTrainingQuerySchema>;
export type CreateCertificationInput = z.infer<typeof createCertificationSchema>;
export type UpdateCertificationInput = z.infer<typeof updateCertificationSchema>;
export type ListCertificationsQuery = z.infer<typeof listCertificationsQuerySchema>;
