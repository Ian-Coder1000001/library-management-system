import "dotenv/config";
import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // CLIENT_URL holds the address of the deployed website (more than one can be
  // separated with commas). If it is not set, any origin is allowed, which is
  // fine while developing on localhost.
  const clientUrls = process.env.CLIENT_URL?.split(",").map((url) => url.trim().replace(/\/$/, ""));
  app.enableCors({ origin: clientUrls ?? true });

  // The host (Render) puts a proxy in front of the app. Trusting it lets the
  // login rate limit see each visitor's real address.
  app.set("trust proxy", 1);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
