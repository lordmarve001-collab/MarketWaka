import { INestApplication, ValidationPipe } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";

import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { API_ENV } from "./config/config.module";
import type { ApiEnv } from "./config/env.schema";

/**
 * Applies the cross-cutting HTTP setup shared by the real entrypoint and
 * tests: helmet, CORS restricted to WEB_URL, a strict validation pipe, the
 * global exception filter, graceful shutdown hooks, and Swagger UI at
 * /docs in local/staging only.
 */
export function configureApplication(app: INestApplication): ApiEnv {
  const config = app.get<ApiEnv>(API_ENV);

  app.use(helmet());
  app.enableCors({
    origin: config.WEB_URL,
    credentials: true,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE"],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableShutdownHooks();

  if (config.APP_ENV === "local" || config.APP_ENV === "staging") {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("MarketWaka API")
        .setDescription("MarketWaka API (Increment 0 skeleton)")
        .setVersion("0.0.0")
        .addServer(config.API_URL)
        .build(),
    );
    SwaggerModule.setup("docs", app, document);
  }

  return config;
}
