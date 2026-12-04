import { PORTAL_NAV, SubNav } from "@/components/portal-nav";

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <>
      <SubNav items={PORTAL_NAV} />
      {children}
    </>
  );
}
