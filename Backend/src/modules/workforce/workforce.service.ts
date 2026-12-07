import type { Prisma } from '../../generated/prisma/client.ts';
import { recordAudit } from '../../lib/audit.ts';
import type { ServiceContext } from '../../lib/context.ts';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
} from '../../lib/errors.ts';
import { buildPaginationMeta, getPagination, sortField, sortOrder } from '../../lib/pagination.ts';
import { prisma } from '../../lib/prisma.ts';
import { auditMeta } from '../../lib/serialize.ts';
import { allowedPlantIds, assertPlantAccess } from '../../middleware/plant-scope.ts';
import type { AuthUser } from '../../types/auth.ts';
import * as repository from './workforce.repository.ts';
import type {
  AddEmployeeSkillInput,
  CreateAttendanceInput,
  CreateCertificationInput,
  CreateEmployeeInput,
  CreateLeaveRequestInput,
  CreateSkillInput,
  CreateTrainingInput,
  ListAttendanceQuery,
  ListCertificationsQuery,
  ListEmployeesQuery,
  ListLeaveRequestsQuery,
  ListTrainingQuery,
  UpdateAttendanceInput,
  UpdateCertificationInput,
  UpdateEmployeeInput,
  UpdateTrainingInput,
} from './workforce.validation.ts';

const EMPLOYEE_SORTABLE = ['firstName', 'lastName', 'employeeNo', 'designation', 'createdAt'];

function plantScopeForEmployees(actor: AuthUser): Prisma.EmployeeWhereInput {
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { plantId: { in: ids } };
}

async function assertEmployeeAccess(actor: AuthUser, employeeId: string) {
  const employee = await repository.findEmployeeBasic(employeeId);
  if (!employee) throw new NotFoundError('Employee');

  if (employee.plantId) {
    assertPlantAccess(actor, employee.plantId);
  } else if (allowedPlantIds(actor) !== null) {
    throw new NotFoundError('Employee');
  }

  return employee;
}

async function validateEmployeeRelations(input: {
  plantId?: string | null;
  departmentId?: string | null;
  userId?: string | null;
}) {
  if (input.departmentId) {
    const department = await repository.findDepartment(input.departmentId);
    if (!department) {
      throw new UnprocessableEntityError('Department does not exist', {
        departmentId: input.departmentId,
      });
    }
    if (input.plantId && department.plantId && department.plantId !== input.plantId) {
      throw new UnprocessableEntityError('Department belongs to a different plant', {
        departmentId: input.departmentId,
      });
    }
  }

  if (input.userId) {
    const user = await repository.findUser(input.userId);
    if (!user) {
      throw new UnprocessableEntityError('Linked user does not exist', { userId: input.userId });
    }
  }
}

// ---------------------------------------------------------------------------
// Employees
// ---------------------------------------------------------------------------

export async function listEmployees(actor: AuthUser, query: ListEmployeesQuery) {
  const { skip, take, page, limit } = getPagination(query);
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const where: Prisma.EmployeeWhereInput = {
    deletedAt: null,
    ...plantScopeForEmployees(actor),
    ...(query.plantId ? { plantId: query.plantId } : {}),
    ...(query.departmentId ? { departmentId: query.departmentId } : {}),
    ...(query.employmentStatus ? { employmentStatus: query.employmentStatus } : {}),
    ...(query.search
      ? {
          OR: [
            { firstName: { contains: query.search, mode: 'insensitive' } },
            { lastName: { contains: query.search, mode: 'insensitive' } },
            { employeeNo: { contains: query.search, mode: 'insensitive' } },
            { designation: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const field = sortField(query.sort, EMPLOYEE_SORTABLE, 'firstName');
  const direction = sortOrder(query.sort);

  const [items, total] = await Promise.all([
    repository.listEmployees(where, skip, take, { [field]: direction }),
    repository.countEmployees(where),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getEmployee(actor: AuthUser, id: string) {
  const employee = await repository.findEmployee(id);
  if (!employee) throw new NotFoundError('Employee');
  if (employee.plantId) assertPlantAccess(actor, employee.plantId);
  else if (allowedPlantIds(actor) !== null) throw new NotFoundError('Employee');
  return employee;
}

export async function createEmployee(input: CreateEmployeeInput, context: ServiceContext) {
  if (input.plantId) assertPlantAccess(context.actor, input.plantId);
  await validateEmployeeRelations(input);

  try {
    const employee = await prisma.employee.create({
      data: {
        employeeNo: input.employeeNo,
        userId: input.userId ?? null,
        plantId: input.plantId ?? null,
        departmentId: input.departmentId ?? null,
        firstName: input.firstName,
        lastName: input.lastName,
        designation: input.designation,
        qualification: input.qualification ?? null,
        email: input.email ?? null,
        phone: input.phone ?? null,
        employmentStatus: input.employmentStatus,
        joinedAt: input.joinedAt ?? null,
        shiftTeam: input.shiftTeam ?? null,
      },
      include: repository.employeeInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'employee.created',
      entityType: 'Employee',
      entityId: employee.id,
      after: employee,
    });

    return employee;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('An employee with this number or linked user already exists');
    }
    throw error;
  }
}

export async function updateEmployee(
  id: string,
  input: UpdateEmployeeInput,
  context: ServiceContext,
) {
  const existing = await repository.findEmployee(id);
  if (!existing) throw new NotFoundError('Employee');
  if (existing.plantId) assertPlantAccess(context.actor, existing.plantId);
  else if (allowedPlantIds(context.actor) !== null) throw new NotFoundError('Employee');

  if (input.plantId) assertPlantAccess(context.actor, input.plantId);
  await validateEmployeeRelations({
    plantId: input.plantId ?? existing.plantId,
    departmentId: input.departmentId,
    userId: input.userId,
  });

  const employee = await prisma.employee.update({
    where: { id },
    data: {
      ...(input.userId !== undefined ? { userId: input.userId } : {}),
      ...(input.plantId !== undefined ? { plantId: input.plantId } : {}),
      ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.designation !== undefined ? { designation: input.designation } : {}),
      ...(input.qualification !== undefined ? { qualification: input.qualification } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.employmentStatus !== undefined
        ? { employmentStatus: input.employmentStatus }
        : {}),
      ...(input.joinedAt !== undefined ? { joinedAt: input.joinedAt } : {}),
      ...(input.shiftTeam !== undefined ? { shiftTeam: input.shiftTeam } : {}),
    },
    include: repository.employeeInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'employee.updated',
    entityType: 'Employee',
    entityId: id,
    before: existing,
    after: employee,
  });

  return employee;
}

export async function archiveEmployee(id: string, context: ServiceContext): Promise<void> {
  const existing = await repository.findEmployee(id);
  if (!existing) throw new NotFoundError('Employee');
  if (existing.plantId) assertPlantAccess(context.actor, existing.plantId);

  await prisma.$transaction(async (tx) => {
    await tx.employee.update({
      where: { id },
      data: { deletedAt: new Date(), employmentStatus: 'TERMINATED' },
    });
    await tx.auditLog.create({
      data: {
        ...auditMeta(context),
        action: 'employee.archived',
        entityType: 'Employee',
        entityId: id,
      },
    });
  });
}

export async function listSkills(search?: string) {
  return repository.listSkills(
    search ? { OR: [{ code: { contains: search, mode: 'insensitive' } }, { name: { contains: search, mode: 'insensitive' } }] } : {},
  );
}

export async function createSkill(input: CreateSkillInput, context: ServiceContext) {
  try {
    const skill = await prisma.skill.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description ?? null,
      },
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'skill.created',
      entityType: 'Skill',
      entityId: skill.id,
      after: skill,
    });

    return skill;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('A skill with this code already exists');
    }
    throw error;
  }
}

export async function addEmployeeSkill(
  employeeId: string,
  input: AddEmployeeSkillInput,
  context: ServiceContext,
) {
  await assertEmployeeAccess(context.actor, employeeId);
  const skill = await repository.findSkill(input.skillId);
  if (!skill) {
    throw new UnprocessableEntityError('Skill does not exist', { skillId: input.skillId });
  }

  const existing = await prisma.employeeSkill.findUnique({
    where: { employeeId_skillId: { employeeId, skillId: input.skillId } },
  });
  if (existing) throw new ConflictError('Employee already has this skill');

  const record = await prisma.employeeSkill.create({
    data: {
      employeeId,
      skillId: input.skillId,
      level: input.level,
      certifiedAt: input.certifiedAt ?? null,
    },
    include: { skill: true },
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'employee.skill_added',
    entityType: 'EmployeeSkill',
    entityId: record.id,
    after: record,
  });

  return record;
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------

function attendanceScope(actor: AuthUser, plantId?: string): Prisma.AttendanceRecordWhereInput {
  if (plantId) {
    assertPlantAccess(actor, plantId);
    return { employee: { plantId } };
  }
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { employee: { plantId: { in: ids } } };
}

export async function listAttendance(actor: AuthUser, query: ListAttendanceQuery) {
  const { skip, take, page, limit } = getPagination(query);

  const where: Prisma.AttendanceRecordWhereInput = {
    ...attendanceScope(actor, query.plantId),
    ...(query.employeeId ? { employeeId: query.employeeId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          date: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listAttendance(where, skip, take),
    repository.countAttendance(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createAttendance(
  input: CreateAttendanceInput,
  context: ServiceContext,
) {
  await assertEmployeeAccess(context.actor, input.employeeId);

  try {
    const attendance = await prisma.attendanceRecord.create({
      data: {
        employeeId: input.employeeId,
        date: input.date,
        shiftDefinitionId: input.shiftDefinitionId ?? null,
        checkIn: input.checkIn ?? null,
        checkOut: input.checkOut ?? null,
        status: input.status,
        notes: input.notes ?? null,
      },
      include: repository.attendanceInclude,
    });

    await recordAudit({
      ...auditMeta(context),
      action: 'attendance.created',
      entityType: 'AttendanceRecord',
      entityId: attendance.id,
      after: attendance,
    });

    return attendance;
  } catch (error) {
    if ((error as { code?: string }).code === 'P2002') {
      throw new ConflictError('Attendance already recorded for this employee and date');
    }
    throw error;
  }
}

export async function updateAttendance(
  id: string,
  input: UpdateAttendanceInput,
  context: ServiceContext,
) {
  const existing = await repository.findAttendance(id);
  if (!existing) throw new NotFoundError('Attendance record');
  await assertEmployeeAccess(context.actor, existing.employeeId);

  if (input.checkIn && input.checkOut && input.checkOut < input.checkIn) {
    throw new BadRequestError('checkOut must be after checkIn');
  }

  const attendance = await prisma.attendanceRecord.update({
    where: { id },
    data: {
      ...(input.shiftDefinitionId !== undefined ? { shiftDefinitionId: input.shiftDefinitionId } : {}),
      ...(input.checkIn !== undefined ? { checkIn: input.checkIn } : {}),
      ...(input.checkOut !== undefined ? { checkOut: input.checkOut } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    include: repository.attendanceInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'attendance.updated',
    entityType: 'AttendanceRecord',
    entityId: id,
    before: existing,
    after: attendance,
  });

  return attendance;
}

// ---------------------------------------------------------------------------
// Leave requests
// ---------------------------------------------------------------------------

function leaveScope(actor: AuthUser, plantId?: string): Prisma.LeaveRequestWhereInput {
  if (plantId) {
    assertPlantAccess(actor, plantId);
    return { employee: { plantId } };
  }
  const ids = allowedPlantIds(actor);
  return ids === null ? {} : { employee: { plantId: { in: ids } } };
}

export async function listLeaveRequests(actor: AuthUser, query: ListLeaveRequestsQuery) {
  const { skip, take, page, limit } = getPagination(query);

  const where: Prisma.LeaveRequestWhereInput = {
    ...leaveScope(actor, query.plantId),
    ...(query.employeeId ? { employeeId: query.employeeId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.from || query.to
      ? {
          startDate: {
            ...(query.from ? { gte: query.from } : {}),
            ...(query.to ? { lte: query.to } : {}),
          },
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    repository.listLeaveRequests(where, skip, take),
    repository.countLeaveRequests(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createLeaveRequest(
  input: CreateLeaveRequestInput,
  context: ServiceContext,
) {
  await assertEmployeeAccess(context.actor, input.employeeId);
  if (input.endDate < input.startDate) {
    throw new BadRequestError('endDate must be on or after startDate');
  }

  const leave = await prisma.leaveRequest.create({
    data: {
      employeeId: input.employeeId,
      type: input.type,
      startDate: input.startDate,
      endDate: input.endDate,
      reason: input.reason,
    },
    include: repository.leaveInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'leave_request.created',
    entityType: 'LeaveRequest',
    entityId: leave.id,
    after: leave,
  });

  return leave;
}

export async function decideLeaveRequest(
  id: string,
  decision: 'APPROVED' | 'REJECTED' | 'CANCELLED',
  context: ServiceContext,
) {
  const existing = await repository.findLeaveRequest(id);
  if (!existing) throw new NotFoundError('Leave request');
  await assertEmployeeAccess(context.actor, existing.employeeId);

  if (existing.status !== 'PENDING') {
    throw new ConflictError('Only pending leave requests can be decided');
  }

  const leave = await prisma.leaveRequest.update({
    where: { id },
    data: {
      status: decision,
      approvedById: decision === 'APPROVED' ? context.actor.id : null,
    },
    include: repository.leaveInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: `leave_request.${decision.toLowerCase()}`,
    entityType: 'LeaveRequest',
    entityId: id,
  });

  return leave;
}

// ---------------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------------

export async function listTraining(actor: AuthUser, query: ListTrainingQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const ids = allowedPlantIds(actor);

  const where: Prisma.TrainingRecordWhereInput = {
    ...(query.employeeId ? { employeeId: query.employeeId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.plantId
      ? { employee: { plantId: query.plantId } }
      : ids !== null
        ? { employee: { plantId: { in: ids } } }
        : {}),
  };
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const [items, total] = await Promise.all([
    repository.listTraining(where, skip, take),
    repository.countTraining(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createTraining(input: CreateTrainingInput, context: ServiceContext) {
  await assertEmployeeAccess(context.actor, input.employeeId);

  const training = await prisma.trainingRecord.create({
    data: {
      employeeId: input.employeeId,
      title: input.title,
      provider: input.provider ?? null,
      completedAt: input.completedAt ?? null,
      expiresAt: input.expiresAt ?? null,
      status: input.status,
    },
    include: repository.trainingInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'training.created',
    entityType: 'TrainingRecord',
    entityId: training.id,
    after: training,
  });

  return training;
}

export async function updateTraining(
  id: string,
  input: UpdateTrainingInput,
  context: ServiceContext,
) {
  const existing = await repository.findTraining(id);
  if (!existing) throw new NotFoundError('Training record');
  await assertEmployeeAccess(context.actor, existing.employeeId);

  const training = await prisma.trainingRecord.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.provider !== undefined ? { provider: input.provider } : {}),
      ...(input.completedAt !== undefined ? { completedAt: input.completedAt } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: repository.trainingInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'training.updated',
    entityType: 'TrainingRecord',
    entityId: id,
    before: existing,
    after: training,
  });

  return training;
}

// ---------------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------------

export async function listCertifications(actor: AuthUser, query: ListCertificationsQuery) {
  const { skip, take, page, limit } = getPagination(query);
  const ids = allowedPlantIds(actor);

  const where: Prisma.CertificationWhereInput = {
    ...(query.employeeId ? { employeeId: query.employeeId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(query.plantId
      ? { employee: { plantId: query.plantId } }
      : ids !== null
        ? { employee: { plantId: { in: ids } } }
        : {}),
  };
  if (query.plantId) assertPlantAccess(actor, query.plantId);

  const [items, total] = await Promise.all([
    repository.listCertifications(where, skip, take),
    repository.countCertifications(where),
  ]);
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function createCertification(
  input: CreateCertificationInput,
  context: ServiceContext,
) {
  await assertEmployeeAccess(context.actor, input.employeeId);
  if (input.expiresAt < input.issuedAt) {
    throw new BadRequestError('expiresAt must be on or after issuedAt');
  }

  const certification = await prisma.certification.create({
    data: {
      employeeId: input.employeeId,
      name: input.name,
      issuedAt: input.issuedAt,
      expiresAt: input.expiresAt,
      status: input.status,
    },
    include: repository.certificationInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'certification.created',
    entityType: 'Certification',
    entityId: certification.id,
    after: certification,
  });

  return certification;
}

export async function updateCertification(
  id: string,
  input: UpdateCertificationInput,
  context: ServiceContext,
) {
  const existing = await repository.findCertification(id);
  if (!existing) throw new NotFoundError('Certification');
  await assertEmployeeAccess(context.actor, existing.employeeId);

  const certification = await prisma.certification.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.issuedAt !== undefined ? { issuedAt: input.issuedAt } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: repository.certificationInclude,
  });

  await recordAudit({
    ...auditMeta(context),
    action: 'certification.updated',
    entityType: 'Certification',
    entityId: id,
    before: existing,
    after: certification,
  });

  return certification;
}
