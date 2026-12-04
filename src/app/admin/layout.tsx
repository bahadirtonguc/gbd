import { ADMIN_NAV, SubNav } from "@/components/portal-nav";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <SubNav items={ADMIN_NAV} tone="gold" />
      {children}
    </>
  );
}
