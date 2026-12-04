import { pooledDatabaseUrl } from "./load-policy.mjs";
import { PrismaClient } from "@prisma/client";
const singleton = globalThis as unknown as { db?: PrismaClient };
const runtimeUrl=pooledDatabaseUrl(process.env.DATABASE_URL,process.env.DATABASE_POOL_LIMIT,Boolean(process.env.VERCEL));
export const db = singleton.db ?? (
  runtimeUrl
    ? new PrismaClient({ datasourceUrl: runtimeUrl })
    : new PrismaClient()
);
if(process.env.NODE_ENV!=="production")singleton.db=db;