import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../../lib/prisma.ts';

export const employeeInclude = {
  plant: { select: { id: true, code: true, name: true } },
  department: { select: { id: true, code: true, name: true } },
  user: { select: { id: true, email: true, status: true } },
  skills: { include: { skill: true } },
  _count: { select: { attendance: true, certifications: true, trainings: true } },
} satisfies Prisma.EmployeeInclude;

export const attendanceInclude = {
  employee: {
    select: { id: true, employeeNo: true, firstName: true, lastName: true, plantId: true },
  },
} satisfies Prisma.AttendanceRecordInclude;

export const leaveInclude = {
  employee: {
    select: { id: true, employeeNo: true, firstName: true, lastName: true, plantId: true },
  },
} satisfies Prisma.LeaveRequestInclude;

export const trainingInclude = {
  employee: {
    select: { id: true, employeeNo: true, firstName: true, lastName: true, plantId: true },
  },
} satisfies Prisma.TrainingRecordInclude;

export const certificationInclude = {
  employee: {
    select: { id: true, employeeNo: true, firstName: true, lastName: true, plantId: true },
  },
} satisfies Prisma.CertificationInclude;

export function listEmployees(
  where: Prisma.EmployeeWhereInput,
  skip: number,
  take: number,
  orderBy: Prisma.EmployeeOrderByWithRelationInput,
) {
  return prisma.employee.findMany({ where, include: employeeInclude, orderBy, skip, take });
}

export function countEmployees(where: Prisma.EmployeeWhereInput) {
  return prisma.employee.count({ where });
}

export function findEmployee(id: string) {
  return prisma.employee.findFirst({
    where: { id, deletedAt: null },
    include: employeeInclude,
  });
}

export function findEmployeeBasic(id: string) {
  return prisma.employee.findFirst({ where: { id, deletedAt: null } });
}

export function findDepartment(id: string) {
  return prisma.department.findUnique({ where: { id }, select: { id: true, plantId: true } });
}

export function findUser(id: string) {
  return prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, email: true },
  });
}

export function listSkills(where: Prisma.SkillWhereInput) {
  return prisma.skill.findMany({ where, orderBy: { name: 'asc' } });
}

export function findSkill(id: string) {
  return prisma.skill.findUnique({ where: { id } });
}

export function listAttendance(
  where: Prisma.AttendanceRecordWhereInput,
  skip: number,
  take: number,
) {
  return prisma.attendanceRecord.findMany({
    where,
    include: attendanceInclude,
    orderBy: { date: 'desc' },
    skip,
    take,
  });
}

export function countAttendance(where: Prisma.AttendanceRecordWhereInput) {
  return prisma.attendanceRecord.count({ where });
}

export function findAttendance(id: string) {
  return prisma.attendanceRecord.findUnique({ where: { id }, include: attendanceInclude });
}

export function listLeaveRequests(
  where: Prisma.LeaveRequestWhereInput,
  skip: number,
  take: number,
) {
  return prisma.leaveRequest.findMany({
    where,
    include: leaveInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countLeaveRequests(where: Prisma.LeaveRequestWhereInput) {
  return prisma.leaveRequest.count({ where });
}

export function findLeaveRequest(id: string) {
  return prisma.leaveRequest.findUnique({ where: { id }, include: leaveInclude });
}

export function listTraining(where: Prisma.TrainingRecordWhereInput, skip: number, take: number) {
  return prisma.trainingRecord.findMany({
    where,
    include: trainingInclude,
    orderBy: { createdAt: 'desc' },
    skip,
    take,
  });
}

export function countTraining(where: Prisma.TrainingRecordWhereInput) {
  return prisma.trainingRecord.count({ where });
}

export function findTraining(id: string) {
  return prisma.trainingRecord.findUnique({ where: { id }, include: trainingInclude });
}

export function listCertifications(
  where: Prisma.CertificationWhereInput,
  skip: number,
  take: number,
) {
  return prisma.certification.findMany({
    where,
    include: certificationInclude,
    orderBy: { expiresAt: 'asc' },
    skip,
    take,
  });
}

export function countCertifications(where: Prisma.CertificationWhereInput) {
  return prisma.certification.count({ where });
}

export function findCertification(id: string) {
  return prisma.certification.findUnique({ where: { id }, include: certificationInclude });
}
