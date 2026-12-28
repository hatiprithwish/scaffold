import type { User, UserBase } from "./UsersCommon";

export type UpsertUserDALRequest = UserBase;

// checkAuth knows only the Clerk id; everything after it uses the internal id
export type FindUserDALRequest = Pick<User, "clerkId"> | Pick<User, "id">;
