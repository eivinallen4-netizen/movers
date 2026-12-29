import Link from "next/link";
import { PageTitle, btnMain } from "@/components/crm/ui";

export default function CustomerNotFound() {
  return (
    <>
      <PageTitle sub="The link may be old or cut short.">We couldn&apos;t find that customer</PageTitle>
      <Link href="/admin/customers" className={btnMain}>
        See all customers
      </Link>
    </>
  );
}
