import { randomUUID } from "node:crypto";
import type { NextAuthOptions } from "next-auth";
import type { Adapter, AdapterAccount } from "next-auth/adapters";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "./prisma";
import { email } from "./validation";
import { provision } from "@/services/wallet";
import { clientIp, limit } from "@/services/limits";
const adapter: Adapter = {
  ...PrismaAdapter(db),

  async createUser(input: {
    name?: string | null;
    email: string;
    image?: string | null;
    emailVerified: Date | null;
  }) {
    const created = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.name,
          email: email.parse(input.email),
          image: input.image,
          emailVerified: new Date(),
          username: "player_" + randomUUID().slice(0, 12).replaceAll("-", ""),
        },
      });

      await provision(tx, user.id);
      return user;
    });

    return created;
  },

  async linkAccount(account: AdapterAccount) {
    await db.account.create({
      data: {
        userId: account.userId,
        provider: account.provider,
        providerAccountId: account.providerAccountId,
        type: account.type,
      },
    });
  },
};
export const googleEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET,
);
export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  adapter,

  session: { strategy: "jwt", maxAge: 30 * 86400 },
  pages: { signIn: "/login", error: "/login" },

  providers: [
    ...(googleEnabled
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID!,
            clientSecret: process.env.AUTH_GOOGLE_SECRET!,
            authorization: {
              params: {
                prompt: "select_account",
                scope: "openid email profile",
              },
            },
          }),
        ]
      : []),
    Credentials({
      name: "Email",
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(values, req) {
        const address = email.safeParse(values?.email);
        if (
          !address.success ||
          !values?.password ||
          Buffer.byteLength(values.password) > 72
        )
          return null;

        const requestHeaders = new Headers(
          req.headers as Record<string, string>,
        );

        await limit("login-ip:" + clientIp(requestHeaders), 80, 900);
        await limit("login-email:" + address.data, 12, 900);

        const u = await db.user.findUnique({ where: { email: address.data } });

        const hash =
          u?.passwordHash ??
          "$2b$12$n.MVHf.eRnaTZq7k8cCkVuDsFmvcbUw4trcp8qEbjLwXRDHyHZrpe";

        const valid = await bcrypt.compare(values.password, hash);

        if (!u?.passwordHash || !valid || u.suspended || !u.emailVerified)
          return null;

        return { id: u.id, email: u.email, name: u.name, image: u.image };
      },
    }),
  ],

  callbacks: {
    async signIn({ user, account, profile }) {
      if (
        account?.provider === "google" &&
        !(profile as { email_verified?: boolean })?.email_verified
      )
        return false;

      const known = user.email
        ? await db.user.findUnique({
            where: { email: user.email.toLowerCase() },
            select: { suspended: true },
          })
        : null;

      return !known?.suspended;
    },

    async jwt({ token, user, account, profile }) {
      if (user) {
        const googlePicture = (profile as { picture?: string } | undefined)
          ?.picture;

        const sid = randomUUID(),
          expires = new Date(Date.now() + 30 * 86400000);

        await db.$transaction(async (tx) => {
          const u = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
          if (u.suspended) throw Error("Access denied");

          await tx.session.deleteMany({
            where: { userId: u.id, expires: { lt: new Date() } },
          });

          await tx.session.create({
            data: { userId: u.id, sessionToken: sid, expires },
          });

          await tx.user.update({
            where: { id: u.id },
            data: {
              lastLogin: new Date(),
              ...(account?.provider === "google" &&
              googlePicture?.startsWith("https://lh3.googleusercontent.com/")
                ? { image: googlePicture }
                : {}),
            },
          });
        });

        token.sub = user.id;
        token.sid = sid;
      }

      return token;
    },

    async session({ session, token }) {
      const record = token.sid
        ? await db.session.findFirst({
            where: {
              sessionToken: String(token.sid),
              userId: token.sub,
              expires: { gt: new Date() },
              user: { suspended: false },
            },
            select: { id: true, userId: true },
          })
        : null;

      if (!record)
        return {
          ...session,
          user: undefined,
          expires: new Date(0).toISOString(),
          sid: "",
        } as unknown as typeof session;

      session.user.id = record.userId;
      session.sid = record.id;
      return session;
    },
  },

  events: {
    async signOut({ token }) {
      if (token?.sid)
        await db.session.deleteMany({
          where: { sessionToken: String(token.sid) },
        });
    },
  },
};
