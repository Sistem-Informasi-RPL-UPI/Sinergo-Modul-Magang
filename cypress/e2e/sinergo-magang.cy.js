/* global describe, it, cy */

describe("Sinergo Modul Magang - System & UI E2E Tests (Cypress)", () => {
  it("E2E-01 · Halaman /sso/login menampilkan identitas portal dan tombol SSO", () => {
    cy.visit("/sso/login");
    cy.contains(/SSO|Masuk|Magang/i).should("be.visible");
    cy.get("button, a").should("have.length.greaterThan", 0);
  });

  const protectedRoutes = [
    ["E2E-02", "/mahasiswa", "Dashboard Mahasiswa"],
    ["E2E-03", "/dosen/bimbingan", "Mahasiswa Bimbingan Dosen"],
    ["E2E-04", "/admin/verifikasis", "Verifikasi Pendataan Admin"],
    ["E2E-05", "/kaprodi/verifikasis", "Verifikasi Pendataan Kaprodi"],
  ];

  protectedRoutes.forEach(([id, route, label]) => {
    it(`${id} · Rute terproteksi ${label} (${route}) menolak akses tanpa login`, () => {
      cy.visit(route, { failOnStatusCode: false });
      cy.url().should("include", "/sso/login");
    });
  });

  it("E2E-06 · Halaman /akses-ditolak menampilkan informasi penolakan akses", () => {
    cy.visit("/akses-ditolak", { failOnStatusCode: false });
    cy.contains(/Akses Ditolak|tidak memiliki izin|Ganti Akun/i).should(
      "be.visible",
    );
  });
});
