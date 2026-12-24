import { beforeEach, describe, expect, it } from "bun:test";
import { ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { WorkerSecretGuard } from "./worker-secret.guard";

function ctx(header?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        headers: header === undefined ? {} : { "x-worker-secret": header },
      }),
    }),
  } as unknown as ExecutionContext;
}

describe("WorkerSecretGuard", () => {
  beforeEach(() => {
    process.env.WORKER_SECRET = "correct-secret";
  });

  it("lets the worker through with the right secret", () => {
    expect(new WorkerSecretGuard().canActivate(ctx("correct-secret"))).toBe(
      true,
    );
  });

  it("rejects a missing or wrong secret", () => {
    const guard = new WorkerSecretGuard();
    expect(() => guard.canActivate(ctx())).toThrow(UnauthorizedException);
    expect(() => guard.canActivate(ctx("wrong-secret"))).toThrow(
      UnauthorizedException,
    );
    expect(() => guard.canActivate(ctx("short"))).toThrow(
      UnauthorizedException,
    );
  });

  it("refuses to start without WORKER_SECRET", () => {
    delete process.env.WORKER_SECRET;
    expect(() => new WorkerSecretGuard()).toThrow(/WORKER_SECRET/);
  });
});
