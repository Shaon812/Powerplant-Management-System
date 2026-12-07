import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.ts';
import { authorize } from '../../middleware/authorize.ts';
import { csrfProtection } from '../../middleware/csrf.ts';
import { validate } from '../../middleware/validate.ts';
import * as controller from './workforce.controller.ts';
import {
  addEmployeeSkillSchema,
  createAttendanceSchema,
  createCertificationSchema,
  createEmployeeSchema,
  createLeaveRequestSchema,
  createSkillSchema,
  createTrainingSchema,
  decideLeaveRequestSchema,
  listAttendanceQuerySchema,
  listCertificationsQuerySchema,
  listEmployeesQuerySchema,
  listLeaveRequestsQuerySchema,
  listSkillsQuerySchema,
  listTrainingQuerySchema,
  updateAttendanceSchema,
  updateCertificationSchema,
  updateEmployeeSchema,
  updateTrainingSchema,
  workforceIdParamSchema,
} from './workforce.validation.ts';

export const workforceRoutes = Router();

workforceRoutes.use(authenticate);

// Employees -----------------------------------------------------------------
workforceRoutes.get(
  '/employees',
  authorize('employee:read'),
  validate(listEmployeesQuerySchema, 'query'),
  controller.listEmployees,
);
workforceRoutes.post(
  '/employees',
  authorize('employee:create'),
  csrfProtection,
  validate(createEmployeeSchema),
  controller.createEmployee,
);
workforceRoutes.get(
  '/employees/:id',
  authorize('employee:read'),
  validate(workforceIdParamSchema, 'params'),
  controller.getEmployee,
);
workforceRoutes.patch(
  '/employees/:id',
  authorize('employee:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  validate(updateEmployeeSchema),
  controller.updateEmployee,
);
workforceRoutes.delete(
  '/employees/:id',
  authorize('employee:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  controller.archiveEmployee,
);
workforceRoutes.post(
  '/employees/:id/skills',
  authorize('employee:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  validate(addEmployeeSkillSchema),
  controller.addEmployeeSkill,
);

// Skills --------------------------------------------------------------------
workforceRoutes.get(
  '/skills',
  authorize('employee:read'),
  validate(listSkillsQuerySchema, 'query'),
  controller.listSkills,
);
workforceRoutes.post(
  '/skills',
  authorize('employee:update'),
  csrfProtection,
  validate(createSkillSchema),
  controller.createSkill,
);

// Attendance ----------------------------------------------------------------
workforceRoutes.get(
  '/attendance',
  authorize('attendance:read'),
  validate(listAttendanceQuerySchema, 'query'),
  controller.listAttendance,
);
workforceRoutes.post(
  '/attendance',
  authorize('attendance:create'),
  csrfProtection,
  validate(createAttendanceSchema),
  controller.createAttendance,
);
workforceRoutes.patch(
  '/attendance/:id',
  authorize('attendance:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  validate(updateAttendanceSchema),
  controller.updateAttendance,
);

// Leave requests ------------------------------------------------------------
workforceRoutes.get(
  '/leave-requests',
  authorize('attendance:read'),
  validate(listLeaveRequestsQuerySchema, 'query'),
  controller.listLeaveRequests,
);
workforceRoutes.post(
  '/leave-requests',
  authorize('attendance:create'),
  csrfProtection,
  validate(createLeaveRequestSchema),
  controller.createLeaveRequest,
);
workforceRoutes.post(
  '/leave-requests/:id/decision',
  authorize('attendance:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  validate(decideLeaveRequestSchema),
  controller.decideLeaveRequest,
);

// Training ------------------------------------------------------------------
workforceRoutes.get(
  '/training-records',
  authorize('employee:read'),
  validate(listTrainingQuerySchema, 'query'),
  controller.listTraining,
);
workforceRoutes.post(
  '/training-records',
  authorize('employee:update'),
  csrfProtection,
  validate(createTrainingSchema),
  controller.createTraining,
);
workforceRoutes.patch(
  '/training-records/:id',
  authorize('employee:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  validate(updateTrainingSchema),
  controller.updateTraining,
);

// Certifications ------------------------------------------------------------
workforceRoutes.get(
  '/certifications',
  authorize('employee:read'),
  validate(listCertificationsQuerySchema, 'query'),
  controller.listCertifications,
);
workforceRoutes.post(
  '/certifications',
  authorize('employee:update'),
  csrfProtection,
  validate(createCertificationSchema),
  controller.createCertification,
);
workforceRoutes.patch(
  '/certifications/:id',
  authorize('employee:update'),
  csrfProtection,
  validate(workforceIdParamSchema, 'params'),
  validate(updateCertificationSchema),
  controller.updateCertification,
);
