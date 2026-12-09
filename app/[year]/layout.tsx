import { notFound } from "next/navigation";
import type { ReactNode } from "react";

export default async function YearLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ year: string }>;
}) {
  const { year } = await params;
  if (!/^\d{4}$/.test(year)) notFound();
  return children;
}
