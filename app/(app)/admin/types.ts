import type { AuditLogRow } from "@/components/audit-log-table";

export type AdminStats = {
  totalUsers: number;
  totalOwners: number;
  totalOrganizations: number;
  activeSessions: number;
  pendingInvitations: number;
  activeSubscriptions: number;
};

export type AdminOrganizationRow = {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  createdAt: string;
  memberCount: number;
  pendingInvitations: number;
};

export type AdminSubscriptionRow = {
  id: string;
  plan: string;
  referenceId: string;
  ownerLabel: string;
  ownerType: "Organization" | "User" | "Unknown";
  status: string;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  trialEnd: string | null;
  seats: number | null;
  billingInterval: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  role?: string | null;
  banned?: boolean | null;
  banReason?: string | null;
  createdAt: string | Date;
};

export type AdminClientProps = {
  currentUserId: string;
  ownerUserIds: string[];
  stats: AdminStats;
  organizations: AdminOrganizationRow[];
  subscriptions: AdminSubscriptionRow[];
  auditLogs: AuditLogRow[];
};
