import { Module, StandardSchemaValidationPipe } from "@nestjs/common";
import { APP_GUARD, APP_PIPE } from "@nestjs/core";
import { AppController } from "./app.controller";
import { auth } from "./auth/auth";
import { AUTH, AuthGuard } from "./auth/auth.guard";
import { DbModule } from "./db.module";

@Module({
  imports: [DbModule],
  controllers: [AppController],
  providers: [
    { provide: AUTH, useValue: auth },
    { provide: APP_GUARD, useClass: AuthGuard },
    // Validates every `@Body({ schema })`, `@Param(name, { schema })` and `@Query({ schema })`.
    { provide: APP_PIPE, useValue: new StandardSchemaValidationPipe() },
  ],
})
export class AppModule {}
