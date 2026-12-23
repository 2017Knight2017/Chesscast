import { Module } from "@nestjs/common";
import { UserAnalysisController } from "./user_analysis.controller";
import { UserAnalysisService } from "./user_analysis.service";
import { RedisModule } from "src/redis/redis.module";

@Module({
  imports: [RedisModule],
  controllers: [UserAnalysisController],
  providers: [UserAnalysisService],
  exports: [UserAnalysisService],
})
export class UserAnalysisModule {}
