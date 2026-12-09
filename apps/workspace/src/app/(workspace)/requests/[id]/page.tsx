import { notFound } from "next/navigation";
import { RequestDetailView } from "@/components/requests/request-detail-view";
import { getRequest } from "@/lib/api/requests";

export const metadata = {
  title: "Request",
};

export const dynamic = "force-dynamic";

type RequestDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RequestDetailPage({ params }: RequestDetailPageProps) {
  const { id } = await params;
  const request = await getRequest(id);

  if (!request) notFound();

  return <RequestDetailView request={request} />;
}
