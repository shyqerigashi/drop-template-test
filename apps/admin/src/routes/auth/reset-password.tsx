import { AuthView } from "@daveyplate/better-auth-ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/reset-password")({
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  return (
    <AuthView
      callbackURL={import.meta.env.BASE_URL}
      pathname="/auth/reset-password"
      redirectTo={import.meta.env.BASE_URL}
    />
  );
}
