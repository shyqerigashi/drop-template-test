import { AuthView } from "@daveyplate/better-auth-ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/forgot-password")({
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <AuthView
      callbackURL={import.meta.env.BASE_URL}
      pathname="/auth/forgot-password"
      redirectTo={import.meta.env.BASE_URL}
    />
  );
}
