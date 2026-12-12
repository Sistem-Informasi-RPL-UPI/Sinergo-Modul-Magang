import {
  StatusPendataan,
  StatusPenilaianKonversi,
  StatusValidasiLogbook,
} from "@prisma/client";
import { requireApiSession } from "@/libs/api-auth";
import { prisma } from "@/libs/prisma";
import { handleApiError } from "@/utils/api-error";
import { jsonSuccess } from "@/utils/api-response";

export interface NotificationItemDto {
  id: string;
  title: string;
  description: string;
  href: string;
  tone: "info" | "warning" | "success" | "danger";
  timestamp: string;
}

export async function GET() {
  try {
    const auth = await requireApiSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { user, mahasiswa, dosen } = auth.context;
    const items: NotificationItemDto[] = [];

    if (user.role === "MAHASISWA" && mahasiswa) {
      const pendataan = await prisma.pendataanMagang.findFirst({
        where: { mahasiswaId: mahasiswa.id },
        select: {
          id: true,
          statusPendataan: true,
          catatanRevisi: true,
          namaInstansi: true,
          verifiedAt: true,
          updatedAt: true,
          verifiedByUser: { select: { nama: true, role: true } },
          logbooks: {
            where: { statusValidasi: StatusValidasiLogbook.PERLU_REVISI },
            select: {
              id: true,
              jenisCatatan: true,
              mingguKe: true,
              catatanPembimbing: true,
              updatedAt: true,
            },
            orderBy: { updatedAt: "desc" },
            take: 3,
          },
          konversiMks: {
            where: { statusPenilaian: StatusPenilaianKonversi.DIPUBLIKASIKAN },
            select: {
              id: true,
              nilaiHuruf: true,
              publishedAt: true,
              updatedAt: true,
              matakuliah: { select: { kodeMk: true, namaMk: true } },
            },
            orderBy: { publishedAt: "desc" },
            take: 3,
          },
        },
        orderBy: { createdAt: "desc" },
      });

      if (pendataan) {
        if (pendataan.statusPendataan === StatusPendataan.PERLU_REVISI) {
          const roleLabel =
            pendataan.verifiedByUser?.role === "KAPRODI"
              ? "Kaprodi"
              : "Admin Prodi";
          items.push({
            id: `pendataan-revisi-${pendataan.id}`,
            title: `Pendataan Perlu Revisi (${roleLabel})`,
            description:
              pendataan.catatanRevisi ??
              "Silakan periksa catatan revisi pada halaman Pendataan Magang.",
            href: "/mahasiswa/pendataan",
            tone: "danger",
            timestamp: pendataan.updatedAt.toISOString(),
          });
        } else if (pendataan.statusPendataan === StatusPendataan.TERVERIFIKASI) {
          items.push({
            id: `pendataan-ok-${pendataan.id}`,
            title: "Pendataan Magang Terverifikasi",
            description: `Pendataan di ${pendataan.namaInstansi} telah disetujui.`,
            href: "/mahasiswa/pendataan",
            tone: "success",
            timestamp: (pendataan.verifiedAt ?? pendataan.updatedAt).toISOString(),
          });
        }

        for (const lb of pendataan.logbooks) {
          items.push({
            id: `logbook-revisi-${lb.id}`,
            title: `Logbook ${lb.jenisCatatan === "REKAP_BULANAN" ? `Bulan ke-${lb.mingguKe}` : `Minggu ke-${lb.mingguKe}`} Perlu Revisi`,
            description:
              lb.catatanPembimbing ??
              "Dosen pembimbing meminta perbaikan pada catatan logbook.",
            href: "/mahasiswa/logbooks",
            tone: "warning",
            timestamp: lb.updatedAt.toISOString(),
          });
        }

        for (const mk of pendataan.konversiMks) {
          items.push({
            id: `nilai-pub-${mk.id}`,
            title: `Nilai ${mk.matakuliah.kodeMk} Dipublikasikan (${mk.nilaiHuruf ?? "-"})`,
            description: `${mk.matakuliah.namaMk} telah dinilai oleh dosen pengampu.`,
            href: "/mahasiswa/berkas-akhir",
            tone: "success",
            timestamp: (mk.publishedAt ?? mk.updatedAt).toISOString(),
          });
        }
      }
    }

    if (user.role === "DOSEN" && dosen) {
      const pendingKonversi = await prisma.konversiMataKuliah.findMany({
        where: {
          statusPenilaian: StatusPenilaianKonversi.BELUM_DINILAI,
          matakuliah: { dosenPengampuId: dosen.id },
          pendataan: { statusPendataan: StatusPendataan.TERVERIFIKASI },
        },
        select: {
          id: true,
          createdAt: true,
          matakuliah: { select: { kodeMk: true, namaMk: true } },
          pendataan: {
            select: {
              mahasiswa: { select: { user: { select: { nama: true } } } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      });

      for (const mk of pendingKonversi) {
        items.push({
          id: `dosen-mk-${mk.id}`,
          title: `Pengajuan Nilai ${mk.matakuliah.kodeMk}`,
          description: `${mk.pendataan.mahasiswa.user.nama} menunggu penilaian ${mk.matakuliah.namaMk}.`,
          href: `/dosen/penilaian?konversiId=${mk.id}`,
          tone: "info",
          timestamp: mk.createdAt.toISOString(),
        });
      }
    }

    if (user.role === "ADMIN" || user.role === "KAPRODI") {
      const basePath = user.role === "KAPRODI" ? "/kaprodi" : "/admin";
      const pendingPendataans = await prisma.pendataanMagang.findMany({
        where: { statusPendataan: StatusPendataan.MENUNGGU },
        select: {
          id: true,
          namaInstansi: true,
          posisi: true,
          submittedAt: true,
          createdAt: true,
          mahasiswa: { select: { user: { select: { nama: true } } } },
        },
        orderBy: { submittedAt: "desc" },
        take: 5,
      });

      for (const p of pendingPendataans) {
        items.push({
          id: `verif-pendataan-${p.id}`,
          title: "Pendataan Menunggu Verifikasi",
          description: `${p.mahasiswa.user.nama} (${p.namaInstansi} · ${p.posisi})`,
          href: `${basePath}/verifikasis`,
          tone: "warning",
          timestamp: (p.submittedAt ?? p.createdAt).toISOString(),
        });
      }
    }

    items.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    return jsonSuccess("Notifikasi berhasil dimuat.", {
      unreadCount: items.length,
      items: items.slice(0, 12),
    });
  } catch (error: unknown) {
    return handleApiError(error, "Gagal memuat daftar notifikasi.");
  }
}
