import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateChatServiceSchema1781371810654 implements MigrationInterface {
  name = 'CreateChatServiceSchema1781371810654';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "chat_user_public_keys" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "event_id" character varying(100) NOT NULL, "user_id" uuid NOT NULL, "key_id" uuid NOT NULL, "public_key_hash" character varying(128) NOT NULL, "public_key_pem" text NOT NULL, "status" character varying(30) NOT NULL DEFAULT 'ACTIVE', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "uk_chat_user_public_keys_user_key" UNIQUE ("user_id", "key_id"), CONSTRAINT "uk_chat_user_public_keys_event_id" UNIQUE ("event_id"), CONSTRAINT "pk_chat_user_public_keys" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_user_public_keys_created_at" ON "chat_user_public_keys"  ("created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_user_public_keys_status" ON "chat_user_public_keys"  ("status") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_user_public_keys_user_id" ON "chat_user_public_keys"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "chat_conversation_participants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "conversation_id" uuid NOT NULL, "user_id" uuid NOT NULL, "role" character varying(30) NOT NULL, "joined_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "left_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uk_chat_conversation_participants_conversation_user" UNIQUE ("conversation_id", "user_id"), CONSTRAINT "pk_chat_conversation_participants" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_conversation_participants_conversation_id" ON "chat_conversation_participants"  ("conversation_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_conversation_participants_user_id" ON "chat_conversation_participants"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "chat_conversations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying(30) NOT NULL, "status" character varying(30) NOT NULL, "created_by_user_id" uuid NOT NULL, "pair_key" character varying(100), "last_message_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "uk_chat_conversations_pair_key" UNIQUE ("pair_key"), CONSTRAINT "pk_chat_conversations" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_conversations_last_message_at" ON "chat_conversations"  ("last_message_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_conversations_created_by_user_id" ON "chat_conversations"  ("created_by_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_conversations_status" ON "chat_conversations"  ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "chat_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "conversation_id" uuid NOT NULL, "sender_user_id" uuid NOT NULL, "sender_key_id" uuid NOT NULL, "client_message_id" character varying(100) NOT NULL, "ciphertext" text NOT NULL, "ciphertext_sha256" character varying(100) NOT NULL, "nonce_base64" character varying(200) NOT NULL, "sender_signature_base64" text NOT NULL, "status" character varying(30) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "uk_chat_messages_sender_client_message" UNIQUE ("sender_user_id", "client_message_id"), CONSTRAINT "pk_chat_messages" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_messages_sender_user_id" ON "chat_messages"  ("sender_user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "idx_chat_messages_conversation_id_created_at" ON "chat_messages"  ("conversation_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "chat_conversation_participants" ADD CONSTRAINT "fk_chat_conversation_participants_conversation" FOREIGN KEY ("conversation_id") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "chat_conversation_participants" DROP CONSTRAINT "fk_chat_conversation_participants_conversation"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_messages_conversation_id_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_messages_sender_user_id"`,
    );
    await queryRunner.query(`DROP TABLE "chat_messages"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_conversations_status"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_conversations_created_by_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_conversations_last_message_at"`,
    );
    await queryRunner.query(`DROP TABLE "chat_conversations"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_conversation_participants_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_conversation_participants_conversation_id"`,
    );
    await queryRunner.query(`DROP TABLE "chat_conversation_participants"`);
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_user_public_keys_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_user_public_keys_status"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."idx_chat_user_public_keys_created_at"`,
    );
    await queryRunner.query(`DROP TABLE "chat_user_public_keys"`);
  }
}
