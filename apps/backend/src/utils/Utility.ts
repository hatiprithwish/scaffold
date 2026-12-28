import { customAlphabet } from "nanoid";
import * as Schemas from "@app/schemas";

const publicIdAlphabet = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  21,
);

export default class Utility {
  static generatePublicId(): string {
    return publicIdAlphabet();
  }

  // DEV_NOTE: The HTTP status for a Repo response. A failure without a code is a 500: a database error is never
  // reported as "not found".
  static statusFor<T extends 200 | 201>(response: Schemas.ApiResponse, okStatus: T) {
    if (response.isSuccess) return okStatus;
    return response.code === Schemas.ApiErrorCodeEnum.NotFound ? 404 : 500;
  }

  // DEV_NOTE: Clerk lists addresses in no guaranteed order; primaryEmailAddressId names the primary one
  static getPrimaryEmail(clerkUser: {
    primaryEmailAddressId: string | null;
    emailAddresses: { id: string; emailAddress: string }[];
  }): string {
    const { emailAddresses, primaryEmailAddressId } = clerkUser;
    const primary = emailAddresses.find((address) => address.id === primaryEmailAddressId);
    return (primary ?? emailAddresses[0])?.emailAddress ?? "";
  }
}
