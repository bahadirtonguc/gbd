import { LatinOnly } from "@/components/latin-only";
import { PORTAL_NAV, SubNav } from "@/components/portal-nav";
import { MobileTabBar } from "@/components/mobile-nav";

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <>
      <SubNav items={PORTAL_NAV} />
      <LatinOnly>{children}</LatinOnly>
      <MobileTabBar />
    </>
  );
}
