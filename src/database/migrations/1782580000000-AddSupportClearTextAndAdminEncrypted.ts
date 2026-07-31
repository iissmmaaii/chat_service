import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSupportClearTextAndAdminEncrypted1782580000000 implements MigrationInterface {
  name = 'AddSupportClearTextAndAdminEncrypted1782580000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD "message_mode" character varying(30) NOT NULL DEFAULT 'ENCRYPTED'`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD "clear_text" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ADD "handoff_replay_of_message_id" uuid`,
    );

    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "sender_key_id" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "ciphertext" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "ciphertext_sha256" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "nonce_base64" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "sender_signature_base64" DROP NOT NULL`,
    );

    await queryRunner.query(
      `CREATE INDEX "idx_chat_messages_message_mode" ON "chat_messages" ("message_mode")`,
    );

    await queryRunner.query(`CREATE TABLE "chat_support_sessions" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "conversation_id" uuid NOT NULL,
      "customer_user_id" uuid NOT NULL,
      "bot_user_id" uuid NOT NULL,
      "assigned_admin_user_id" uuid,
      "state" character varying(30) NOT NULL,
      "handoff_reason" character varying(100),
      "last_ai_confidence" double precision,
      "ai_summary" text,
      "handoff_source_client_message_id" character varying(100),
      "handoff_source_message_id" uuid,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "closed_at" TIMESTAMP WITH TIME ZONE,
      CONSTRAINT "uk_chat_support_sessions_conversation" UNIQUE ("conversation_id"),
      CONSTRAINT "pk_chat_support_sessions" PRIMARY KEY ("id")
    )`);

    await queryRunner.query(
      `CREATE INDEX "idx_chat_support_sessions_customer_user_id" ON "chat_support_sessions" ("customer_user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_support_sessions_state" ON "chat_support_sessions" ("state")`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_support_sessions_assigned_admin_user_id" ON "chat_support_sessions" ("assigned_admin_user_id")`,
    );

    await queryRunner.query(
      `ALTER TABLE "chat_support_sessions" ADD CONSTRAINT "fk_chat_support_sessions_conversation" FOREIGN KEY ("conversation_id") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_support_sessions" DROP CONSTRAINT "fk_chat_support_sessions_conversation"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_support_sessions_assigned_admin_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_support_sessions_state"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_support_sessions_customer_user_id"`,
    );
    await queryRunner.query(`DROP TABLE "chat_support_sessions"`);

    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_messages_message_mode"`,
    );
    await queryRunner.query(
      `UPDATE "chat_messages" SET "sender_key_id" = '00000000-0000-0000-0000-000000000000' WHERE "sender_key_id" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "chat_messages" SET "ciphertext" = '' WHERE "ciphertext" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "chat_messages" SET "ciphertext_sha256" = '' WHERE "ciphertext_sha256" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "chat_messages" SET "nonce_base64" = '' WHERE "nonce_base64" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "chat_messages" SET "sender_signature_base64" = '' WHERE "sender_signature_base64" IS NULL`,
    );

    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "sender_key_id" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "ciphertext" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "ciphertext_sha256" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "nonce_base64" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" ALTER COLUMN "sender_signature_base64" SET NOT NULL`,
    );

    await queryRunner.query(
      `ALTER TABLE "chat_messages" DROP COLUMN "handoff_replay_of_message_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" DROP COLUMN "clear_text"`,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_messages" DROP COLUMN "message_mode"`,
    );
  }
}
