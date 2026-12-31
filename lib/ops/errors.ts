export class OpsError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "OpsError";
    this.code = code;
  }
}

export function isOpsError(err: unknown): err is OpsError {
  return err instanceof OpsError;
}
