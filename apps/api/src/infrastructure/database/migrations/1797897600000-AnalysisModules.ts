import { MigrationInterface, QueryRunner } from 'typeorm';

export class AnalysisModules1797897600000 implements MigrationInterface {
  public readonly name = 'AnalysisModules1797897600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "analyses"
      ADD COLUMN "modules" varchar(20)[] NOT NULL DEFAULT '{}'
    `);
    // Security was the only module until now
    await queryRunner.query(`
      UPDATE "analyses" SET "modules" = '{security}' WHERE "status" = 'completed'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "findings" WHERE "module" = 'seo'`);
    await queryRunner.query(`ALTER TABLE "analyses" DROP COLUMN "modules"`);
  }
}
