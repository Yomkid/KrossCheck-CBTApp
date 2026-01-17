// src/auth/decorators/current-user.decorator.ts
// import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// export const CurrentUser = createParamDecorator(
//   (_data: unknown, ctx: ExecutionContext) => {
//     const request = ctx.switchToHttp().getRequest();
//     return request.user;
//   },
// );

// src/auth/decorators/current-user.decorator.ts

import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {  // ✅ Changed from _data to data
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return null;
    }

    // ✅ If data parameter is provided (e.g., 'id'), return only that property
    if (data) {
      return user[data];
    }

    // ✅ Otherwise, return the entire user object
    return user;
  },
);