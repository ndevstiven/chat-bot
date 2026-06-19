import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionsGuard } from "../permissions.guard";

// Minimal mock ExecutionContext
function makeContext(options: {
  isPublic?: boolean;
  requiredPerms?: string[];
  userPerms?: string[];
}) {
  const reflector = new Reflector();
  const guard = new PermissionsGuard(reflector);

  const context = {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        user: options.userPerms !== undefined ? { permissions: options.userPerms } : undefined
      })
    })
  };

  // Override reflector.getAllAndOverride
  let callCount = 0;
  (reflector as unknown as { getAllAndOverride: (key: string, targets: unknown[]) => unknown }).getAllAndOverride = (
    _key: string
  ) => {
    callCount++;
    if (callCount === 1) return options.isPublic ?? false; // IS_PUBLIC_KEY
    return options.requiredPerms; // PERMISSIONS_KEY
  };

  return { guard, context };
}

describe("PermissionsGuard", () => {
  it("allows public endpoints without checking permissions", () => {
    const { guard, context } = makeContext({ isPublic: true });
    const result = guard.canActivate(context as never);
    assert.equal(result, true);
  });

  it("allows access when no permissions are required", () => {
    const { guard, context } = makeContext({ requiredPerms: [], userPerms: [] });
    const result = guard.canActivate(context as never);
    assert.equal(result, true);
  });

  it("allows access when user has the required permissions", () => {
    const { guard, context } = makeContext({
      requiredPerms: ["users.manage"],
      userPerms: ["users.manage", "audit.read"]
    });
    const result = guard.canActivate(context as never);
    assert.equal(result, true);
  });

  it("throws ForbiddenException with stable code when permissions are missing", () => {
    const { guard, context } = makeContext({
      requiredPerms: ["tenants.manage"],
      userPerms: ["users.view"]
    });
    assert.throws(
      () => guard.canActivate(context as never),
      (err: unknown) => {
        assert.ok(err instanceof ForbiddenException);
        const body = (err as ForbiddenException).getResponse() as Record<string, unknown>;
        assert.equal(body.code, "PERMISSIONS_DENIED");
        return true;
      }
    );
  });

  it("throws ForbiddenException when user has no permissions at all", () => {
    const { guard, context } = makeContext({
      requiredPerms: ["roles.manage"],
      userPerms: []
    });
    assert.throws(
      () => guard.canActivate(context as never),
      ForbiddenException
    );
  });

  it("throws ForbiddenException when user object is missing", () => {
    const { guard, context } = makeContext({
      requiredPerms: ["users.manage"],
      userPerms: undefined
    });
    assert.throws(
      () => guard.canActivate(context as never),
      ForbiddenException
    );
  });
});
