import { AuthView } from "@daveyplate/better-auth-ui";
import { createFileRoute, getRouteApi } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/sign-in")({
  component: SignInPage,
});

const route = getRouteApi("/auth/sign-in");

function SignInPage() {
  const { redirect } = route.useSearch();
  return (
    <AuthView
      callbackURL={redirect || import.meta.env.BASE_URL}
      pathname="/auth/sign-in"
      redirectTo={redirect || import.meta.env.BASE_URL}
    />
  );
}
