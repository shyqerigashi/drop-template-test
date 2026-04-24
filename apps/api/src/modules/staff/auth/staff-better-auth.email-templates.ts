import { z } from "zod";

import { registerEmailTemplate } from "~/common/email/email-registry";

/** Magic link sign-in (Better Auth `magicLink` on staff auth). */
export const staffAuthMagicLinkEmailTemplate = registerEmailTemplate({
  id: "staff.auth.magic_link",
  title: "Staff — magic link",
  description: "Passwordless sign-in link for the operator console (Better Auth magic-link).",
  sendMode: "mjml",
  adminPreviewPayload: {
    email: "staff.preview@example.com",
    magicLinkUrl: "https://admin.example.com/preview/sign-in?token=preview-staff-magic",
    token: "preview-staff-magic",
  },
  inputSchema: z.object({
    email: z.string().email(),
    magicLinkUrl: z.string().min(1),
    token: z.string().min(1),
  }),
  subjectTemplate: "Your staff sign-in link",
  mjml: `<mjml>
  <mj-head>
    <mj-attributes>
      <mj-text font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="16px" line-height="1.5" color="#1e293b" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#fff">
    <mj-section padding="32px 16px 8px">
      <mj-column>
        <mj-text font-size="22px" font-weight="700">Operator console</mj-text>
        <mj-text padding-top="8px">Use the button below to sign in as <strong><%= it.email %></strong>. This link expires soon.</mj-text>
      </mj-column>
    </mj-section>
    <mj-section padding="8px 16px 24px">
      <mj-column>
        <mj-button background-color="#0f172a" border-radius="8px" href="<%= it.magicLinkUrl %>" inner-padding="14px 28px">
          Sign in
        </mj-button>
        <mj-text padding-top="20px" font-size="13px" color="#64748b">
          If the button does not work, paste this URL into your browser:<br />
          <span style="word-break:break-all"><%= it.magicLinkUrl %></span>
        </mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`,
});

/** Password reset (Better Auth `emailAndPassword.sendResetPassword` on staff auth). */
export const staffAuthPasswordResetEmailTemplate = registerEmailTemplate({
  id: "staff.auth.password_reset",
  title: "Staff — password reset",
  description: "Reset link for the operator console forgot-password flow.",
  sendMode: "mjml",
  adminPreviewPayload: {
    email: "staff.preview@example.com",
    name: "Preview Staff",
    resetUrl: "https://admin.example.com/preview/reset?token=preview-staff-reset",
    token: "preview-staff-reset",
  },
  inputSchema: z.object({
    email: z.email(),
    name: z.string().optional(),
    resetUrl: z.string().min(1),
    token: z.string().min(1),
  }),
  subjectTemplate: "Reset your staff password",
  mjml: `<mjml>
  <mj-head>
    <mj-attributes>
      <mj-text font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="16px" line-height="1.5" color="#1e293b" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#fff">
    <mj-section padding="32px 16px 8px">
      <mj-column>
        <mj-text font-size="22px" font-weight="700">Password reset</mj-text>
        <mj-text padding-top="8px">
          <% if (it.name && it.name.length) { %>
          Hi <%= it.name %>,
          <% } else { %>
          Hello,
          <% } %>
        </mj-text>
        <mj-text padding-top="4px">We received a request to reset the password for <strong><%= it.email %></strong>. Use the button below to choose a new password.</mj-text>
      </mj-column>
    </mj-section>
    <mj-section padding="8px 16px 24px">
      <mj-column>
        <mj-button background-color="#2563eb" border-radius="8px" href="<%= it.resetUrl %>" inner-padding="14px 28px">
          Reset password
        </mj-button>
        <mj-text padding-top="20px" font-size="13px" color="#64748b">
          If you did not request this, you can ignore this email. If the button does not work, paste this URL into your browser:<br />
          <span style="word-break:break-all"><%= it.resetUrl %></span>
        </mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`,
});

/** Email verification (Better Auth `sendVerificationEmail` on staff auth). */
export const staffAuthEmailVerificationEmailTemplate = registerEmailTemplate({
  id: "staff.auth.email_verification",
  title: "Staff — email verification",
  description: "Email verification link for the operator console auth flow.",
  sendMode: "mjml",
  adminPreviewPayload: {
    email: "staff.preview@example.com",
    name: "Preview Staff",
    verificationUrl: "https://admin.example.com/preview/verify?token=preview-staff-verify",
    token: "preview-staff-verify",
  },
  inputSchema: z.object({
    email: z.email(),
    name: z.string().optional(),
    verificationUrl: z.string().min(1),
    token: z.string().min(1),
  }),
  subjectTemplate: "Verify your staff email",
  mjml: `<mjml>
  <mj-head>
    <mj-attributes>
      <mj-text font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="16px" line-height="1.5" color="#1e293b" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="#fff">
    <mj-section padding="32px 16px 8px">
      <mj-column>
        <mj-text font-size="22px" font-weight="700">Verify email</mj-text>
        <mj-text padding-top="8px">
          <% if (it.name && it.name.length) { %>
          Hi <%= it.name %>,
          <% } else { %>
          Hello,
          <% } %>
        </mj-text>
        <mj-text padding-top="4px">Use the button below to verify <strong><%= it.email %></strong> before signing in.</mj-text>
      </mj-column>
    </mj-section>
    <mj-section padding="8px 16px 24px">
      <mj-column>
        <mj-button background-color="#0f172a" border-radius="8px" href="<%= it.verificationUrl %>" inner-padding="14px 28px">
          Verify email
        </mj-button>
        <mj-text padding-top="20px" font-size="13px" color="#64748b">
          If you did not request this, you can ignore this email. If the button does not work, paste this URL into your browser:<br />
          <span style="word-break:break-all"><%= it.verificationUrl %></span>
        </mj-text>
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`,
});
