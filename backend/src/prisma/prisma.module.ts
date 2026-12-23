import { Global, Inject, Module, OnApplicationShutdown } from "@nestjs/common";
import { requireEnv } from "../common/env";
import { createDb, type Db } from "./db";

/** Injection token for the Prisma client. */
export const DB = "PRISMA_DB";

@Global()
@Module({
  providers: [
    {
      provide: DB,
      useFactory: (): Db => createDb(requireEnv("DATABASE_URL")),
    },
  ],
  exports: [DB],
})
export class PrismaModule implements OnApplicationShutdown {
  constructor(@Inject(DB) private readonly db: Db) {}

  async onApplicationShutdown() {
    await this.db.close();
  }
}
