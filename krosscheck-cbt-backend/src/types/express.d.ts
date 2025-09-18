import { User } from '../users/entities/user.entity';

declare module 'express-serve-static-core' {
  interface Request {
    user?: User; // or `any` if you don’t have a User type yet
    orgId?: string;
  }
}
