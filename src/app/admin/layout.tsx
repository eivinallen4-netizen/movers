import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Customers", template: "%s | Office" },
  description: "Private office area.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-dvh bg-[#f4f6f8] text-base text-ink">{children}</div>;
}
