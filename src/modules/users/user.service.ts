/**
 * src/modules/users/user.service.ts
 *
 * User domain service.
 */

import { userRepository } from "../../shared/container";
import { AppError } from "../../shared/errors/app-error";
import { ErrorCodes } from "../../shared/errors/error-codes";
import type { UserRepository } from "./user.repository";
import type { PublicUserProfile } from "./user.types";

export class UserService {
  constructor(
    private readonly users: UserRepository
  ) {}

  async getCurrentUser(
    userId: string
  ): Promise<PublicUserProfile> {
    const user = await this.users.findById(userId);

    if (!user) {
      throw new AppError(
        "User not found",
        404,
        ErrorCodes.USER_NOT_FOUND
      );
    }

    const { passwordHash, ...safeUser } = user;
    void passwordHash;

    return {
      ...safeUser,
      profilePhotoUrl: user.profilePhoto?.url ?? null,
    };
  }
}

export const userService = new UserService(userRepository);
