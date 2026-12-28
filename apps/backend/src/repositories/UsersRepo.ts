import UsersDAL from "@/data-access-layer/UsersDAL";
import type { DbClient } from "@/db/dbClient";
import * as Schemas from "@app/schemas";

export default class UsersRepo {
  private dal: UsersDAL;

  constructor(db: DbClient) {
    this.dal = new UsersDAL(db);
  }

  private toApiResponse(result: Schemas.UserDALResponse): Schemas.UserApiResponse {
    const { user, ...response } = result;
    if (!user) return response;
    const { id: _id, ...view } = user;
    return {
      ...response,
      user: {
        ...view,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt?.toISOString() ?? null,
      },
    };
  }

  // DEV_NOTE: For checkAuth. null = no such user yet; a database failure throws, so it is never mistaken for a new user.
  async findUserId(params: { clerkId: string }): Promise<number | null> {
    const result = await this.dal.getUserDetails(params);
    if (result.user) return result.user.id;
    if (result.code === Schemas.ApiErrorCodeEnum.NotFound) return null;
    throw new Error(result.message);
  }

  async createUser(params: Schemas.UserBase): Promise<number> {
    const result = await this.dal.upsertUser(params);
    if (!result.user) throw new Error(result.message);
    return result.user.id;
  }

  async syncClerkUser(params: Schemas.UserBase): Promise<Schemas.UserApiResponse> {
    return this.toApiResponse(await this.dal.upsertUser(params));
  }

  async getUserDetails(params: { userId: number }) {
    return this.toApiResponse(await this.dal.getUserDetails({ id: params.userId }));
  }
}
