import { z } from "zod";

export enum UserRoleEnum {
  User = "user",
  Admin = "admin",
}

export const ZUserRoleEnum = z.enum(UserRoleEnum);

export interface UserBase {
  clerkId: string;
  email: string;
  role: UserRoleEnum;
}

// Whole user row — DB shape
// DEV_NOTE: id is the internal PK every per-user table references — NEVER sent to a client
export interface User extends UserBase {
  id: number;
  publicId: string;
  createdAt: Date;
  updatedAt: Date | null;
}

// API response shape — no internal id, ISO strings for dates
export const ZUserView = z
  .object({
    publicId: z.string(),
    clerkId: z.string(),
    email: z.string(),
    role: ZUserRoleEnum,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime().nullable(),
  })
  .meta({ id: "User" });
export type UserView = z.infer<typeof ZUserView>;
