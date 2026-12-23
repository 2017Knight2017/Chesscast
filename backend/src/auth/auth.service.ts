import { Injectable, Inject, BadRequestException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { or } from "@prisma/orm-postgres/orm-client";
import { DB } from "../prisma/prisma.module";
import type { Db } from "../prisma/db";

interface User {
  id: number;
  email: string;
  username: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private db: Db,
    private jwtService: JwtService,
  ) {}

  async register(email: string, username: string, pass: string) {
    const existing = await this.db.orm.public.User.where((u) =>
      or(u.email.eq(email), u.username.eq(username)),
    )
      .select("id")
      .first();
    if (existing)
      throw new BadRequestException("Username or email is already taken");

    const hashedPassword = await bcrypt.hash(pass, 10);

    const newUser = await this.db.orm.public.User.create({
      email,
      username,
      password: hashedPassword,
    });

    return this.login(newUser);
  }

  async validateUser(username: string, pass: string) {
    const user = await this.db.orm.public.User.where({ username }).first();

    if (user && (await bcrypt.compare(pass, user.password))) {
      return { ...user };
    }
    return null;
  }

  login(user: User) {
    const payload = {
      email: user.email,
      username: user.username,
      sub: user.id,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id: user.id, username: user.username, email: user.email },
    };
  }
}
