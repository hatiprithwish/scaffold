import { eq } from "drizzle-orm";
import type { DbClient, DbExecutor } from "@/db/dbClient";
import { users } from "@/db/tables";
import * as Schemas from "@app/schemas";
import Utility from "@/utils/Utility";
import { failed, notFound } from "./dalResponses";

export default class UsersDAL {
  private db: DbClient;

  constructor(db: DbClient) {
    this.db = db;
  }

  async getUserDetails(params: Schemas.FindUserDALRequest, tx?: DbExecutor) {
    const response: Schemas.UserDALResponse = { isSuccess: false };

    try {
      const [user] = await (tx ?? this.db)
        .select()
        .from(users)
        .where("id" in params ? eq(users.id, params.id) : eq(users.clerkId, params.clerkId))
        .limit(1);
      if (!user) {
        return notFound(response, Schemas.LogAction.GetUserDetails, "User not found", params);
      }

      response.isSuccess = true;
      response.message = "User details fetched successfully";
      response.user = user;
      return response;
    } catch (error) {
      const message = "Unknown error in fetching user details";
      return failed(response, Schemas.LogAction.GetUserDetails, message, error, params);
    }
  }

  // DEV_NOTE: Creates the user, or refreshes the email. clerk_id is the only identity: email is not unique, since Clerk
  // lets an address move from one account to another.
  async upsertUser(params: Schemas.UpsertUserDALRequest, tx?: DbExecutor) {
    const response: Schemas.UserDALResponse = { isSuccess: false };

    try {
      const now = new Date();
      const [user] = await (tx ?? this.db)
        .insert(users)
        .values({
          publicId: Utility.generatePublicId(),
          clerkId: params.clerkId,
          email: params.email,
          role: params.role,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: users.clerkId,
          set: { email: params.email, updatedAt: now },
        })
        .returning();

      response.isSuccess = true;
      response.message = "User synced successfully";
      response.user = user;
      return response;
    } catch (error) {
      const message = "Unknown error in syncing clerk user";
      return failed(response, Schemas.LogAction.SyncClerkUser, message, error, params);
    }
  }
}
