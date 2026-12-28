import type { ApiResponse } from "../common";
import type { User } from "./UsersCommon";

export interface UserDALResponse extends ApiResponse {
  user?: User;
}
