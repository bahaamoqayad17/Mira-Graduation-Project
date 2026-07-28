import { getProviderPageData } from "@/lib/provider/server";
import Client from "./client";

export default async function ProviderPerformancePage() {
  const data = await getProviderPageData();
  return <Client data={data} />;
}
