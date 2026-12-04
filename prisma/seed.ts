import { Prisma, PrismaClient, RoleUser } from "@prisma/client";

const prisma = new PrismaClient();

const SSO_ACCOUNTS = [
  {
    key: "admin",
    ssoSub: "seed-sso-admin-rpl",
    email: "admin.rpl@upi.edu",
    nama: "Admin Prodi RPL",
    nipNim: "199501102020121003",
    role: RoleUser.ADMIN,
    ssoRawRole: "Admin",
  },
  {
    key: "kaprodi",
    ssoSub: "seed-sso-kaprodi-iqbal",
    email: "iqbal@upi.edu",
    nama: "Dr. Iqbal Al-Farisi, M.Kom.",
    nipNim: "198204152008121002",
    role: RoleUser.KAPRODI,
    ssoRawRole: "Kaprodi",
  },
  {
    key: "mahasiswa",
    ssoSub: "seed-sso-mhs-rpl",
    email: "mahasiswa.rpl@students.upi.edu",
    nama: "Mahasiswa RPL",
    nipNim: "2105001",
    role: RoleUser.MAHASISWA,
    ssoRawRole: "Mahasiswa",
  },
  {
    key: "raditya",
    ssoSub: "seed-sso-dosen-raditya",
    email: "raditya@upi.edu",
    nama: "Raditya Muhammad, S.T., M.T.",
    nipNim: "198907192016031002",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "budi",
    ssoSub: "seed-sso-dosen-budi",
    email: "budi.santoso@upi.edu",
    nama: "Budi Santoso, M.Kom.",
    nipNim: "199102142019031003",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "sitiRahma",
    ssoSub: "seed-sso-dosen-siti-rahma",
    email: "siti.rahma@upi.edu",
    nama: "Siti Rahma, M.T.",
    nipNim: "199401222022032001",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "dian",
    ssoSub: "seed-sso-dosen-dian",
    email: "dian.anggraini@upi.edu",
    nama: "Dian Anggraini, M.T.",
    nipNim: "198803122015042001",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "dewi",
    ssoSub: "seed-sso-dosen-dewi",
    email: "dewi.lestari@upi.edu",
    nama: "Dewi Lestari, M.T.",
    nipNim: "199205282020122004",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "indira",
    ssoSub: "seed-sso-dosen-indira",
    email: "indira@upi.edu",
    nama: "Indira Nareswari Syawandari, M.Kom.",
    nipNim: "199008212018032001",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "yulia",
    ssoSub: "seed-sso-dosen-yulia",
    email: "yulia.retnowati@upi.edu",
    nama: "Yulia Retnowati, S.Pd., M.T.",
    nipNim: "198711042014042001",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
  {
    key: "asyifa",
    ssoSub: "seed-sso-dosen-asyifa",
    email: "asyifa@upi.edu",
    nama: "Asyifa Imanda Septiani, M.Kom.",
    nipNim: "199309152021032002",
    role: RoleUser.DOSEN,
    ssoRawRole: "Dosen",
  },
] as const;

type SsoAccountKey = (typeof SSO_ACCOUNTS)[number]["key"];
type DosenAccountKey = Exclude<SsoAccountKey, "admin" | "mahasiswa">;

const MATAKULIAH_SPECS: ReadonlyArray<{
  kodeMk: string;
  namaMk: string;
  sks: number;
  dosenKey: DosenAccountKey;
}> = [
  {
    kodeMk: "RL500",
    namaMk: "PEMBELAJARAN MESIN",
    sks: 4,
    dosenKey: "yulia",
  },
  {
    kodeMk: "RL501",
    namaMk: "TEXT DAN WEB MINING",
    sks: 4,
    dosenKey: "yulia",
  },
  {
    kodeMk: "RL505",
    namaMk: "PENGEMBANGAN APLIKASI MEDIA INTERAKTIF",
    sks: 4,
    dosenKey: "dewi",
  },
  {
    kodeMk: "RL506",
    namaMk: "PENGEMBANGAN GAME",
    sks: 4,
    dosenKey: "dewi",
  },
  {
    kodeMk: "RL510",
    namaMk: "KONSTRUKSI PERANGKAT LUNAK",
    sks: 4,
    dosenKey: "raditya",
  },
  {
    kodeMk: "RL511",
    namaMk: "DESAIN INTERAKSI PENGGUNA",
    sks: 4,
    dosenKey: "indira",
  },
  {
    kodeMk: "KA591",
    namaMk: "SKRIPSI",
    sks: 6,
    dosenKey: "kaprodi",
  },
  {
    kodeMk: "KA592",
    namaMk: "ARTIKEL ILMIAH",
    sks: 6,
    dosenKey: "kaprodi",
  },
  {
    kodeMk: "KA593",
    namaMk: "PROTOTYPE MENENGAH PRODUK INDUSTRI",
    sks: 6,
    dosenKey: "raditya",
  },
  {
    kodeMk: "KA594",
    namaMk: "PROYEK SENI MONUMENTAL TINGKAT DASAR",
    sks: 6,
    dosenKey: "indira",
  },
  {
    kodeMk: "KA595",
    namaMk: "PROYEK SENI DESAIN",
    sks: 6,
    dosenKey: "asyifa",
  },
  {
    kodeMk: "KA596",
    namaMk: "PROYEK TEKNOLOGI TEPAT GUNA",
    sks: 6,
    dosenKey: "budi",
  },
  {
    kodeMk: "KA597",
    namaMk: "PROYEK TEKNOLOGI KEPENDIDIKAN",
    sks: 6,
    dosenKey: "dian",
  },
  {
    kodeMk: "KA598",
    namaMk: "PROYEK PRODUK BISNIS",
    sks: 6,
    dosenKey: "asyifa",
  },
  {
    kodeMk: "KA599",
    namaMk: "PROYEK PRODUK KREATIF SARJANA",
    sks: 6,
    dosenKey: "sitiRahma",
  },
  {
    kodeMk: "KA600",
    namaMk: "PORTOFOLIO PENCAPAIAN PRESTASI",
    sks: 6,
    dosenKey: "budi",
  },
];

function buildDefaultRubriks(namaMk: string) {
  return [
    {
      namaKomponen: `Penguasaan Kompetensi Inti ${namaMk}`,
      deskripsiKomponen:
        "Kesesuaian luaran kegiatan magang/MBKM terhadap capaian pembelajaran utama mata kuliah.",
      bobotPersen: "40.00",
      urutan: 1,
    },
    {
      namaKomponen: "Kualitas Implementasi dan Penyelesaian Target",
      deskripsiKomponen:
        "Konsistensi progres, kualitas artefak/produk, serta ketepatan penyelesaian target kegiatan.",
      bobotPersen: "35.00",
      urutan: 2,
    },
    {
      namaKomponen: "Dokumentasi, Pelaporan, dan Komunikasi Teknis",
      deskripsiKomponen:
        "Kelengkapan dokumentasi laporan akhir, bukti pendukung, dan evaluasi capaian.",
      bobotPersen: "25.00",
      urutan: 3,
    },
  ] as const;
}

async function upsertSeedUser(input: {
  ssoSub: string;
  email: string;
  nama: string;
  nipNim: string;
  role: RoleUser;
  ssoRawRole: string;
  now: Date;
}) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ ssoSub: input.ssoSub }, { email: input.email }],
    },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        email: input.email,
        nama: input.nama,
        nipNim: input.nipNim,
        role: input.role,
        ssoRawRole: input.ssoRawRole,
      },
    });
  }

  return prisma.user.create({
    data: {
      ssoSub: input.ssoSub,
      email: input.email,
      nama: input.nama,
      nipNim: input.nipNim,
      role: input.role,
      ssoRawRole: input.ssoRawRole,
      lastLoginAt: input.now,
    },
  });
}

async function upsertSeedDosen(input: {
  userId: string;
  nip: string;
  namaBergelar: string;
}) {
  const existing = await prisma.dosen.findFirst({
    where: {
      OR: [{ userId: input.userId }, { nip: input.nip }],
    },
  });

  if (existing) {
    return prisma.dosen.update({
      where: { id: existing.id },
      data: {
        userId: input.userId,
        nip: input.nip,
        namaBergelar: input.namaBergelar,
        statusAktif: true,
      },
    });
  }

  return prisma.dosen.create({
    data: {
      userId: input.userId,
      nip: input.nip,
      namaBergelar: input.namaBergelar,
      statusAktif: true,
    },
  });
}

async function main(): Promise<void> {
  const now = new Date();

  // 1. Bersihkan HANYA data transaksi testing mahasiswa (tanpa menghapus lowongan & logo instansi).
  await prisma.nilaiRubrikMahasiswa.deleteMany();
  await prisma.konversiMataKuliah.deleteMany();
  await prisma.berkasAkhir.deleteMany();
  await prisma.logbook.deleteMany();
  await prisma.dokumenSk.deleteMany();
  await prisma.pendataanMagang.deleteMany();
  await prisma.lamaranLowongan.deleteMany();
  await prisma.storedFile.deleteMany({
    where: {
      category: { not: "logo-instansi" },
    },
  });
  await prisma.lowonganMagang.updateMany({
    data: { jumlahPelamar: 0 },
  });

  // 2. Sinkronkan hanya akun-akun resmi sesuai SSO.
  const dosenByKey = new Map<string, { id: string }>();

  for (const acc of SSO_ACCOUNTS) {
    const user = await upsertSeedUser({
      ssoSub: acc.ssoSub,
      email: acc.email,
      nama: acc.nama,
      nipNim: acc.nipNim,
      role: acc.role,
      ssoRawRole: acc.ssoRawRole,
      now,
    });

    if (acc.role === RoleUser.MAHASISWA) {
      const existingMhs = await prisma.mahasiswa.findFirst({
        where: {
          OR: [{ userId: user.id }, { nim: acc.nipNim }],
        },
      });
      if (existingMhs) {
        await prisma.mahasiswa.update({
          where: { id: existingMhs.id },
          data: {
            userId: user.id,
            nim: acc.nipNim,
            prodi: "Rekayasa Perangkat Lunak",
            angkatan: 2021,
            statusAktif: true,
          },
        });
      } else {
        await prisma.mahasiswa.create({
          data: {
            userId: user.id,
            nim: acc.nipNim,
            prodi: "Rekayasa Perangkat Lunak",
            angkatan: 2021,
            statusAktif: true,
          },
        });
      }
    }

    if (acc.role === RoleUser.DOSEN || acc.role === RoleUser.KAPRODI) {
      const dosen = await upsertSeedDosen({
        userId: user.id,
        nip: acc.nipNim,
        namaBergelar: acc.nama,
      });
      dosenByKey.set(acc.key, { id: dosen.id });
    }
  }

  // 3. Seed periode semester master (1 aktif untuk form pendataan).
  await prisma.periodeSemester.upsert({
    where: { kodeSemester: "20252" },
    update: {
      namaSemester: "Genap 2025/2026",
      jenisSemester: "GENAP",
      isAktif: false,
      tanggalMulai: new Date("2026-02-02"),
      tanggalSelesai: new Date("2026-07-15"),
    },
    create: {
      kodeSemester: "20252",
      namaSemester: "Genap 2025/2026",
      jenisSemester: "GENAP",
      isAktif: false,
      tanggalMulai: new Date("2026-02-02"),
      tanggalSelesai: new Date("2026-07-15"),
    },
  });

  await prisma.periodeSemester.upsert({
    where: { kodeSemester: "20261" },
    update: {
      namaSemester: "Ganjil 2026/2027",
      jenisSemester: "GANJIL",
      isAktif: true,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2027-01-31"),
    },
    create: {
      kodeSemester: "20261",
      namaSemester: "Ganjil 2026/2027",
      jenisSemester: "GANJIL",
      isAktif: true,
      tanggalMulai: new Date("2026-09-01"),
      tanggalSelesai: new Date("2027-01-31"),
    },
  });

  // 4. Hapus mata kuliah lama yang tidak ada di daftar 16 MK resmi, lalu upsert 16 MK baru + rubrik default (100%).
  const validKodeMks = MATAKULIAH_SPECS.map((m) => m.kodeMk);
  await prisma.mataKuliah.deleteMany({
    where: {
      kodeMk: { notIn: validKodeMks },
    },
  });

  for (const spec of MATAKULIAH_SPECS) {
    const dosen = dosenByKey.get(spec.dosenKey);
    if (!dosen) {
      throw new Error(`Profil dosen untuk ${spec.dosenKey} tidak ditemukan.`);
    }

    const mk = await prisma.mataKuliah.upsert({
      where: { kodeMk: spec.kodeMk },
      update: {
        dosenPengampuId: dosen.id,
        namaMk: spec.namaMk,
        sks: spec.sks,
        isKonversiMbkm: true,
      },
      create: {
        dosenPengampuId: dosen.id,
        kodeMk: spec.kodeMk,
        namaMk: spec.namaMk,
        sks: spec.sks,
        isKonversiMbkm: true,
      },
    });

    await prisma.komponenRubrikMk.deleteMany({
      where: { matakuliahId: mk.id },
    });

    await prisma.komponenRubrikMk.createMany({
      data: buildDefaultRubriks(spec.namaMk).map((r) => ({
        matakuliahId: mk.id,
        namaKomponen: r.namaKomponen,
        deskripsiKomponen: r.deskripsiKomponen,
        bobotPersen: new Prisma.Decimal(r.bobotPersen),
        urutan: r.urutan,
      })),
    });
  }

  // 5. Hapus akun dummy lama yang tidak ada di SSO (bila ada).
  const validEmails = SSO_ACCOUNTS.map((a) => a.email);
  const staleUsers = await prisma.user.findMany({
    where: { email: { notIn: validEmails } },
    select: { id: true },
  });
  const staleUserIds = staleUsers.map((u) => u.id);

  if (staleUserIds.length > 0) {
    await prisma.mahasiswa.deleteMany({
      where: { userId: { in: staleUserIds } },
    });
    await prisma.dosen.deleteMany({
      where: { userId: { in: staleUserIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: staleUserIds } },
    });
  }

  const counts = await Promise.all([
    prisma.user.count(),
    prisma.mahasiswa.count(),
    prisma.dosen.count(),
    prisma.periodeSemester.count(),
    prisma.mataKuliah.count(),
    prisma.komponenRubrikMk.count(),
    prisma.lowonganMagang.count(),
    prisma.lamaranLowongan.count(),
    prisma.pendataanMagang.count(),
    prisma.dokumenSk.count(),
    prisma.logbook.count(),
    prisma.berkasAkhir.count(),
    prisma.konversiMataKuliah.count(),
    prisma.nilaiRubrikMahasiswa.count(),
    prisma.storedFile.count(),
  ]);

  console.log("Seeding 16 MK resmi + reset transaksi mahasiswa (lowongan dipertahankan) selesai:", {
    users: counts[0],
    mahasiswa: counts[1],
    dosen: counts[2],
    periode_semester: counts[3],
    matakuliah: counts[4],
    komponen_rubrik_mk: counts[5],
    lowongan_magang: counts[6],
    lamaran_lowongan: counts[7],
    pendataan_magang: counts[8],
    dokumen_sk: counts[9],
    logbook: counts[10],
    berkas_akhir: counts[11],
    konversi_matakuliah: counts[12],
    nilai_rubrik_mahasiswa: counts[13],
    stored_files: counts[14],
  });
}

main()
  .catch((error: unknown) => {
    console.error("Gagal menjalankan seeder:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
