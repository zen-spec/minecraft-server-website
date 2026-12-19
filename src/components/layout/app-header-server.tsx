import { AppHeader } from "@/components/layout/app-header";
import { loadCurrentMemberContext } from "@/features/profiles/queries/profile-queries";

export async function AppHeaderServer() {
  const memberContext = await loadCurrentMemberContext();

  return (
    <AppHeader
      initialUser={memberContext.user}
      initialProfile={memberContext.profile}
    />
  );
}
