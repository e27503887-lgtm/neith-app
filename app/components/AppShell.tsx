"use client";

import { usePathname } from "next/navigation";
import Navbar from "../Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import MobileTabBar from "./MobileTabBar";
import PageTransition from "./PageTransition";
import NotificationSystem from "./NotificationSystem";
import BrandSplash from "./BrandSplash";
import InviteConsumer from "./InviteConsumer";
import ComposePostHost from "./ComposePostHost";
import InstallPWAButton from "./InstallPWAButton";

// Global site "chrome"u (header/footer/nav ve markalı yardımcılar) yalnızca
// normal route'larda render eder. /kutlama ve /surpriz izole sürpriz
// route'lardır: marka izolasyonu gereği orada HİÇBİR chrome (nav/footer/tema
// yardımcıları) görünmez ve sayfalar kendi bağımsız görünümlerini kullanır.
const ISOLATED_ROUTES = ["/kutlama", "/surpriz"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isolated = ISOLATED_ROUTES.some((r) => pathname?.startsWith(r));

  if (isolated) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <Sidebar />
      <div className="lg:ml-16 flex min-h-screen flex-col">
        <div className="flex-1">
          <PageTransition>{children}</PageTransition>
        </div>
        <Footer />
      </div>
      <NotificationSystem />
      <MobileTabBar />
      <BrandSplash />
      <InviteConsumer />
      <ComposePostHost />
      <InstallPWAButton />
    </>
  );
}
