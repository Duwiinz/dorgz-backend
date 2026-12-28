/**
 * src/modules/dashboard/dashboard.types.ts
 *
 * Member dashboard response types.
 */

import type {
  MembershipRole,
  MembershipStatus,
} from "../memberships/membership.types";

export interface DashboardUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  profilePhotoUrl: string | null;
}

export interface DashboardOrganizationSummary {
  id: string;
  name: string;
  organizationCode: string;
  isVerified: boolean;
  membershipNumber: string | null;
  membershipStatus: MembershipStatus;
  role: MembershipRole;
  isExecutive: boolean;
}

export interface DashboardNotificationsSummary {
  unreadCount: number;
}

export interface DashboardAttendanceSummary {
  percentage: number;
  deltaPercent: number;
  attendedCount: number;
  totalSessions: number;
}

export interface DashboardDuesSummary {
  paidMonths: number;
  fiscalYear: number;
  pendingAmount: number;
  currency: string;
  nextDueDate: string | null;
  dueInDays: number | null;
}

export interface DashboardUpcomingMeeting {
  id: string;
  title: string;
  startsAt: string;
  location: string;
  rsvpRequired: boolean;
  userRsvpStatus: "going" | "not_going" | "maybe" | null;
}

export interface DashboardRecentPayment {
  id: string;
  title: string;
  category: "dues" | "donation" | "levy" | "other";
  amount: number;
  currency: string;
  paidAt: string;
}

export interface DashboardData {
  user: DashboardUserSummary;
  activeOrganization: DashboardOrganizationSummary;
  notifications: DashboardNotificationsSummary;
  attendance: DashboardAttendanceSummary;
  duesSummary: DashboardDuesSummary;
  upcomingMeetings: DashboardUpcomingMeeting[];
  recentPayments: DashboardRecentPayment[];
}
