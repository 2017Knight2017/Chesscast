import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { BadRequestException, ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { allowedOrigins } from "./common/env";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // one proxy hop (the Next.js server / nginx) sets X-Forwarded-For
  app.set("trust proxy", 1);

  app.enableCors({
    origin: allowedOrigins(),
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      // one readable string instead of an array, the frontend shows it as is
      exceptionFactory: (errors) =>
        new BadRequestException(
          errors.flatMap((e) => Object.values(e.constraints ?? {})).join("; "),
        ),
    }),
  );

  await app.listen(process.env.PORT ?? 3000, "0.0.0.0");
}

void bootstrap();
