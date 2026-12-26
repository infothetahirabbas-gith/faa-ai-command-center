import { describe, expect, it } from "vitest";
import { GET as leadsGet, POST as leadsPost } from "@/app/api/leads/route";
import { GET as healthGet } from "@/app/api/health/route";
import { POST as assistantPost, GET as assistantGet } from "@/app/api/assistant/route";
import { GET as searchGet } from "@/app/api/search/route";
import { GET as integrationsGet } from "@/app/api/integrations/route";

// API tests. No database is connected in tests, so honest not-connected
// responses are the expected behaviour, never invented records.
describe("API honest not-connected behaviour", () => {
  it("leads list states source, freshness and missing sources", async () => {
    const res = leadsGet(new Request("http://test/api/leads/?page=1&pageSize=10"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.status).toBe("not_connected");
    expect(body.data).toEqual([]);
    expect(body.total).toBeNull();
    expect(body.lastSync).toBe("Never");
    expect(body.missingSources.length).toBeGreaterThan(0);
  });
  it("create validates required fields", async () => {
    const res = await leadsPost(new Request("http://test/api/leads/", {
      method: "POST", body: JSON.stringify({ source: "meta" }) }));
    const body = await res.json();
    expect(res.status).toBe(422);
    expect(body.data.errors.fullName).toBeTruthy();
  });
  it("valid create is not persisted without a database and says so", async () => {
    const res = await leadsPost(new Request("http://test/api/leads/", {
      method: "POST", body: JSON.stringify({ fullName: "Test Person", source: "website" }) }));
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.data.persisted).toBe(false);
    expect(body.message).toContain("Nothing was saved");
  });
  it("secrets in payloads are rejected", async () => {
    const res = await leadsPost(new Request("http://test/api/leads/", {
      method: "POST", body: JSON.stringify({ fullName: "A B", source: "x", api_key: "nope" }) }));
    expect(res.status).toBe(422);
  });
  it("health reports app running with integrations not connected", async () => {
    const body = await healthGet().json();
    expect(body.status).toBe("ok");
    expect(body.data.integrations.every((i: {status:string}) => i.status !== "connected")).toBe(true);
  });
  it("integrations endpoint lists retry and reconciliation rules", async () => {
    const body = await integrationsGet().json();
    expect(body.data.integrations.length).toBeGreaterThanOrEqual(10);
    expect(body.data.retryPolicy.maxAttempts).toBe(5);
    expect(body.data.reconciliationRules.length).toBeGreaterThan(0);
  });
  it("assistant command returns report card and audit preview", async () => {
    const res = await assistantPost(new Request("http://test/api/assistant/", {
      method: "POST", body: JSON.stringify({ command: "Aaj ki complete company report do" }) }));
    const body = await res.json();
    expect(body.data.reportCard.recordsAnalyzed).toBeNull();
    expect(body.data.answer).toContain("invent nahi karunga");
    expect(body.data.audit.action).toBe("ai.assistant.command");
  });
  it("assistant rejects empty command and lists governed tools", async () => {
    const bad = await assistantPost(new Request("http://test/api/assistant/", {
      method: "POST", body: JSON.stringify({ command: " " }) }));
    expect(bad.status).toBe(422);
    const tools = await assistantGet().json();
    expect(tools.data.tools.length).toBe(10);
  });
  it("search requires a query and invents no results", async () => {
    expect((await searchGet(new Request("http://test/api/search/"))).status).toBe(422);
    const body = await searchGet(new Request("http://test/api/search/?q=ahmed")).json();
    expect(body.data.results).toEqual([]);
    expect(body.status).toBe("not_connected");
  });
});
