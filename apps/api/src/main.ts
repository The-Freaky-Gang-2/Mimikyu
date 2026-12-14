import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { toNodeHandler } from "better-auth/node";
import { AppModule } from "./app.module";
import { auth } from "./auth/auth";
import { env } from "./config";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.enableCors({ origin: env.BACKOFFICE_URL, credentials: true });
  app.use("/api/auth/{*path}", toNodeHandler(auth));
  app.useBodyParser("json");
  app.enableShutdownHooks();

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("Mimikyu API")
      .addCookieAuth("better-auth.session_token")
      .build(),
  );
  SwaggerModule.setup("docs", app, document);

  await app.listen(env.PORT);
}
void bootstrap();
