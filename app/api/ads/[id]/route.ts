import { NextRequest } from "next/server";
import { proxyAds } from "@/lib/adsProxy";

type Context = {
  params: Promise<{ id: string }>;
};

// UPDATE ADVERTISEMENT
export async function PUT(
  request: NextRequest,
  { params }: Context
) {
  const { id } = await params;

  return proxyAds(request, "PUT", id);
}

// DELETE ADVERTISEMENT
export async function DELETE(
  request: NextRequest,
  { params }: Context
) {
  const { id } = await params;

  return proxyAds(request, "DELETE", id);
}