import { UserRole } from '@shop-os/shared-types';

/** Authenticated user attached to the request after JWT validation. */
export interface AuthenticatedUser {
  userId: string;
  tenantId: string;
  role: UserRole;
  shopId?: string;
}
