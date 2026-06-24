import { getSetupMiraStatus } from "@/actions/setup-mira-actions";
import SetupMiraClient from "./client";

export default async function SetupMiraPage() {
  const setupStatusResult = await getSetupMiraStatus();

  return (
    <SetupMiraClient
      initialSetupStatus={
        "error" in setupStatusResult ? null : setupStatusResult.data
      }
    />
  );
}
