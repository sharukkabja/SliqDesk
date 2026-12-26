import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { createHash } from "crypto";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshTokenExpiry,
} from "./token";

describe("Token Utility Tests", () => {
  it("should generate a valid access token", () => {
    process.env.JWT_ACCESS_SECRET = "test-access-secret";

    const token = generateAccessToken({
      userId: "user-123",
      organizationId: "org-123",
      role: "ADMIN",
    });

    const decoded = jwt.verify(token, "test-access-secret") as jwt.JwtPayload;

    assert.equal(decoded.sub, "user-123");
    assert.equal(decoded.organizationId, "org-123");
    assert.equal(decoded.role, "ADMIN");
  });

  it("should throw an error when JWT secret is missing", () => {
    const originalSecret = process.env.JWT_ACCESS_SECRET;

    try {
      delete process.env.JWT_ACCESS_SECRET;

      assert.throws(
        () =>
          generateAccessToken({
            userId: "user-123",
            organizationId: "org-123",
            role: "ADMIN",
          }),
        /JWT_ACCESS_SECRET is missing/,
      );
    } finally {
      if (originalSecret === undefined) {
        delete process.env.JWT_ACCESS_SECRET;
      } else {
        process.env.JWT_ACCESS_SECRET = originalSecret;
      }
    }
  });

  it("should generate unique refresh tokens", () => {
    const token1 = generateRefreshToken();
    const token2 = generateRefreshToken();

    assert.equal(token1.length, 128);
    assert.equal(token2.length, 128);
    assert.notEqual(token1, token2);
  });

  it("should generate a consistent SHA-256 hash", () => {
    const token = "sample-refresh-token";

    const hash1 = hashRefreshToken(token);
    const hash2 = hashRefreshToken(token);

    const expectedHash = createHash("sha256").update(token).digest("hex");

    assert.equal(hash1, expectedHash);
    assert.equal(hash1, hash2);
    assert.equal(hash1.length, 64);
  });

  it("should calculate refresh token expiry correctly", () => {
    const originalDays = process.env.REFRESH_TOKEN_EXPIRES_DAYS;

    try {
      process.env.REFRESH_TOKEN_EXPIRES_DAYS = "7";

      const before = Date.now();
      const expiry = getRefreshTokenExpiry();
      const after = Date.now();

      const expectedDuration = 7 * 24 * 60 * 60 * 1000;

      assert.ok(expiry.getTime() >= before + expectedDuration);
      assert.ok(expiry.getTime() <= after + expectedDuration);
    } finally {
      if (originalDays === undefined) {
        delete process.env.REFRESH_TOKEN_EXPIRES_DAYS;
      } else {
        process.env.REFRESH_TOKEN_EXPIRES_DAYS = originalDays;
      }
    }
  });
});
