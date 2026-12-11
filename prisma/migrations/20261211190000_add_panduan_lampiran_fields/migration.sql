-- AlterTable
ALTER TABLE `panduan_berkas_config`
    ADD COLUMN `pedoman_url` VARCHAR(500) NULL,
    ADD COLUMN `pedoman_nama` VARCHAR(200) NULL,
    ADD COLUMN `pedoman_deskripsi` VARCHAR(300) NULL,
    ADD COLUMN `contoh_pks_url` VARCHAR(500) NULL,
    ADD COLUMN `contoh_pks_nama` VARCHAR(200) NULL,
    ADD COLUMN `contoh_pks_deskripsi` VARCHAR(300) NULL;
