import type { UserView } from "./UsersCommon";
import type { ApiResponse } from "../common";

export interface SyncClerkUserApiResponse extends ApiResponse {
  user?: UserView;
}

export interface GetUserDetailsApiResponse extends ApiResponse {
  user?: UserView;
}
