import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./contract.d";
import contractJson from "./contract.json";

export const contract = contractFromJson<Contract>(contractJson);

/** Creates the Prisma client. The pool connects lazily, on the first query. */
export function createDb(
  url: string | undefined = process.env["DATABASE_URL"],
) {
  return postgres({ contract, url });
}

export type Db = ReturnType<typeof createDb>;
