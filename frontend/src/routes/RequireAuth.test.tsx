// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { AuthContext } from "../contexts/AuthContext";
import type { Role, User } from "../types";
import { RequireAuth } from "./RequireAuth";

afterEach(cleanup);
function open(role: Role | null) {
  const user: User | null = role && {
    id: "1",
    name: "A",
    email: "a@b.co",
    role,
    organizationId: "o",
    isActive: true,
    createdAt: "",
  };
  render(
    <AuthContext.Provider value={{ user, status: "ready", login: vi.fn(), signup: vi.fn(), logout: vi.fn() }}>
      <MemoryRouter initialEntries={["/users"]}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/" element={<p>home page</p>} />
          <Route element={<RequireAuth roles={["ADMIN"]} />}>
            <Route path="/users" element={<p>users page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}
it.each([
  [null, "login page"],
  ["AGENT", "home page"],
  ["VIEWER", "home page"],
  ["ADMIN", "users page"],
] as const)("role %s sees the %s", (role, text) => {
  open(role);
  expect(screen.getByText(text)).toBeTruthy();
});
