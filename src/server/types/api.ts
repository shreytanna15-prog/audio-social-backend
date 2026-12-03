const STATUS_CODE = {
  CREATED: 201,
  OK: 200,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  RESOURCE_NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  VALIDATION_ERROR: 400,
  USERNAME_CHANGE_COOLDOWN: 409,
  USERNAME_TAKEN: 409,
  UPLOAD_NOT_FOUND: 400,
  R2_NOT_CONFIGURED: 503,
  EMAIL_NOT_CONFIGURED: 503,
  EMAIL_SEND_FAILED: 502,
  OTP_INVALID: 400,
  OTP_EXPIRED: 400,
  OTP_LOCKED: 429,
  RESEND_COOLDOWN: 429,
  LOGIN_LOCKED: 429,
  PASSWORD_REUSED: 400,
} as const;

export type StatusCodeType = keyof typeof STATUS_CODE;

export type ApiResponse<T> = {
  success?: boolean;
  code: StatusCodeType;
  message: string;
  data?: T | null;
}

export type ApiError = {
  success?: boolean;
  code: StatusCodeType;
  message: string;
}