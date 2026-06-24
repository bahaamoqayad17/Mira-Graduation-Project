import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ScrollToTop from "@/components/ui/scroll-to-top";
import { getProfile } from "@/actions/auth-actions";
import RequestAccessModalProvider from "@/components/RequestAccessModalProvider";

export default async function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profileResult = await getProfile();
  const data = "success" in profileResult && profileResult.success
    ? profileResult.data
    : null;

  return (
    <RequestAccessModalProvider>
      <div className="min-h-screen bg-background">
        <Header data={data} />
        <main>{children}</main>
        <Footer />
        <ScrollToTop />
      </div>
    </RequestAccessModalProvider>
  );
}
