import { SecuritySettingsCards } from "@daveyplate/better-auth-ui";

import { ContentSection } from "./components/content-section";

export function AccountSecurity() {
  return (
    <ContentSection desc="Password, linked accounts, and active sessions." title="Security">
      <SecuritySettingsCards />
    </ContentSection>
  );
}
