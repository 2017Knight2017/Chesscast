#!/usr/bin/env -S node
import type { Contract as Start } from "../../snapshots/20cab8ccee226311fff1a3def64500979401099eeaab3612e96c660a303ad8a2/contract";
import startContract from "../../snapshots/20cab8ccee226311fff1a3def64500979401099eeaab3612e96c660a303ad8a2/contract.json" with { type: "json" };
import type { Contract as End } from "../../snapshots/4a1673571429fba3ef2e1d5e37d29bad7857c9045ac005b3ee53403c189ed3b6/contract";
import endContract from "../../snapshots/4a1673571429fba3ef2e1d5e37d29bad7857c9045ac005b3ee53403c189ed3b6/contract.json" with { type: "json" };
import { Migration, MigrationCLI } from "@prisma/orm-postgres/migration";

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({ schema: "public", table: "players", index: "name_idx" }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
