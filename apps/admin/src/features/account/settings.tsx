import { AccountSettingsCards } from "@daveyplate/better-auth-ui";

import { ContentSection } from "./components/content-section";

export function AccountSettings() {
  return (
    <ContentSection desc="Profile and sign-in email." title="Settings">
      <AccountSettingsCards />
    </ContentSection>
  );
}
