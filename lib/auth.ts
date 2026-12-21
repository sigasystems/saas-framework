import { stripe } from "@better-auth/stripe";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, organization } from "better-auth/plugins";
import Stripe from "stripe";

import { logAudit } from "@/lib/audit";
import { ADMIN_ROLE_KEYS, adminAccessControl, adminRoles } from "@/lib/auth/admin-permissions";
import { ac, roles } from "@/lib/auth/permissions";
import { getStripePlans, isStripeConfigured } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { sendAuthEmail } from "@/lib/email";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

const env = getEnv();
const adminUserIds = (env.ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);
const appBaseUrl = (
  env.BETTER_AUTH_URL ??
  env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000"
).replace(/\/+$/, "");

const socialProviders = {
  ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID,
          clientSecret: env.GOOGLE_CLIENT_SECRET,
        },
      }
    : {}),
  ...(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
    ? {
        github: {
          clientId: env.GITHUB_CLIENT_ID,
          clientSecret: env.GITHUB_CLIENT_SECRET,
        },
      }
    : {}),
};

const AUDITED_PATH_PREFIXES = [
  "/sign-in",
  "/sign-up",
  "/sign-out",
  "/reset-password",
  "/organization/",
  "/admin/",
];

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  logger: {
    level: env.NODE_ENV === "production" ? "warn" : "debug",
    log(level, message, ...args) {
      logger[level]({ source: "better-auth", args }, message);
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (!AUDITED_PATH_PREFIXES.some((prefix) => ctx.path.startsWith(prefix))) {
        return;
      }
      if (ctx.context.returned instanceof Error) {
        return;
      }

      const session = ctx.context.session ?? ctx.context.newSession;
      const body = (ctx.body ?? {}) as Record<string, unknown>;
      const targetId =
        typeof body.userId === "string"
          ? body.userId
          : typeof body.roleName === "string"
            ? body.roleName
            : typeof body.invitationId === "string"
              ? body.invitationId
              : null;

      await logAudit({
        actorId: session?.user?.id ?? null,
        actorEmail: session?.user?.email ?? (typeof body.email === "string" ? body.email : null),
        organizationId:
          (session?.session as { activeOrganizationId?: string | null } | undefined)
            ?.activeOrganizationId ??
          (typeof body.organizationId === "string" ? body.organizationId : null),
        action: ctx.path.replace(/^\//, "").replaceAll("/", "."),
        targetId,
        ipAddress:
          ctx.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          ctx.headers?.get("x-real-ip") ??
          null,
        userAgent: ctx.headers?.get("user-agent") ?? null,
      });
    }),
  },
  secret: env.BETTER_AUTH_SECRET,
  baseURL: appBaseUrl,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    async sendResetPassword({ user, url }) {
      await sendAuthEmail({
        to: user.email,
        subject: "Reset your Veloce password",
        preheader: "Use this secure link to choose a new password for your account.",
        badge: "Password Reset",
        greeting: `Hi ${user.name || "there"},`,
        heading: "Reset your password",
        description:
          "We received a request to reset the password for your account. Click the button below to set a new password.",
        actionLabel: "Reset Password",
        url,
        securityNote:
          "This reset link expires soon. If you didn't request a password reset, you can safely ignore this email.",
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      await sendAuthEmail({
        to: user.email,
        subject: "Verify your Veloce email address",
        preheader: "Confirm your email address to activate your workspace.",
        badge: "Verify Email",
        greeting: `Hi ${user.name || "there"},`,
        heading: "Verify your email address",
        description:
          "Thanks for signing up! Please confirm your email address so you can access your workspace and receive security notifications.",
        actionLabel: "Verify Email",
        url,
        securityNote: "If you did not create a Veloce account, no further action is needed.",
      });
    },
  },
  ...(Object.keys(socialProviders).length > 0 ? { socialProviders } : {}),
  plugins: [
    admin({
      ac: adminAccessControl,
      roles: adminRoles,
      defaultRole: "user",
      adminRoles: [...ADMIN_ROLE_KEYS],
      ...(adminUserIds.length > 0 ? { adminUserIds } : {}),
    }),
    organization({
      ac,
      roles,
      dynamicAccessControl: {
        enabled: true,
      },
      requireEmailVerificationOnInvitation: true,
      async sendInvitationEmail(data) {
        const inviterName = data.inviter.user.name || data.inviter.user.email;
        const inviteUrl = `${appBaseUrl}/accept-invitation?invitationId=${encodeURIComponent(data.id)}`;

        await sendAuthEmail({
          to: data.email,
          subject: `${inviterName} invited you to join ${data.organization.name}`,
          preheader: `Accept your invitation to join ${data.organization.name} on Veloce.`,
          badge: "Workspace Invite",
          greeting: "Hello,",
          heading: `Join ${data.organization.name}`,
          description: `${inviterName} invited you to collaborate inside the ${data.organization.name} workspace.`,
          details: [
            { label: "Organization", value: data.organization.name },
            { label: "Invited by", value: inviterName },
            { label: "Assigned role", value: data.role },
          ],
          actionLabel: "Accept Invitation",
          url: inviteUrl,
          securityNote:
            "This invitation link will expire in 48 hours. If you weren't expecting this invite, you can ignore or decline it.",
        });
      },
    }),
    ...(isStripeConfigured() && env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET
      ? [
          stripe({
            stripeClient: new Stripe(env.STRIPE_SECRET_KEY),
            stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
            createCustomerOnSignUp: true,
            subscription: {
              enabled: true,
              plans: getStripePlans,
              authorizeReference: async ({ user, referenceId, action }) => {
                if (referenceId === user.id) {
                  return true;
                }

                const member = await prisma.member.findFirst({
                  where: {
                    organizationId: referenceId,
                    userId: user.id,
                  },
                });

                if (!member) {
                  return false;
                }

                if (
                  action === "upgrade-subscription" ||
                  action === "cancel-subscription" ||
                  action === "restore-subscription"
                ) {
                  return member.role === "owner" || member.role === "admin";
                }

                return true;
              },
            },
          }),
        ]
      : []),
    nextCookies(),
  ],
});
