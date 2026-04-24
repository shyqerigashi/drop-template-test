import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { customSession, jwt, magicLink } from "better-auth/plugins";

import { getConfig } from "~/common/config";
import { type Db } from "~/common/database/db";
import type { EmailService } from "~/common/email/email.service";
import { uuid62 } from "~/common/utils/uuid";
import {
  staffAccountsTable,
  staffJwksTable,
  staffSessionsTable,
  staffTable,
  staffVerificationsTable,
} from "~/modules/staff/persistors/staff.drizzle";

import { StaffConfigSchema } from "../staff.config";

import { computeStaffAcl } from "./staff-acl";
import {
  staffAuthEmailVerificationEmailTemplate,
  staffAuthMagicLinkEmailTemplate,
  staffAuthPasswordResetEmailTemplate,
} from "./staff-better-auth.email-templates";

export function createStaffAuth(
  db: Db,
  emailService: EmailService,
  options: {
    callbackURL: string;
    basePath: string;
    baseURL: string;
    trustedOrigins: string[];
  },
  { staff: { secret, google, issuer, signUpDomain, signUpRoles } } = getConfig(StaffConfigSchema)
) {
  const disableSignUp = !signUpDomain;
  const defaultSignUpRoles = signUpRoles ?? [];

  return betterAuth({
    advanced: {
      database: {
        generateId: () => uuid62(),
      },
    },
    ...(signUpDomain
      ? {
          databaseHooks: {
            user: {
              create: {
                before: async (user) => {
                  const email = typeof user.email === "string" ? user.email : "";
                  const allowedDomain = signUpDomain.trim().toLowerCase().replace(/^@/, "");
                  const at = email.lastIndexOf("@");
                  if (
                    !allowedDomain ||
                    at === -1 ||
                    email.slice(at + 1).toLowerCase() !== allowedDomain
                  ) {
                    return false;
                  }
                  return {
                    data: {
                      roles: defaultSignUpRoles,
                    },
                  };
                },
              },
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        roles: {
          type: "string[]",
        },
      },
    },
    basePath: options.basePath,
    baseURL: options.baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: staffTable,
        session: staffSessionsTable,
        account: staffAccountsTable,
        verification: staffVerificationsTable,
        jwks: staffJwksTable,
      },
      transaction: true,
      debugLogs: false,
    }),
    callbackURL: options.callbackURL,
    emailAndPassword: {
      disableSignUp,
      enabled: true,
      requireEmailVerification: true,
      sendResetPassword: async ({ token, url, user }) => {
        await emailService.sendTemplate({
          data: {
            email: user.email,
            name: user.name,
            resetUrl: url,
            token,
          },
          template: staffAuthPasswordResetEmailTemplate,
          to: user.email,
        });
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url, token }) => {
        await emailService.sendTemplate({
          data: {
            email: user.email,
            name: user.name,
            verificationUrl: url,
            token,
          },
          template: staffAuthEmailVerificationEmailTemplate,
          to: user.email,
        });
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer,
          audience: issuer,
        },
      }),
      customSession(async ({ session, user }) => ({
        acl: computeStaffAcl({
          roles: (user as unknown as { roles: string[] }).roles,
          staffId: user.id,
        }),
        session,
        user,
      })),
      magicLink({
        allowedAttempts: 3,
        disableSignUp,
        expiresIn: 60 * 60 * 24 * 7,
        sendMagicLink: async ({ email, token, url }) => {
          await emailService.sendTemplate({
            data: {
              email,
              magicLinkUrl: url,
              token,
            },
            template: staffAuthMagicLinkEmailTemplate,
            to: email,
          });
        },
      }),
    ],
    secret,
    socialProviders: google.enabled
      ? {
          google: {
            clientId: google.clientId,
            clientSecret: google.clientSecret,
            disableImplicitSignUp: false,
            disableSignUp,
          },
        }
      : undefined,
    trustedOrigins: options.trustedOrigins,
  });
}

export type StaffBetterAuth = ReturnType<typeof createStaffAuth>;
