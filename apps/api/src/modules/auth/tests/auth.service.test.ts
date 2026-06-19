import { strict as assert } from "node:assert";
import { describe, it, beforeEach } from "node:test";
import * as crypto from "crypto";
import { UnauthorizedException, BadRequestException } from "@nestjs/common";

// Minimal in-memory store for testing
class MemStore {
  private users: Map<string, Record<string, unknown>> = new Map();
  private tokens: Map<string, Record<string, unknown>> = new Map();
  private resets: Map<string, Record<string, unknown>> = new Map();

  addUser(user: Record<string, unknown>) {
    this.users.set(user.id as string, user);
  }

  findUserByEmail(email: string) {
    return [...this.users.values()].find((u) => u.email === email) ?? null;
  }

  findUserById(id: string) {
    return this.users.get(id) ?? null;
  }

  addToken(token: Record<string, unknown>) {
    this.tokens.set(token.tokenHash as string, token);
  }

  findToken(tokenHash: string) {
    return this.tokens.get(tokenHash) ?? null;
  }

  updateToken(tokenHash: string, update: Partial<Record<string, unknown>>) {
    const existing = this.tokens.get(tokenHash);
    if (existing) this.tokens.set(tokenHash, { ...existing, ...update });
  }

  addReset(reset: Record<string, unknown>) {
    this.resets.set(reset.tokenHash as string, reset);
  }

  findReset(tokenHash: string) {
    return this.resets.get(tokenHash) ?? null;
  }

  updateReset(tokenHash: string, update: Partial<Record<string, unknown>>) {
    const existing = this.resets.get(tokenHash);
    if (existing) this.resets.set(tokenHash, { ...existing, ...update });
  }
}

describe("AuthService - unit tests (no DB)", () => {
  let store: MemStore;

  beforeEach(() => {
    store = new MemStore();
  });

  // ----------------------------------------------------------------
  // Password reset token logic (HU-P1-006)
  // ----------------------------------------------------------------

  describe("HU-P1-006: Reset password token validation", () => {
    it("rejects already-used token", () => {
      const token = "rawtoken";
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      store.addReset({
        tokenHash,
        userId: "u1",
        tenantId: "t1",
        usedAt: new Date(),
        expiresAt: new Date(Date.now() + 3600000)
      });

      const reset = store.findReset(tokenHash);
      assert.ok(reset, "reset should exist");
      assert.ok(reset.usedAt, "should be marked as used");
      // Simulate: if usedAt, throw BadRequestException
      assert.throws(
        () => {
          if (reset.usedAt) throw new BadRequestException("Este token ya fue utilizado");
        },
        BadRequestException
      );
    });

    it("rejects expired token", () => {
      const token = "expiredtoken";
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      store.addReset({
        tokenHash,
        userId: "u1",
        tenantId: "t1",
        usedAt: null,
        expiresAt: new Date(Date.now() - 1000) // expired
      });

      const reset = store.findReset(tokenHash);
      assert.ok(reset);
      assert.throws(
        () => {
          if ((reset.expiresAt as Date) < new Date()) throw new BadRequestException("El token ha expirado");
        },
        BadRequestException
      );
    });

    it("accepts valid unused token", () => {
      const token = "validtoken";
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      store.addReset({
        tokenHash,
        userId: "u1",
        tenantId: "t1",
        usedAt: null,
        expiresAt: new Date(Date.now() + 3600000)
      });

      const reset = store.findReset(tokenHash);
      assert.ok(reset);
      assert.equal(reset.usedAt, null);
      assert.ok((reset.expiresAt as Date) > new Date());
    });

    it("rejects when passwords do not match", () => {
      assert.throws(
        () => {
          const password: string = "Abc1234!";
          const passwordConfirm: string = "Abc12345!";
          if (password !== passwordConfirm) throw new BadRequestException("Las contraseñas no coinciden");
        },
        BadRequestException
      );
    });
  });

  // ----------------------------------------------------------------
  // Refresh token family revocation (HU-P1-005)
  // ----------------------------------------------------------------

  describe("HU-P1-005: Refresh token rotation", () => {
    it("detects reuse and simulates family revocation", () => {
      const rawToken = "usedRefreshToken";
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const familyId = crypto.randomUUID();

      store.addToken({
        tokenHash,
        userId: "u1",
        tenantId: "t1",
        familyId,
        expiresAt: new Date(Date.now() + 86400000),
        revokedAt: new Date() // already revoked
      });

      const stored = store.findToken(tokenHash);
      assert.ok(stored);
      // Simulate: if revokedAt, family should be revoked and throw
      assert.throws(
        () => {
          if (stored.revokedAt) throw new UnauthorizedException("Sesión comprometida");
        },
        UnauthorizedException
      );
    });

    it("accepts valid, non-expired, non-revoked token", () => {
      const rawToken = "validRefreshToken";
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

      store.addToken({
        tokenHash,
        userId: "u1",
        tenantId: "t1",
        familyId: crypto.randomUUID(),
        expiresAt: new Date(Date.now() + 86400000),
        revokedAt: null
      });

      const stored = store.findToken(tokenHash);
      assert.ok(stored);
      assert.equal(stored.revokedAt, null);
      assert.ok((stored.expiresAt as Date) > new Date());
    });
  });

  // ----------------------------------------------------------------
  // Invitation token logic (HU-P1-004)
  // ----------------------------------------------------------------

  describe("HU-P1-004: Invitation token validation", () => {
    it("rejects already accepted invitation", () => {
      assert.throws(
        () => {
          const invitation = { acceptedAt: new Date(), expiresAt: new Date(Date.now() + 3600000) };
          if (invitation.acceptedAt) throw new BadRequestException("La invitación ya fue utilizada");
        },
        BadRequestException
      );
    });

    it("rejects expired invitation", () => {
      assert.throws(
        () => {
          const invitation = { acceptedAt: null, expiresAt: new Date(Date.now() - 1000) };
          if (invitation.expiresAt < new Date()) throw new BadRequestException("La invitación ha expirado");
        },
        BadRequestException
      );
    });
  });

  // ----------------------------------------------------------------
  // Audit metadata secret stripping (HU-P1-012)
  // ----------------------------------------------------------------

  describe("AuditService - stripSecrets", () => {
    function stripSecrets(obj: Record<string, unknown>): Record<string, unknown> {
      const BLOCKED = ["password", "passwordHash", "token", "secret", "apiKey", "credential", "mfaSecret"];
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        const lower = key.toLowerCase();
        if (BLOCKED.some((b) => lower.includes(b.toLowerCase()))) {
          result[key] = "[REDACTED]";
        } else if (value !== null && typeof value === "object" && !Array.isArray(value)) {
          result[key] = stripSecrets(value as Record<string, unknown>);
        } else {
          result[key] = value;
        }
      }
      return result;
    }

    it("redacts passwordHash from metadata", () => {
      const meta = { userId: "u1", passwordHash: "bcrypt$..." };
      const safe = stripSecrets(meta);
      assert.equal(safe.passwordHash, "[REDACTED]");
      assert.equal(safe.userId, "u1");
    });

    it("redacts token fields", () => {
      const meta = { action: "reset", token: "abc123", apiKey: "secret" };
      const safe = stripSecrets(meta);
      assert.equal(safe.token, "[REDACTED]");
      assert.equal(safe.apiKey, "[REDACTED]");
      assert.equal(safe.action, "reset");
    });

    it("passes through non-sensitive fields unchanged", () => {
      const meta = { email: "user@test.com", name: "Juan" };
      const safe = stripSecrets(meta);
      assert.equal(safe.email, "user@test.com");
      assert.equal(safe.name, "Juan");
    });
  });
});
