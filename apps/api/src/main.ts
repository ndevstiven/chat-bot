import "reflect-metadata";
import helmet from "helmet";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const config = app.get(ConfigService);
  const port = config.get<number>("API_PORT", 4000);

  // Inject CORS directly into the underlying Express instance so
  // NestJS internal middleware cannot intercept before headers are set.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const cors = require("cors");
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use(
    cors({
      origin: "*",
      methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      exposedHeaders: ["Content-Type"],
      preflightContinue: false,
      optionsSuccessStatus: 204
    })
  );

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.setGlobalPrefix("api/v1");
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  await app.listen(port);
  console.log(`avyro-api listening on http://localhost:${port}/api/v1`);
}

bootstrap();
