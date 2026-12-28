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

// API response shape
export type UserView = Omit<User, "id">;
