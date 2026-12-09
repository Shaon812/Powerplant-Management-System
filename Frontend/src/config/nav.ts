import type { LucideIcon } from "lucide-react";
import {
  Activity,
  AlertTriangle,
  Archive,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Cog,
  Factory,
  FileText,
  Gauge,
  HardHat,
  Layers,
  LayoutDashboard,
  ListChecks,
  PackageCheck,
  PackageMinus,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
  Warehouse,
  Wrench,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
      { label: "Reports", href: "/reports", icon: BarChart3, permission: "report:read" },
    ],
  },
  {
    label: "Assets",
    items: [
      { label: "Plants", href: "/assets/plants", icon: Factory, permission: "plant:read" },
      { label: "Units", href: "/assets/units", icon: Gauge, permission: "unit:read" },
      { label: "Equipment", href: "/assets/equipment", icon: Cog, permission: "equipment:read" },
      {
        label: "Categories",
        href: "/assets/equipment-categories",
        icon: Layers,
        permission: "equipment_category:read",
      },
      {
        label: "Departments",
        href: "/assets/departments",
        icon: Building2,
        permission: "department:read",
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        label: "Shift definitions",
        href: "/operations/shift-definitions",
        icon: CalendarClock,
        permission: "shift:read",
      },
      {
        label: "Shift assignments",
        href: "/operations/shift-assignments",
        icon: Users,
        permission: "shift:read",
      },
      { label: "Shift logs", href: "/operations/shift-logs", icon: ClipboardList, permission: "shift:read" },
      { label: "Generation", href: "/operations/generation", icon: Activity, permission: "generation:read" },
      { label: "Outages", href: "/operations/outages", icon: AlertTriangle, permission: "outage:read" },
      {
        label: "Operational events",
        href: "/operations/events",
        icon: ListChecks,
        permission: "operation:read",
      },
      {
        label: "Unit status",
        href: "/operations/unit-status",
        icon: Gauge,
        permission: "unit:read",
      },
    ],
  },
  {
    label: "Maintenance",
    items: [
      { label: "Work orders", href: "/maintenance/work-orders", icon: Wrench, permission: "work_order:read" },
      {
        label: "Maintenance plans",
        href: "/maintenance/plans",
        icon: ClipboardCheck,
        permission: "maintenance_plan:read",
      },
      {
        label: "Equipment failures",
        href: "/maintenance/failures",
        icon: AlertTriangle,
        permission: "equipment:read",
      },
      { label: "Inspections", href: "/maintenance/inspections", icon: BadgeCheck, permission: "equipment:read" },
    ],
  },
  {
    label: "Inventory",
    items: [
      { label: "Warehouses", href: "/inventory/warehouses", icon: Warehouse, permission: "inventory:read" },
      { label: "Items", href: "/inventory/items", icon: Boxes, permission: "inventory:read" },
      { label: "Stock", href: "/inventory/stock", icon: Archive, permission: "inventory:read" },
      {
        label: "Transactions",
        href: "/inventory/transactions",
        icon: Receipt,
        permission: "inventory:read",
      },
      {
        label: "Reservations",
        href: "/inventory/reservations",
        icon: BookOpen,
        permission: "inventory:read",
      },
      {
        label: "Goods receipts",
        href: "/inventory/goods-receipts",
        icon: PackageCheck,
        permission: "inventory:read",
      },
      {
        label: "Goods issues",
        href: "/inventory/goods-issues",
        icon: PackageMinus,
        permission: "inventory:read",
      },
    ],
  },
  {
    label: "Procurement",
    items: [
      { label: "Suppliers", href: "/procurement/suppliers", icon: Truck, permission: "supplier:read" },
      {
        label: "Requisitions",
        href: "/procurement/requisitions",
        icon: ClipboardList,
        permission: "procurement:read",
      },
      {
        label: "Purchase orders",
        href: "/procurement/purchase-orders",
        icon: ShoppingCart,
        permission: "procurement:read",
      },
    ],
  },
  {
    label: "Safety",
    items: [
      { label: "Incidents", href: "/safety/incidents", icon: ShieldAlert, permission: "safety:read" },
      { label: "Hazards", href: "/safety/hazards", icon: AlertTriangle, permission: "safety:read" },
      {
        label: "Risk assessments",
        href: "/safety/risk-assessments",
        icon: ShieldCheck,
        permission: "safety:read",
      },
      { label: "Inspections", href: "/safety/inspections", icon: ClipboardCheck, permission: "safety:read" },
      {
        label: "Corrective actions",
        href: "/safety/corrective-actions",
        icon: ListChecks,
        permission: "safety:read",
      },
      { label: "Permits to work", href: "/safety/permits", icon: HardHat, permission: "safety:read" },
    ],
  },
  {
    label: "Workforce",
    items: [
      { label: "Employees", href: "/workforce/employees", icon: Users, permission: "employee:read" },
      {
        label: "Attendance",
        href: "/workforce/attendance",
        icon: CalendarClock,
        permission: "attendance:read",
      },
      {
        label: "Leave requests",
        href: "/workforce/leave-requests",
        icon: CalendarClock,
        permission: "attendance:read",
      },
      {
        label: "Training",
        href: "/workforce/training",
        icon: BookOpen,
        permission: "employee:read",
      },
      {
        label: "Certifications",
        href: "/workforce/certifications",
        icon: BadgeCheck,
        permission: "employee:read",
      },
      { label: "Skills", href: "/workforce/skills", icon: Layers, permission: "employee:read" },
    ],
  },
  {
    label: "Documents",
    items: [
      { label: "Documents", href: "/documents", icon: FileText, permission: "document:read" },
      {
        label: "Categories",
        href: "/documents/categories",
        icon: Layers,
        permission: "document:read",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users", href: "/admin/users", icon: UserCog, permission: "user:read" },
      { label: "Roles & permissions", href: "/admin/roles", icon: ShieldCheck, permission: "role:read" },
      { label: "Settings", href: "/admin/settings", icon: Cog, permission: "settings:read" },
      { label: "Workflows", href: "/admin/workflows", icon: ListChecks, permission: "workflow:read" },
      { label: "Audit log", href: "/admin/audit-logs", icon: ClipboardList, permission: "audit:read" },
    ],
  },
];
