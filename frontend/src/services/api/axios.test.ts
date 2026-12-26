import { AxiosError, type AxiosAdapter } from "axios";
import { expect, it, vi } from "vitest";
import { api, configureAuth, setAccessToken } from "./axios";

const adapter: AxiosAdapter = async (config) => {
  const ok = config.headers.Authorization === "Bearer new";
  const response = { data: {}, status: ok ? 200 : 401, statusText: "", headers: {}, config };
  if (!ok) throw new AxiosError("401", undefined, config, null, response);
  return response;
};

it("refreshes once for concurrent 401s and retries both", async () => {
  api.defaults.adapter = adapter;
  const refresh = vi.fn(async () => "new");
  configureAuth({ refresh, onExpired: vi.fn() });
  setAccessToken("old");
  const results = await Promise.all([api.get("/a"), api.get("/b")]);
  expect(results.map((r) => r.status)).toEqual([200, 200]);
  expect(refresh).toHaveBeenCalledTimes(1);
});
