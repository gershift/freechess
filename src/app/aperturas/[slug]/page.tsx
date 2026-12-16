import { notFound } from "next/navigation";
import { findOpening, OPENINGS } from "@/lib/openings/data";
import { OpeningDetail } from "@/components/openings/OpeningDetail";

export function generateStaticParams() {
  return OPENINGS.map((line) => ({ slug: line.id }));
}

export default async function OpeningPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const line = findOpening(slug);
  if (!line) notFound();
  return <OpeningDetail line={line} />;
}
