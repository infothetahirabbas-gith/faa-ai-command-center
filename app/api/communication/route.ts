import { collectionHandlers } from "@/lib/server/services";
export const dynamic = "force-dynamic";
const handlers = collectionHandlers("communication");
export const GET = handlers.GET;
export const POST = handlers.POST;
