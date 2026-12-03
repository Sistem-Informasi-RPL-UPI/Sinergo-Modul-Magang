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

const MATAKULIAH_SPECS: ReadonlyArray<{
  kodeMk: string;
  namaMk: string;
  sks: number;
  dosenKey: Exclude<SsoAccountKey, "admin" | "mahasiswa">;
  rubriks: ReadonlyArray<{
    namaKomponen: string;
    deskripsiKomponen: string;
    bobotPersen: string;
    urutan: number;
  }>;
}> = [
  {
    kodeMk: "RL401",
    namaMk: "Praktik Industri Perangkat Lunak",
    sks: 4,
    dosenKey: "raditya",
    rubriks: [
      {
        namaKomponen: "Kualitas Arsitektur dan Implementasi Kode",
        deskripsiKomponen:
          "Keterbacaan kode, penerapan prinsip rekayasa perangkat lunak, dan kepatuhan standar tim mitra.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Ketepatan Penyelesaian Target Sprint",
        deskripsiKomponen:
          "Konsistensi pencapaian deliverable sesuai jadwal dan catatan logbook mingguan.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Komunikasi Teknis dan Dokumentasi Sistem",
        deskripsiKomponen:
          "Kelengkapan dokumentasi API, laporan akhir, dan kolaborasi dengan pembimbing lapangan.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL402",
    namaMk: "Keamanan Siber dan Jaminan Kualitas",
    sks: 3,
    dosenKey: "budi",
    rubriks: [
      {
        namaKomponen: "Pengujian Otomatis dan Deteksi Kerentanan",
        deskripsiKomponen:
          "Penerapan pengujian unit/integrasi serta identifikasi celah keamanan aplikasi.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Penerapan Standar Keamanan Aplikasi",
        deskripsiKomponen:
          "Kepatuhan terhadap validasi input, otorisasi, dan perlindungan data sensitif.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Pelaporan Audit Mutu dan Mitigasi Risiko",
        deskripsiKomponen:
          "Kedalaman analisis temuan bug serta rekomendasi perbaikan berkelanjutan.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL403",
    namaMk: "Arsitektur Cloud dan DevOps",
    sks: 3,
    dosenKey: "sitiRahma",
    rubriks: [
      {
        namaKomponen: "Otomasi Pipeline CI/CD dan Kontainerisasi",
        deskripsiKomponen:
          "Keandalan proses build, pengujian otomatis, dan deployment ke lingkungan cloud.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Pemantauan Layanan dan Observabilitas",
        deskripsiKomponen:
          "Penerapan logging, metrik kesehatan sistem, dan penanganan insiden layanan.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Dokumentasi Infrastruktur dan Efisiensi Biaya",
        deskripsiKomponen:
          "Dokumentasi topologi deployment serta evaluasi efisiensi sumber daya cloud.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL404",
    namaMk: "Manajemen Proyek Perangkat Lunak",
    sks: 3,
    dosenKey: "kaprodi",
    rubriks: [
      {
        namaKomponen: "Perencanaan Ruang Lingkup dan Jadwal Proyek",
        deskripsiKomponen:
          "Ketepatan pemecahan pekerjaan, estimasi waktu, dan penyelarasan target bisnis mitra.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Pengendalian Risiko dan Koordinasi Tim",
        deskripsiKomponen:
          "Kemampuan mengelola hambatan proyek dan koordinasi lintas peran dalam tim.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Evaluasi Retrospektif dan Pelaporan Pemangku Kepentingan",
        deskripsiKomponen:
          "Kualitas pelaporan progres mingguan dan evaluasi perbaikan proses tim.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL405",
    namaMk: "Rekayasa Pengujian Perangkat Lunak",
    sks: 3,
    dosenKey: "dian",
    rubriks: [
      {
        namaKomponen: "Perancangan Kasus Uji dan Cakupan Pengujian",
        deskripsiKomponen:
          "Kelengkapan skenario pengujian fungsional, batas input, dan kasus negatif.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Eksekusi Pengujian dan Pelacakan Cacat",
        deskripsiKomponen:
          "Ketelitian pelaporan bug, reproduksi masalah, dan verifikasi perbaikan.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Dokumentasi Hasil Pengujian dan UAT",
        deskripsiKomponen:
          "Kualitas laporan pengujian akhir dan validasi kesiapan rilis sistem.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL406",
    namaMk: "Pengembangan Aplikasi Bergerak",
    sks: 3,
    dosenKey: "dewi",
    rubriks: [
      {
        namaKomponen: "Implementasi Antarmuka dan Pengalaman Pengguna Mobile",
        deskripsiKomponen:
          "Kualitas tata letak responsif, navigasi, dan performa tampilan aplikasi bergerak.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Integrasi API dan Manajemen State",
        deskripsiKomponen:
          "Keandalan komunikasi jaringan, penyimpanan lokal, serta penanganan error.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Pengujian Perangkat dan Publikasi Build",
        deskripsiKomponen:
          "Kompatibilitas lintas ukuran layar dan dokumentasi rilis aplikasi.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL407",
    namaMk: "Interaksi Manusia dan Komputer Lanjut",
    sks: 3,
    dosenKey: "indira",
    rubriks: [
      {
        namaKomponen: "Riset Pengguna dan Arsitektur Informasi",
        deskripsiKomponen:
          "Ketepatan pemetaan kebutuhan pengguna, alur tugas, dan struktur antarmuka.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Kualitas Prototipe dan Aksesibilitas Antarmuka",
        deskripsiKomponen:
          "Konsistensi sistem desain, kontras visual, dan kemudahan penggunaan.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Evaluasi Usability dan Iterasi Desain",
        deskripsiKomponen:
          "Dokumentasi pengujian kebergunaan serta tindak lanjut masukan pengguna.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL408",
    namaMk: "Analitika Data dan Rekayasa Pengetahuan",
    sks: 3,
    dosenKey: "yulia",
    rubriks: [
      {
        namaKomponen: "Pengolahan dan Pembersihan Dataset",
        deskripsiKomponen:
          "Kualitas transformasi data, penanganan anomali, dan validitas sumber data.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Pemodelan Analitik dan Evaluasi Akurasi",
        deskripsiKomponen:
          "Ketepatan metode analisis atau model prediktif beserta metrik evaluasinya.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Visualisasi Insight dan Rekomendasi Bisnis",
        deskripsiKomponen:
          "Kejelasan penyajian dashboard/laporan analitik bagi pemangku kepentingan.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
  {
    kodeMk: "RL409",
    namaMk: "Tata Kelola dan Audit Sistem Informasi",
    sks: 3,
    dosenKey: "asyifa",
    rubriks: [
      {
        namaKomponen: "Evaluasi Kepatuhan Proses dan Tata Kelola TI",
        deskripsiKomponen:
          "Ketepatan pemetaan proses operasional terhadap standar tata kelola TI.",
        bobotPersen: "40.00",
        urutan: 1,
      },
      {
        namaKomponen: "Identifikasi Risiko dan Pengendalian Internal",
        deskripsiKomponen:
          "Analisis risiko operasional, keamanan akses, dan rekomendasi mitigasi.",
        bobotPersen: "35.00",
        urutan: 2,
      },
      {
        namaKomponen: "Laporan Audit dan Rencana Tindak Lanjut",
        deskripsiKomponen:
          "Kelengkapan bukti audit serta kualitas rekomendasi perbaikan terstruktur.",
        bobotPersen: "25.00",
        urutan: 3,
      },
    ],
  },
];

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

  // 1. Bersihkan seluruh data transaksi & lowongan dummy agar database siap untuk testing input dari awal.
  await prisma.nilaiRubrikMahasiswa.deleteMany();
  await prisma.konversiMataKuliah.deleteMany();
  await prisma.berkasAkhir.deleteMany();
  await prisma.logbook.deleteMany();
  await prisma.dokumenSk.deleteMany();
  await prisma.pendataanMagang.deleteMany();
  await prisma.lamaranLowongan.deleteMany();
  await prisma.lowonganMagang.deleteMany();
  await prisma.storedFile.deleteMany();

  // 2. Sinkronkan hanya akun-akun resmi sesuai SSO.
  const userByKey = new Map<SsoAccountKey, { id: string }>();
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
    userByKey.set(acc.key, { id: user.id });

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

  // 4. Seed mata kuliah konversi (1 dosen = 1 mata kuliah) + komponen rubrik (total 100%).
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
      data: spec.rubriks.map((r) => ({
        matakuliahId: mk.id,
        namaKomponen: r.namaKomponen,
        deskripsiKomponen: r.deskripsiKomponen,
        bobotPersen: new Prisma.Decimal(r.bobotPersen),
        urutan: r.urutan,
      })),
    });
  }

  // 5. Hapus akun dummy lama (*.seed@upi.edu) beserta profil relasinya yang tidak ada di SSO.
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

  console.log("Seeding database kosongan (khusus akun SSO + master) selesai:", {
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
