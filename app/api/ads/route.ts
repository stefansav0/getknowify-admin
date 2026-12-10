import { NextRequest } from "next/server";
import { proxyAds } from "@/lib/adsProxy";

// GET ALL ADVERTISEMENTS
export async function GET(request: NextRequest) {
  return proxyAds(request, "GET");
}

// CREATE ADVERTISEMENT
export async function POST(request: NextRequest) {
  return proxyAds(request, "POST");
}