-- AlterTable
ALTER TABLE `berkas_akhir`
    ADD COLUMN `presentasi_url` VARCHAR(255) NULL AFTER `transkrip_uploaded_at`,
    ADD COLUMN `presentasi_uploaded_at` DATETIME(3) NULL AFTER `presentasi_url`;
