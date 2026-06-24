import { getCustomerFeedback, getProviderFeedback } from "@/actions/feedback-actions";
import DashboardFeedbackClient from "./client";

export default async function DashboardFeedbackPage() {
  const [customerResult, providerResult] = await Promise.all([
    getCustomerFeedback(),
    getProviderFeedback(),
  ]);

  return (
    <DashboardFeedbackClient
      customerFeedback={"error" in customerResult ? [] : customerResult.data || []}
      providerFeedback={"error" in providerResult ? [] : providerResult.data || []}
      customerError={"error" in customerResult ? customerResult.error : undefined}
      providerError={"error" in providerResult ? providerResult.error : undefined}
    />
  );
}
