/* global describe, it, cy, expect, Cypress */

function setSessionCookie(rawCookie) {
  const baseUrl = Cypress.config("baseUrl") || "http://localhost:3000";
  const parsedUrl = new URL(baseUrl);
  const isHttps = parsedUrl.protocol === "https:";
  const cookieName = isHttps
    ? "__Secure-next-auth.session-token"
    : "next-auth.session-token";
  const tokenValue = String(rawCookie)
    .trim()
    .replace(/^(__Secure-)?next-auth\.session-token=/i, "");

  cy.clearCookies();
  cy.setCookie(cookieName, tokenValue, {
    domain: parsedUrl.hostname,
    path: "/",
    secure: isHttps,
    httpOnly: true,
    sameSite: "lax",
  });
}

describe("Sinergo Modul Magang - System & UI Automation (Cypress)", () => {
  it("UI-01 · Guest mengakses URL root (/) tanpa login dialihkan ke /sso/login", () => {
    cy.visit("/", { failOnStatusCode: false });
    cy.url().should("include", "/sso/login");
  });

  it("UI-02 · RBAC Isolation: 4 rute peran terproteksi menolak akses tanpa sesi", () => {
    const protectedRoutes = [
      "/mahasiswa",
      "/dosen/penilaian",
      "/admin/verifikasis",
      "/kaprodi/verifikasis",
    ];

    protectedRoutes.forEach((route) => {
      cy.visit(route, { failOnStatusCode: false });
      cy.url().should("include", "/sso/login");
    });
  });

  it("UI-03 · Error Handling: /akses-ditolak (403) dan /akses-ditolak?error=OAuthCallback", () => {
    cy.visit("/akses-ditolak", { failOnStatusCode: false });
    cy.contains(/Akses Ditolak/i).should("be.visible");
    cy.contains(/Ganti Akun/i).should("be.visible");

    cy.visit("/akses-ditolak?error=OAuthCallback", { failOnStatusCode: false });
    cy.contains(/Gagal Autentikasi SSO/i).should("be.visible");
    cy.contains(/Proses masuk SSO SACIBIRU belum berhasil/i).should(
      "be.visible",
    );
  });

  it("UI-04 · Usability / Responsive: Mobile (390x844) & Desktop (1280x800) tanpa horizontal overflow", () => {
    const viewports = [
      [390, 844],
      [1280, 800],
    ];
    const pages = ["/akses-ditolak", "/sso/login"];

    viewports.forEach(([width, height]) => {
      cy.viewport(width, height);
      pages.forEach((path) => {
        cy.visit(path, { failOnStatusCode: false });
        cy.get("main").should("exist");
        cy.window().then((win) => {
          const docEl = win.document.documentElement;
          expect(docEl.scrollWidth).to.be.at.most(docEl.clientWidth);
        });
      });
    });
  });

  const roleRoutes = [
    {
      id: "UI-05",
      envKey: "MAHASISWA_COOKIE",
      role: "Mahasiswa",
      route: "/mahasiswa",
      expectedUrl: "/mahasiswa",
      label: "Beranda Mahasiswa",
      expectedText: /Beranda|Pendataan Magang|Logbook Kegiatan|Berkas Akhir/i,
    },
    {
      id: "UI-06",
      envKey: "MAHASISWA_COOKIE",
      role: "Mahasiswa",
      route: "/mahasiswa/lowongans",
      expectedUrl: "/mahasiswa/lowongans",
      label: "Semua Lowongan Magang",
      expectedHeading: "Semua Lowongan Magang",
    },
    {
      id: "UI-07",
      envKey: "MAHASISWA_COOKIE",
      role: "Mahasiswa",
      route: "/mahasiswa/pendataan",
      expectedUrl: "/mahasiswa/pendataan",
      label: "Pendataan Magang (Wizard 4 Step)",
      expectedHeading: "Pendataan Magang",
    },
    {
      id: "UI-08",
      envKey: "MAHASISWA_COOKIE",
      role: "Mahasiswa",
      route: "/mahasiswa/logbooks",
      expectedUrl: "/mahasiswa/logbooks",
      label: "Logbook Kegiatan",
      expectedHeading: "Logbook Kegiatan",
      forbiddenText: "+ Tambah logbook",
    },
    {
      id: "UI-09",
      envKey: "MAHASISWA_COOKIE",
      role: "Mahasiswa",
      route: "/mahasiswa/berkas-akhir",
      expectedUrl: "/mahasiswa/berkas-akhir",
      label: "Pengumpulan Berkas Akhir",
      expectedHeading: "Pengumpulan Berkas Akhir",
    },
    {
      id: "UI-10",
      envKey: "DOSEN_COOKIE",
      role: "Dosen",
      route: "/dosen/penilaian",
      expectedUrl: "/dosen/penilaian",
      label: "Penilaian & SK Dosen",
      expectedHeading: "Penilaian & SK",
    },
    {
      id: "UI-11",
      envKey: "DOSEN_COOKIE",
      role: "Dosen",
      route: "/dosen/bimbingan",
      expectedUrl: "/dosen/penilaian",
      label: "Redirect Rute Lama /dosen/bimbingan ke /dosen/penilaian",
      expectedHeading: "Penilaian & SK",
    },
    {
      id: "UI-12",
      envKey: "ADMIN_COOKIE",
      role: "Admin",
      route: "/admin/verifikasis",
      expectedUrl: "/admin/verifikasis",
      label: "Verifikasi & SK Admin",
      expectedHeading: "Verifikasi & SK",
    },
    {
      id: "UI-13",
      envKey: "ADMIN_COOKIE",
      role: "Admin",
      route: "/admin/lowongans",
      expectedUrl: "/admin/lowongans",
      label: "Kelola Lowongan Admin",
      expectedHeading: "Kelola Lowongan",
    },
    {
      id: "UI-14",
      envKey: "KAPRODI_COOKIE",
      role: "Kaprodi",
      route: "/kaprodi/verifikasis",
      expectedUrl: "/kaprodi/verifikasis",
      label: "Verifikasi & SK Kaprodi",
      expectedHeading: "Verifikasi & SK",
    },
    {
      id: "UI-15",
      envKey: "KAPRODI_COOKIE",
      role: "Kaprodi",
      route: "/kaprodi/lowongans",
      expectedUrl: "/kaprodi/lowongans",
      label: "Kelola Lowongan Kaprodi",
      expectedHeading: "Kelola Lowongan",
    },
  ];

  roleRoutes.forEach(
    ({
      id,
      envKey,
      role,
      route,
      expectedUrl,
      label,
      expectedHeading,
      expectedText,
      forbiddenText,
    }) => {
      it(`${id} · ${role}: ${label} (${route}) dengan sesi SSO`, function () {
        cy.env([envKey]).then((vars) => {
          const token = vars?.[envKey];
          if (!token) {
            this.skip();
            return;
          }
          setSessionCookie(token);
          cy.visit(route);
          cy.url().should("include", expectedUrl);
          cy.get("main").should("be.visible");
          if (expectedHeading) {
            cy.contains("h1", expectedHeading).should("be.visible");
          }
          if (expectedText) {
            cy.contains(expectedText).should("be.visible");
          }
          if (forbiddenText) {
            cy.contains(forbiddenText).should("not.exist");
          }
        });
      });
    },
  );
});
