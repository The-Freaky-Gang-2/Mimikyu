# Mimikyu

Monorepo Turborepo + Bun : une API NestJS et un back-office Next.js qui partagent leurs contrats Zod.

| Couche                          | Outils                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------ |
| API (`apps/api`)                | NestJS 12, Prisma 7 (PostgreSQL), Better Auth (sessions dans Redis), Swagger, T3 env |
| Back-office (`apps/backoffice`) | Next.js 16, Tailwind 4, shadcn/ui, Lucide, TanStack Query, React Hook Form, T3 env   |
| Partagé (`packages/shared`)     | Schémas Zod utilisés par les deux apps                                               |
| Qualité                         | oxlint, oxfmt, Knip, commitlint + lefthook, `bun test`, Renovate, GitHub Actions     |
| Déploiement                     | Dockerfile par app, Dokploy sur VPS                                                  |

## Structure

```
apps/
├── api/            NestJS : routes, auth, Prisma (prisma/schema.prisma)
└── backoffice/     Next.js : pages dans app/, composants shadcn dans components/ui/
packages/
├── shared/         @repo/shared : schémas Zod + types inférés (compilé dans dist/)
└── typescript-config/  tsconfig de base, Next.js et NestJS
compose.yaml        Postgres + Redis pour le dev local
turbo.json          pipeline des tâches (build, dev, lint, check-types, test, db:generate)
```

## Prérequis

- Bun 1.4.4
- Node.js 24 (l'API et Next tournent sous Node, Bun sert de package manager et de test runner)
- Docker (Docker Desktop, Colima ou OrbStack)

## Démarrer

```bash
bun install
cp apps/api/.env.example apps/api/.env
cp apps/backoffice/.env.example apps/backoffice/.env
bun run db:generate
bun run services:up
bun run db:migrate
bun run db:seed
bun run dev
```

`bun install` installe aussi le hook git de commitlint. `db:generate` crée le client Prisma (`apps/api/src/generated/`), non versionné : sans lui, l'éditeur et le seed ne trouvent pas `PrismaClient`. `db:seed` crée le compte admin défini par `SEED_ADMIN_EMAIL` et `SEED_ADMIN_PASSWORD` dans `apps/api/.env`.

| URL                             | Service                                                   |
| ------------------------------- | --------------------------------------------------------- |
| http://localhost:3001           | Back-office (connexion avec le compte seedé)              |
| http://localhost:3000/docs      | Swagger de l'API                                          |
| http://localhost:3000/health    | Health check (public)                                     |
| localhost:5433 / localhost:6380 | Postgres / Redis (ports décalés pour éviter les conflits) |

En prod, change `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) et le mot de passe admin.

## Commandes

Toutes se lancent depuis la racine.

| Commande                                | Effet                                                         |
| --------------------------------------- | ------------------------------------------------------------- |
| `bun run dev`                           | API + back-office + `packages/shared` en watch                |
| `bun run build`                         | Build de tout le repo (avec cache Turbo)                      |
| `bun run lint` / `check-types` / `test` | oxlint, TypeScript, tests unitaires                           |
| `bun run format` / `format:check`       | oxfmt                                                         |
| `bun run knip`                          | Fichiers, exports et dépendances inutilisés                   |
| `bun run services:up` / `services:down` | Démarre / arrête Postgres et Redis                            |
| `bun run db:generate`                   | Régénère le client Prisma dans `apps/api/src/generated/`      |
| `bun run db:migrate`                    | Crée et applique une migration après modif de `schema.prisma` |
| `bun run db:seed` / `db:studio`         | Compte admin / interface Prisma Studio                        |
| `bun run --cwd=apps/api test:e2e`       | Tests e2e de l'API (services lancés)                          |

Pour cibler une app : `bun turbo run build --filter=api`. Ajoute `...` après le nom pour inclure ses dépendances.

## Dépendances

Chaque workspace déclare ce qu'il importe. Bun stocke chaque version une seule fois dans `node_modules/.bun/` et relie les workspaces par symlinks : une app qui importe un package absent de son `package.json` plante.

```bash
bun add date-fns --cwd apps/backoffice
bun add -d @types/foo --cwd apps/api
```

- La racine ne contient que l'outillage transverse (turbo, oxfmt, knip, commitlint, lefthook, typescript).
- Un package interne se déclare avec `"@repo/shared": "workspace:*"`.
- Lance toujours `bun install` depuis la racine : il n'y a qu'un `bun.lock`.
- Garde la même version de TypeScript partout (6.0.3) : la CLI Nest ne supporte pas TS 7.

## Contrats partagés

`packages/shared/src/` contient les schémas Zod, un fichier par ressource. Un même schéma sert trois fois :

- l'API valide les entrées avec (`@Body({ schema })`), sans DTO en classe ;
- Swagger en tire la doc des bodies et des réponses ;
- le back-office valide ses formulaires (`zodResolver`) et les réponses de l'API (`apiFetch`).

`AppModule` enregistre `StandardSchemaValidationPipe` en global : une entrée invalide renvoie un 400 avec la liste des champs fautifs.

N'exporte jamais les types Prisma vers le back-office : il ne connaît que les schémas de `@repo/shared`.

## Auth

Better Auth tourne dans l'API sur `/api/auth/*`. Les sessions vivent dans Redis, les comptes dans Postgres.

- L'inscription publique est coupée : crée les comptes avec le seed ou une route admin.
- Toutes les routes de l'API exigent une session. Marque les routes publiques avec `@Public()`.
- Le back-office redirige vers `/login` sans cookie de session (`proxy.ts`), puis l'API vérifie la session à chaque appel.
- En prod, mets l'API et le back-office sous le même domaine parent (`api.mimikyu.fr`, `bo.mimikyu.fr`) et renseigne `COOKIE_DOMAIN=mimikyu.fr`, sinon le navigateur n'envoie pas le cookie.

## Base de données

1. Modifie `apps/api/prisma/schema.prisma`.
2. `bun run db:migrate` génère la migration SQL, l'applique et régénère le client.
3. Commite le dossier `prisma/migrations/`.

Turbo lance `prisma generate` avant chaque build, lint, check-types et test de l'API. Le client généré (`src/generated/`) n'est pas versionné.

## Ajouter une ressource (CRUD)

Le workflow va de la base vers l'écran, dans cet ordre :

```
schema.prisma → migration → schémas Zod (shared) → service → controller → module → page back-office
```

L'exemple crée une ressource `products`. Adapte le nom et les champs.

### 1. Modèle Prisma

Dans `apps/api/prisma/schema.prisma` :

```prisma
model Product {
  id         String   @id @default(cuid())
  name       String
  priceCents Int
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  @@map("product")
}
```

Puis `bun run db:migrate --name add-products`, et commite le dossier de migration créé.

### 2. Contrat dans `@repo/shared`

`packages/shared/src/products.ts` décrit ce que l'API expose et accepte, pas la table :

```ts
import { z } from "zod";

/** Product as exposed by the API. */
export const productSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  priceCents: z.number().int().nonnegative(),
});
export type Product = z.infer<typeof productSchema>;

export const productListSchema = z.array(productSchema);

/** Body of `POST /products`. */
export const createProductSchema = productSchema.omit({ id: true });
export type CreateProductInput = z.infer<typeof createProductSchema>;

/** Body of `PATCH /products/:id`: every field is optional. */
export const updateProductSchema = createProductSchema.partial();
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
```

Exporte le fichier depuis `packages/shared/src/index.ts` avec l'extension `.js` (le package est en ESM) :

```ts
export * from "./products.js";
```

### 3. Service (accès aux données)

`apps/api/src/products/products.service.ts`. Le service parle à Prisma et lève les erreurs HTTP métier. `PrismaClient` s'injecte partout grâce à `DbModule` (global).

```ts
import { Injectable, NotFoundException } from "@nestjs/common";
import type { CreateProductInput, UpdateProductInput } from "@repo/shared";
import { PrismaClient } from "../generated/prisma/client";

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaClient) {}

  findAll() {
    return this.prisma.product.findMany({ orderBy: { name: "asc" } });
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }

  create(data: CreateProductInput) {
    return this.prisma.product.create({ data });
  }

  async update(id: string, data: UpdateProductInput) {
    await this.findOne(id);
    return this.prisma.product.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.product.delete({ where: { id } });
  }
}
```

### 4. Controller (HTTP + doc)

`apps/api/src/products/products.controller.ts`. Le controller valide les entrées avec `{ schema }`, passe chaque réponse dans son schéma et la documente. Le `parse` de sortie retire les champs non exposés (`createdAt`, `updatedAt`, un futur hash...).

```ts
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from "@nestjs/common";
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import {
  type CreateProductInput,
  type Product,
  type UpdateProductInput,
  createProductSchema,
  productListSchema,
  productSchema,
  updateProductSchema,
} from "@repo/shared";
import { ProductsService } from "./products.service";

@ApiTags("products")
@Controller("products")
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: productListSchema })
  async findAll(): Promise<Product[]> {
    return productListSchema.parse(await this.products.findAll());
  }

  @Get(":id")
  @ApiOkResponse({ standardSchema: productSchema })
  async findOne(@Param("id") id: string): Promise<Product> {
    return productSchema.parse(await this.products.findOne(id));
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: productSchema })
  async create(@Body({ schema: createProductSchema }) body: CreateProductInput): Promise<Product> {
    return productSchema.parse(await this.products.create(body));
  }

  @Patch(":id")
  @ApiOkResponse({ standardSchema: productSchema })
  async update(
    @Param("id") id: string,
    @Body({ schema: updateProductSchema }) body: UpdateProductInput,
  ): Promise<Product> {
    return productSchema.parse(await this.products.update(id, body));
  }

  @Delete(":id")
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(@Param("id") id: string): Promise<void> {
    return this.products.remove(id);
  }
}
```

Importe les types avec `type` (`type CreateProductInput`) : TypeScript refuse un import de type classique dans une signature décorée.

Les routes exigent une session par défaut. Ajoute `@Public()` sur une méthode ou sur la classe pour l'ouvrir.

### 5. Module

`apps/api/src/products/products.module.ts`, puis ajoute `ProductsModule` aux `imports` de `AppModule` :

```ts
import { Module } from "@nestjs/common";
import { ProductsController } from "./products.controller";
import { ProductsService } from "./products.service";

@Module({
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
```

Les routes apparaissent dans Swagger (http://localhost:3000/docs), bodies et réponses compris.

### 6. Page back-office

`apps/backoffice/app/products/page.tsx`. `useQuery` lit, `useMutation` écrit puis invalide la liste, React Hook Form valide avec le même schéma que l'API.

```tsx
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  type CreateProductInput,
  createProductSchema,
  productListSchema,
  productSchema,
} from "@repo/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

export default function ProductsPage() {
  const queryClient = useQueryClient();
  const products = useQuery({
    queryKey: ["products"],
    queryFn: () => apiFetch("/products", productListSchema),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const create = useMutation({
    mutationFn: (body: CreateProductInput) =>
      apiFetch("/products", productSchema, { method: "POST", body }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/products/${id}`, z.void(), { method: "DELETE" }),
    onSuccess: refresh,
  });

  const form = useForm<CreateProductInput>({ resolver: zodResolver(createProductSchema) });
  const onSubmit = form.handleSubmit(async (values) => {
    await create.mutateAsync(values);
    form.reset();
  });

  return (
    <main className="mx-auto grid max-w-3xl gap-6 p-6">
      <form onSubmit={onSubmit} className="flex items-end gap-2" noValidate>
        <div className="grid gap-2">
          <Label htmlFor="name">Nom</Label>
          <Input id="name" {...form.register("name")} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="priceCents">Prix (centimes)</Label>
          <Input
            id="priceCents"
            type="number"
            {...form.register("priceCents", { valueAsNumber: true })}
          />
        </div>
        <Button type="submit" disabled={create.isPending}>
          Ajouter
        </Button>
      </form>
      <ul className="divide-y">
        {products.data?.map((product) => (
          <li key={product.id} className="flex items-center justify-between py-2">
            {product.name} · {(product.priceCents / 100).toFixed(2)} €
            <Button
              variant="ghost"
              size="icon"
              aria-label="Supprimer"
              onClick={() => remove.mutate(product.id)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </main>
  );
}
```

Utilise une clé de query par ressource (`["products"]`, `["products", id]`) : `invalidateQueries({ queryKey: ["products"] })` rafraîchit alors la liste et les détails.

### 7. Tests et vérification

- Ajoute les cas de la ressource dans `apps/api/test/app.e2e.spec.ts` (401 sans session, 400 sur un body invalide, 404 sur un id inconnu).
- Un test unitaire (`*.spec.ts` à côté du code) seulement pour la logique métier non triviale du service.
- Lance `bun run format && bun turbo run lint check-types test build && bun run knip` avant de pousser.

### Conventions

| Élément     | Règle                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------- |
| Dossier API | `src/<ressource>/` au pluriel, en kebab-case : `products`, `order-items`                           |
| Fichiers    | `<ressource>.module.ts`, `.controller.ts`, `.service.ts`, `.spec.ts`                               |
| Routes      | pluriel, kebab-case : `GET /order-items/:id`                                                       |
| Schémas Zod | `<ressource>Schema`, `create<Ressource>Schema`, `update<Ressource>Schema`, `<ressource>ListSchema` |
| Types       | `<Ressource>`, `Create<Ressource>Input`, `Update<Ressource>Input`                                  |
| Prisma      | modèle en PascalCase singulier, table en snake_case via `@@map`                                    |
| Query keys  | `["<ressources>"]`, `["<ressources>", id]`                                                         |

## Ajouter une app ou un package

1. Crée le dossier dans `apps/` ou `packages/` avec un `package.json` (`"name"` unique, `"private": true`).
2. Nomme les scripts comme Turbo les attend : `dev`, `build`, `lint`, `check-types`, `test`. Turbo ignore une app sans ces scripts.
3. Étends un tsconfig de `@repo/typescript-config`.
4. `bun install` à la racine.
5. Si le build produit un dossier autre que `dist/` ou `.next/`, ajoute-le aux `outputs` de `build` dans `turbo.json`.

## Commits et CI

- Messages au format Conventional Commits (`feat(api): add products route`), vérifiés par commitlint au commit.
- Avec un merge en squash, le titre de la PR devient le commit sur `main` : le workflow `pr-title.yml` le vérifie.
- `ci.yml` lance format, Knip, lint, types, tests unitaires et build, puis les tests e2e contre Postgres et Redis.
- Renovate ouvre les PR de mise à jour (une PR groupée pour les minor/patch). Installe l'app GitHub Renovate sur le repo pour l'activer.

## Déploiement (Dokploy)

Chaque app a son Dockerfile, à builder depuis la racine du repo. `turbo prune` n'embarque que l'app et ses packages internes.

| Service Dokploy | Dockerfile                   | Variables                                           |
| --------------- | ---------------------------- | --------------------------------------------------- |
| API             | `apps/api/Dockerfile`        | celles de `apps/api/.env.example` + `COOKIE_DOMAIN` |
| Back-office     | `apps/backoffice/Dockerfile` | build arg `NEXT_PUBLIC_API_URL`                     |
| Postgres, Redis | services Dokploy             |                                                     |

Le conteneur API applique les migrations au démarrage (`prisma migrate deploy`) et expose `/health` pour le health check. Lance le seed une fois depuis le terminal du conteneur : `node dist/seed.js`.

## Pas encore installé

Ces briques du stack arrivent avec la première US qui en a besoin : Knip refuse une dépendance installée mais pas utilisée.

| Besoin            | Commande                                                               |
| ----------------- | ---------------------------------------------------------------------- |
| Tâches planifiées | `bun add @nestjs/schedule --cwd apps/api`                              |
| WebSocket         | `bun add @nestjs/websockets @nestjs/platform-socket.io --cwd apps/api` |
| Graphiques        | `bun add recharts --cwd apps/backoffice`                               |
| Composant shadcn  | `bunx shadcn@latest add dialog` dans `apps/backoffice`                 |
