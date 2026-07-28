import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ScrollToTop from "@/components/ui/scroll-to-top";
import RequestAccessModalProvider from "@/components/RequestAccessModalProvider";
import { getServerProfile } from "@/lib/auth/server-profile";

export const dynamic = "force-dynamic";

export default async function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profileResult = await getServerProfile();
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
