import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { implement } from "@orpc/server";

import { ActionLogService } from "~/common/action-log/action-log.service";
import { actionLogsAdminRouter } from "~/common/action-log/admin/action-log.admin.router";
import { ActionLogRepository } from "~/common/action-log/persistors/action-log.repository";
import { withAuthFactory } from "~/common/auth/auth.helpers";
import { authzMiddlewareFactory } from "~/common/auth/authz.middleware";
import { getConfig } from "~/common/config";
import { type Db } from "~/common/database/db";
import { emailsAdminRouter } from "~/common/email/admin/emails.admin.router";
import { getGlobalEmailTemplateRegistry } from "~/common/email/email-registry";
import { EmailConfigSchema } from "~/common/email/email.config";
import { EmailService } from "~/common/email/email.service";
import { NoopEmailProvider } from "~/common/email/providers/noop/noop.provider";
import { SesV2EmailProvider } from "~/common/email/providers/sesv2/sesv2.provider";
import { HttpConfigSchema } from "~/common/http/http.config";
import { createHandlerOptions } from "~/common/http/orpc.helpers";
import { storageAdminRouter } from "~/common/storage/admin/storage.admin.router";
import { StorageAdminService } from "~/common/storage/admin/storage.admin.service";
import { mediaAdminRouter } from "~/common/storage/media/admin/media.admin.router";
import { MediaAdminService } from "~/common/storage/media/admin/media.admin.service";
import { MediaService } from "~/common/storage/media/media.service";
import { MediaRepository } from "~/common/storage/media/persistors/media.repository";
import { FilesystemStorageProvider } from "~/common/storage/providers/fs/fs.storage.provider";
import { PostgresStorageProvider } from "~/common/storage/providers/postgres/postgres.storage.provider";
import { S3StorageProvider } from "~/common/storage/providers/s3/s3.storage.provider";
import { healthRouter } from "~/modules/health/health.router";
import { rocketsAdminRouter } from "~/modules/rockets/admin/rockets.admin.router";
import { RocketsRepository } from "~/modules/rockets/persistors/rockets.repository";
import { RocketsService } from "~/modules/rockets/rockets.service";
import { staffAdminRouter } from "~/modules/staff/admin/staff.admin.router";
import { createStaffAuthnMiddleware } from "~/modules/staff/auth/staff-authn.middleware";
import { createStaffAuth } from "~/modules/staff/auth/staff-better-auth";
import { StaffRepository } from "~/modules/staff/persistors/staff.repository";
import { StaffService } from "~/modules/staff/staff.service";

import { adminContractRouter } from "~/admin.contract";

import { StorageService } from "./common/storage/storage.service";

export function routerFactory(database: Db, httpConfig = getConfig(HttpConfigSchema)) {
  const staffRepository = new StaffRepository(database);
  const actionLogService = new ActionLogService(new ActionLogRepository(database));
  const emailService = new EmailService(
    [new SesV2EmailProvider(), new NoopEmailProvider()],
    getConfig(EmailConfigSchema),
    getGlobalEmailTemplateRegistry(),
    actionLogService
  );

  const staffAuthHandler = createStaffAuth(database, emailService, {
    callbackURL: httpConfig.http.adminUrl,
    basePath: `${httpConfig.http.apiAdminPrefix}${httpConfig.http.apiAuthPrefix}`,
    baseURL: httpConfig.http.apiDomain,
    trustedOrigins: [httpConfig.http.adminUrl].map((url) => new URL(url).origin),
  });
  const staffService = new StaffService(staffRepository, staffAuthHandler);

  const storageService = new StorageService([
    new PostgresStorageProvider(database),
    new FilesystemStorageProvider(),
    new S3StorageProvider(),
  ]);
  const mediaService = new MediaService(storageService, new MediaRepository(database));
  const mediaAdminService = new MediaAdminService(mediaService, actionLogService);
  const storageAdminService = new StorageAdminService(storageService);
  const rocketsService = new RocketsService(new RocketsRepository(database));

  const withAdminAuthn = withAuthFactory(
    createStaffAuthnMiddleware(),
    authzMiddlewareFactory(staffService)
  );

  const adminRouter = implement(adminContractRouter).router({
    actionLogs: actionLogsAdminRouter(actionLogService, withAdminAuthn),
    health: healthRouter,
    staff: staffAdminRouter(staffService, withAdminAuthn),
    emails: emailsAdminRouter(emailService, withAdminAuthn),
    media: mediaAdminRouter(mediaAdminService, withAdminAuthn),
    rockets: rocketsAdminRouter(rocketsService, withAdminAuthn),
    storage: storageAdminRouter(storageAdminService, withAdminAuthn),
  });

  return {
    adminHandler: new OpenAPIHandler(adminRouter, createHandlerOptions()),
    staffAuthHandler,
  };
}
