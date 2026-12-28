import type { z } from "zod";
import { ZApiResponse } from "../common";
import { ZUserView } from "./UsersCommon";

export const ZUserApiResponse = ZApiResponse.extend({
  user: ZUserView.optional(),
}).meta({ id: "UserApiResponse" });
export type UserApiResponse = z.infer<typeof ZUserApiResponse>;
