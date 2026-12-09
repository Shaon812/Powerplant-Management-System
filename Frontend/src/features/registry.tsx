"use client";

import {
  departmentsConfig,
  equipmentCategoriesConfig,
  equipmentConfig,
  equipmentDetail,
  plantDetail,
  plantsConfig,
  unitsConfig,
} from "./configs/assets";
import {
  generationConfig,
  operationalEventsConfig,
  outagesConfig,
  shiftAssignmentsConfig,
  shiftDefinitionsConfig,
  shiftLogsConfig,
  unitStatusConfig,
} from "./configs/operations";
import {
  failuresConfig,
  inspectionsConfig,
  maintenancePlansConfig,
  workOrderDetail,
  workOrdersConfig,
} from "./configs/maintenance";
import {
  goodsIssuesConfig,
  goodsReceiptsConfig,
  itemsConfig,
  reservationsConfig,
  stockConfig,
  transactionsConfig,
  warehousesConfig,
} from "./configs/inventory";
import {
  purchaseOrderDetail,
  purchaseOrdersConfig,
  requisitionDetail,
  requisitionsConfig,
  supplierDetail,
  suppliersConfig,
} from "./configs/procurement";
import {
  attendanceConfig,
  certificationsConfig,
  employeeDetail,
  employeesConfig,
  leaveRequestsConfig,
  skillsConfig,
  trainingConfig,
} from "./configs/workforce";
import {
  correctiveActionsConfig,
  hazardDetail,
  hazardsConfig,
  incidentDetail,
  incidentsConfig,
  permitDetail,
  permitsConfig,
  riskAssessmentsConfig,
  safetyInspectionsConfig,
} from "./configs/safety";
import { documentCategoriesConfig, documentDetail, documentsConfig } from "./configs/documents";
import { auditLogsConfig, userDetail, usersConfig } from "./configs/admin";
import type { DetailConfig, ResourceConfig } from "./types";

export const RESOURCE_CONFIGS: Record<string, ResourceConfig> = {
  [plantsConfig.id]: plantsConfig,
  [unitsConfig.id]: unitsConfig,
  [equipmentConfig.id]: equipmentConfig,
  [equipmentCategoriesConfig.id]: equipmentCategoriesConfig,
  [departmentsConfig.id]: departmentsConfig,

  [shiftDefinitionsConfig.id]: shiftDefinitionsConfig,
  [shiftAssignmentsConfig.id]: shiftAssignmentsConfig,
  [shiftLogsConfig.id]: shiftLogsConfig,
  [generationConfig.id]: generationConfig,
  [outagesConfig.id]: outagesConfig,
  [operationalEventsConfig.id]: operationalEventsConfig,
  [unitStatusConfig.id]: unitStatusConfig,

  [workOrdersConfig.id]: workOrdersConfig,
  [maintenancePlansConfig.id]: maintenancePlansConfig,
  [failuresConfig.id]: failuresConfig,
  [inspectionsConfig.id]: inspectionsConfig,

  [warehousesConfig.id]: warehousesConfig,
  [itemsConfig.id]: itemsConfig,
  [stockConfig.id]: stockConfig,
  [transactionsConfig.id]: transactionsConfig,
  [reservationsConfig.id]: reservationsConfig,
  [goodsReceiptsConfig.id]: goodsReceiptsConfig,
  [goodsIssuesConfig.id]: goodsIssuesConfig,

  [suppliersConfig.id]: suppliersConfig,
  [requisitionsConfig.id]: requisitionsConfig,
  [purchaseOrdersConfig.id]: purchaseOrdersConfig,

  [employeesConfig.id]: employeesConfig,
  [attendanceConfig.id]: attendanceConfig,
  [leaveRequestsConfig.id]: leaveRequestsConfig,
  [trainingConfig.id]: trainingConfig,
  [certificationsConfig.id]: certificationsConfig,
  [skillsConfig.id]: skillsConfig,

  [incidentsConfig.id]: incidentsConfig,
  [hazardsConfig.id]: hazardsConfig,
  [riskAssessmentsConfig.id]: riskAssessmentsConfig,
  [safetyInspectionsConfig.id]: safetyInspectionsConfig,
  [correctiveActionsConfig.id]: correctiveActionsConfig,
  [permitsConfig.id]: permitsConfig,

  [documentsConfig.id]: documentsConfig,
  [documentCategoriesConfig.id]: documentCategoriesConfig,

  [usersConfig.id]: usersConfig,
  [auditLogsConfig.id]: auditLogsConfig,
};

export const DETAIL_CONFIGS: Record<string, DetailConfig> = {
  [plantDetail.id]: plantDetail,
  [equipmentDetail.id]: equipmentDetail,
  [workOrderDetail.id]: workOrderDetail,
  [supplierDetail.id]: supplierDetail,
  [requisitionDetail.id]: requisitionDetail,
  [purchaseOrderDetail.id]: purchaseOrderDetail,
  [employeeDetail.id]: employeeDetail,
  [incidentDetail.id]: incidentDetail,
  [hazardDetail.id]: hazardDetail,
  [permitDetail.id]: permitDetail,
  [documentDetail.id]: documentDetail,
  [userDetail.id]: userDetail,
};

export function getResourceConfig(id: string): ResourceConfig {
  const config = RESOURCE_CONFIGS[id];
  if (!config) throw new Error(`Unknown resource config: ${id}`);
  return config;
}

export function getDetailConfig(id: string): DetailConfig {
  const config = DETAIL_CONFIGS[id];
  if (!config) throw new Error(`Unknown detail config: ${id}`);
  return config;
}
