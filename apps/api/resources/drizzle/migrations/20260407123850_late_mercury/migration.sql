CREATE TABLE "action_logs" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"source" text NOT NULL,
	"level" text NOT NULL,
	"actor_type" text,
	"actor_id" text,
	"summary" text NOT NULL,
	"payload" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"provider" text NOT NULL,
	"provider_key" text NOT NULL,
	"resource_key" text NOT NULL,
	"resource_role" text,
	"resource_type" text,
	"resource_id" text,
	"actor_type" text,
	"actor_id" text,
	"original_file_name" text,
	"size_bytes" integer,
	"mime_type" text,
	"file_hash" text,
	"metadata" jsonb DEFAULT '{}' NOT NULL,
	"provider_etag" text,
	"uploaded_at" timestamp,
	"validated_at" timestamp,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "storage_objects" (
	"id" uuid PRIMARY KEY,
	"loid" bigint NOT NULL UNIQUE,
	"mime_type" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rocket_models" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"name" text NOT NULL,
	"company" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rockets" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"name" text NOT NULL,
	"model_id" uuid NOT NULL,
	"actor_type" text,
	"actor_id" uuid,
	"image_media_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_accounts" (
	"id" text PRIMARY KEY,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_jwks_keys" (
	"id" text PRIMARY KEY,
	"public_key" text NOT NULL,
	"private_key" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "staff_sessions" (
	"id" text PRIMARY KEY,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL UNIQUE,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"roles" text[] DEFAULT '{}'::text[] NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff_verifications" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "action_logs_created_at_idx" ON "action_logs" ("created_at");--> statement-breakpoint
CREATE INDEX "action_logs_source_idx" ON "action_logs" ("source");--> statement-breakpoint
CREATE UNIQUE INDEX "media_provider_provider_key_active_unique" ON "media" ("provider","provider_key") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "media_created_at_idx" ON "media" ("created_at");--> statement-breakpoint
CREATE INDEX "media_resource_idx" ON "media" ("resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "rocket_models_name_company_idx" ON "rocket_models" ("name","company");--> statement-breakpoint
CREATE INDEX "rockets_model_id_idx" ON "rockets" ("model_id");--> statement-breakpoint
CREATE INDEX "rockets_actor_idx" ON "rockets" ("actor_type","actor_id");--> statement-breakpoint
CREATE INDEX "staff_account_userId_idx" ON "staff_accounts" ("user_id");--> statement-breakpoint
CREATE INDEX "staff_session_userId_idx" ON "staff_sessions" ("user_id");--> statement-breakpoint
CREATE INDEX "staff_verification_identifier_idx" ON "staff_verifications" ("identifier");--> statement-breakpoint
ALTER TABLE "rockets" ADD CONSTRAINT "rockets_model_id_rocket_models_id_fkey" FOREIGN KEY ("model_id") REFERENCES "rocket_models"("id");--> statement-breakpoint
ALTER TABLE "rockets" ADD CONSTRAINT "rockets_image_media_id_media_id_fkey" FOREIGN KEY ("image_media_id") REFERENCES "media"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "staff_accounts" ADD CONSTRAINT "staff_accounts_user_id_staff_id_fkey" FOREIGN KEY ("user_id") REFERENCES "staff"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "staff_sessions" ADD CONSTRAINT "staff_sessions_user_id_staff_id_fkey" FOREIGN KEY ("user_id") REFERENCES "staff"("id") ON DELETE CASCADE;