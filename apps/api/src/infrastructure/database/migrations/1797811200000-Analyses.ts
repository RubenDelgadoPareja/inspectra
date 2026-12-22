import { MigrationInterface, QueryRunner } from 'typeorm';

export class Analyses1797811200000 implements MigrationInterface {
  public readonly name = 'Analyses1797811200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "analyses" (
        "id" uuid PRIMARY KEY,
        "website_id" uuid NOT NULL REFERENCES "websites" ("id") ON DELETE CASCADE,
        "status" varchar(20) NOT NULL
          CHECK ("status" IN ('pending', 'running', 'completed', 'failed')),
        "failure_reason" varchar(40),
        "final_url" text,
        "status_code" integer,
        "created_at" timestamptz NOT NULL,
        "started_at" timestamptz,
        "completed_at" timestamptz
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_analyses_active_website" ON "analyses" ("website_id")
      WHERE status IN ('pending', 'running')
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_analyses_website_created"
      ON "analyses" ("website_id", "created_at")
    `);
    await queryRunner.query(`
      CREATE TABLE "findings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "analysis_id" uuid NOT NULL REFERENCES "analyses" ("id") ON DELETE CASCADE,
        "module" varchar(20) NOT NULL,
        "key" varchar(100) NOT NULL,
        "severity" varchar(20) NOT NULL,
        "title" text NOT NULL,
        "description" text NOT NULL,
        "impact" text NOT NULL,
        "recommendation" text NOT NULL,
        "reference_url" text NOT NULL,
        "evidence" text
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "idx_findings_analysis_id" ON "findings" ("analysis_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "findings"`);
    await queryRunner.query(`DROP TABLE "analyses"`);
  }
}
