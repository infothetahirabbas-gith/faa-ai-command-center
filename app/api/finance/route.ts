import { collectionHandlers } from "@/lib/server/services";
export const dynamic = "force-dynamic";
const handlers = collectionHandlers("finance");
export const GET = handlers.GET;
export const POST = handlers.POST;
