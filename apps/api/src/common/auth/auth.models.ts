/** Permission tuple exposed to clients and mirrored in SPA ACL checks. */
export type AclPermissionString = [string, Record<string, string>?];

export interface AclDefinition {
  acl?: AclPermissionString[];
}

export interface AclRequest {
  acl?: AclPermissionString[];
}
