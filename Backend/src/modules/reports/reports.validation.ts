import { z } from 'zod';

const reportRange = {
  plantId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};

export const reportRangeQuerySchema = z.object({ ...reportRange });

export const generationReportQuerySchema = z.object({
  ...reportRange,
  unitId: z.string().uuid().optional(),
});

export const outageReportQuerySchema = reportRangeQuerySchema;
export const maintenanceReportQuerySchema = reportRangeQuerySchema;
export const inventoryReportQuerySchema = z.object({
  plantId: z.string().uuid().optional(),
  lowStockLimit: z.coerce.number().int().min(1).max(100).default(20),
});
export const safetyReportQuerySchema = reportRangeQuerySchema;
export const attendanceReportQuerySchema = reportRangeQuerySchema;

export type ReportRangeQuery = z.infer<typeof reportRangeQuerySchema>;
export type GenerationReportQuery = z.infer<typeof generationReportQuerySchema>;
export type InventoryReportQuery = z.infer<typeof inventoryReportQuerySchema>;
