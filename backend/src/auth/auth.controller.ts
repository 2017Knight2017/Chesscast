import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  Get,
  Req,
  UseGuards,
} from "@nestjs/common";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { Request } from "express";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { LoginDto, RegisterDto } from "./auth.dto";

interface ProfileResponse {
  id: number;
  username: string;
  email: string;
}

@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private authService: AuthService) {}

  // 10 attempts per minute per IP
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("register")
  async register(@Body() body: RegisterDto) {
    return this.authService.register(body.email, body.username, body.password);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("login")
  async login(@Body() body: LoginDto) {
    const user = await this.authService.validateUser(
      body.username,
      body.password,
    );
    if (!user) throw new UnauthorizedException("Incorrect Data");
    return this.authService.login(user);
  }

  @Get("profile")
  @UseGuards(JwtAuthGuard)
  async getProfile(
    @Req() req: Request & { user?: ProfileResponse },
  ): Promise<ProfileResponse> {
    if (!req.user) {
      throw new UnauthorizedException("Not authenticated");
    }
    return {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
    };
  }
}
