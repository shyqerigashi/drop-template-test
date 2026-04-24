import { AuthView } from "@daveyplate/better-auth-ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/sign-up")({
  component: SignUpPage,
});

function SignUpPage() {
  return (
    <AuthView
      callbackURL={import.meta.env.BASE_URL}
      pathname="/auth/sign-up"
      redirectTo={import.meta.env.BASE_URL}
    />
  );
}
