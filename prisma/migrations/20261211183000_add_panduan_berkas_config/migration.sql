-- CreateTable
CREATE TABLE `panduan_berkas_config` (
    `id` CHAR(36) NOT NULL,
    `kode` VARCHAR(50) NOT NULL,
    `judul_transkrip` VARCHAR(200) NOT NULL,
    `catatan_transkrip_json` TEXT NOT NULL,
    `judul_pks` VARCHAR(200) NOT NULL,
    `catatan_pks_json` TEXT NOT NULL,
    `updated_by_user_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `panduan_berkas_config_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
