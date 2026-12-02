export type SignupStartLog = {
  route: string;
};

export type SignupErrorLog = {
  route: string;
  errorClass: string;
  prismaCode?: string;
  elapsedMs: number;
};

export type ApiErrorLog = {
  route: string;
  method: string;
  status: number;
  errorClass: string;
  prismaCode?: string;
  elapsedMs: number;
};

export const extractPrismaErrorCode = (error: unknown): string | undefined => {
  if (!error || typeof error !== 'object') return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && /^P\d{4}$/.test(code) ? code : undefined;
};

export const formatSignupStartLog = (route: string): SignupStartLog => ({
  route,
});

export const formatSignupErrorLog = (
  route: string,
  error: unknown,
  elapsedMs: number,
): SignupErrorLog => {
  const errorClass = error instanceof Error ? error.constructor.name || error.name : 'UnknownError';
  const prismaCode = extractPrismaErrorCode(error);
  return {
    route,
    errorClass,
    ...(prismaCode ? { prismaCode } : {}),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
  };
};

export const formatApiErrorLog = (
  route: string,
  method: string,
  status: number,
  error: unknown,
  elapsedMs: number,
): ApiErrorLog => {
  const cleanRoute = route.split('?')[0] ?? route;
  const errorClass = error instanceof Error ? error.constructor.name || error.name : 'UnknownError';
  const prismaCode = extractPrismaErrorCode(error);
  return {
    route: cleanRoute,
    method,
    status,
    errorClass,
    ...(prismaCode ? { prismaCode } : {}),
    elapsedMs: Math.max(0, Math.round(elapsedMs)),
  };
};
