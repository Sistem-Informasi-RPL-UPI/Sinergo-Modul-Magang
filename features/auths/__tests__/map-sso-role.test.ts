import { describe, expect, it } from "vitest";
import { mapSsoRoleToAppRole } from "@/libs/auth";

describe("mapSsoRoleToAppRole", () => {
  it("memetakan role SSO dengan variasi huruf besar/kecil dan spasi ke enum aplikasi", () => {
    expect(mapSsoRoleToAppRole("Mahasiswa")).toBe("MAHASISWA");
    expect(mapSsoRoleToAppRole("  mahasiswa  ")).toBe("MAHASISWA");
    expect(mapSsoRoleToAppRole("DOSEN")).toBe("DOSEN");
    expect(mapSsoRoleToAppRole(" admin")).toBe("ADMIN");
    expect(mapSsoRoleToAppRole("Kaprodi ")).toBe("KAPRODI");
  });

  it("mengembalikan null untuk role SSO yang tidak dikenali", () => {
    expect(mapSsoRoleToAppRole("Tendik")).toBeNull();
    expect(mapSsoRoleToAppRole("")).toBeNull();
  });
});
