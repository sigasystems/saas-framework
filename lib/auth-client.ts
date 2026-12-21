import { stripeClient } from "@better-auth/stripe/client";
import { adminClient, organizationClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { adminAccessControl, adminRoles } from "@/lib/auth/admin-permissions";
import { ac, roles } from "@/lib/auth/permissions";

export const authClient = createAuthClient({
  ...(process.env.NEXT_PUBLIC_APP_URL ? { baseURL: process.env.NEXT_PUBLIC_APP_URL } : {}),
  plugins: [
    adminClient({
      ac: adminAccessControl,
      roles: adminRoles,
    }),
    organizationClient({
      ac,
      roles,
      dynamicAccessControl: {
        enabled: true,
      },
    }),
    stripeClient({
      subscription: true,
    }),
  ],
});
