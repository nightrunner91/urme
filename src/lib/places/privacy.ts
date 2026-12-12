export type ProfileVisibility = {
  handle: string | null;
  isPublic: boolean;
};

export type PublicIdentityInput = {
  name: string;
  handle: string | null;
  email?: string;
  isPublic?: boolean;
  createdAt?: Date;
};

export type PublicIdentity = {
  name: string;
  handle: string;
};

const HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,22}[a-z0-9])?$/;

/**
 * Handles are stored lowercase. A route parameter may arrive with mixed case
 * or whitespace, so normalise it before looking the profile up.
 */
export function normalizeProfileHandle(raw: string): string | null {
  const handle = raw.trim().toLowerCase();

  return HANDLE_PATTERN.test(handle) ? handle : null;
}

/**
 * A profile is readable only when its owner opted in and set a handle.
 * The toggle alone is not enough: without a handle there is no address.
 */
export function canViewPublicProfile(profile: ProfileVisibility): boolean {
  return profile.isPublic && profile.handle !== null;
}

/**
 * Everything the public profile is allowed to know about its owner.
 * Building the public view through this function keeps email, session state
 * and the privacy switch itself out of the rendered page.
 */
export function toPublicIdentity(profile: PublicIdentityInput): PublicIdentity {
  if (!profile.handle) {
    throw new Error("A public profile needs a handle");
  }

  return {
    name: profile.name,
    handle: profile.handle,
  };
}
