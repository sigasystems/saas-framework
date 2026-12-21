import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { admin, organization } from "better-auth/plugins";

import { ADMIN_ROLE_KEYS, adminAccessControl, adminRoles } from "@/lib/auth/admin-permissions";
import { ac, roles } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db";
import { sendAuthEmail } from "@/lib/email";
import { getEnv } from "@/lib/env";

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

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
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
    nextCookies(),
  ],
});
