import { getServerProfile } from "@/lib/auth/server-profile";
import Client from "./client";

export default async function Dashboard() {
  const result = await getServerProfile();

  if (!result.success) {
    return (
      <div className="p-6">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <p className="text-destructive">{result.error}</p>
        </div>
      </div>
    );
  }

  return <Client data={result.data} />;
}
