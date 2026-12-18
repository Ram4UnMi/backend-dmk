import type { AuthUser } from '../auth/middleware';

declare global {
  namespace Express {
    interface Request {
      id?: string;
      user?: AuthUser;
      izin?: Map<string, Set<string>>;
      portAkses?: number[];
    }
  }
}

export {};
