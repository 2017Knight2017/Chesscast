import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { timingSafeEqual } from "crypto";
import { Request } from "express";
import { requireEnv } from "../common/env";

/** Protects internal endpoints that only the Go worker may call. */
@Injectable()
export class WorkerSecretGuard implements CanActivate {
  private readonly secret = Buffer.from(requireEnv("WORKER_SECRET"));

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers["x-worker-secret"];
    const given = Buffer.from(typeof header === "string" ? header : "");
    if (
      given.length !== this.secret.length ||
      !timingSafeEqual(given, this.secret)
    ) {
      throw new UnauthorizedException("Invalid worker secret");
    }
    return true;
  }
}
