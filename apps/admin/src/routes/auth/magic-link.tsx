import { AuthView } from "@daveyplate/better-auth-ui";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/magic-link")({
  component: MagicLinkPage,
});

function MagicLinkPage() {
  return (
    <AuthView
      callbackURL={import.meta.env.BASE_URL}
      pathname="/auth/magic-link"
      redirectTo={import.meta.env.BASE_URL}
    />
  );
}
