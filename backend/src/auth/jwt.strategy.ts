import { ExtractJwt, Strategy } from "passport-jwt";
import { PassportStrategy } from "@nestjs/passport";
import { Injectable } from "@nestjs/common";
import { requireEnv } from "../common/env";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: requireEnv("JWTKEY"),
    });
  }

  validate(payload: { sub: number; username: string; email: string }) {
    return {
      id: payload.sub,
      username: payload.username,
      email: payload.email,
    };
  }
}
