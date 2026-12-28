import type * as Schemas from "@app/schemas";

// DEV_NOTE: A DAL never throws: it logs and returns { isSuccess: false }. Inside db.transaction() that would commit the
// steps that did succeed, so the Repo throws this with the failed DAL response, catches it outside the transaction and
// returns `response`.
export default class TxRollbackError extends Error {
  readonly response: Schemas.ApiResponse;

  constructor(response: Schemas.ApiResponse) {
    super(response.message ?? "Transaction rolled back");
    this.name = "TxRollbackError";
    this.response = response;
  }
}
