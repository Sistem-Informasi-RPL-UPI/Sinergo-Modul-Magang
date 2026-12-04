import { beforeEach, vi } from "vitest";
import { prismaMock, resetPrismaMock } from "@/tests/mocks/prisma-mock";

vi.mock("@/libs/prisma", () => ({
  prisma: prismaMock,
}));

beforeEach(() => {
  resetPrismaMock();
  vi.clearAllMocks();
});
