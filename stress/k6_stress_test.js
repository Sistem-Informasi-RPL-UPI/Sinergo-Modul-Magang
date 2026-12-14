import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
const SESSION_COOKIE = __ENV.SESSION_COOKIE || "";

export const options = {
  stages: [
    { duration: "10s", target: 1 },
    { duration: "15s", target: 10 },
    { duration: "20s", target: 50 },
    { duration: "20s", target: 100 },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<=2000"],
    http_req_failed: ["rate==0"],
  },
};

const protectedEndpoints = [
  "/api/lowongans",
  "/api/logbooks",
  "/api/berkas-akhirs",
  "/api/verifikasis/pendataans",
  "/api/sks",
  "/api/kaprodi/analitik-mbkm",
  "/api/penilaians",
];

export default function runStressTest() {
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, {
    "health status 200": (r) => r.status === 200,
  });

  const expectedProtectedStatus = SESSION_COOKIE ? 200 : 401;
  const reqParams = {
    headers: SESSION_COOKIE ? { Cookie: SESSION_COOKIE } : {},
    responseCallback: http.expectedStatuses(expectedProtectedStatus),
  };

  for (const endpoint of protectedEndpoints) {
    const res = http.get(`${BASE_URL}${endpoint}`, reqParams);
    check(res, {
      [`${endpoint} status ${expectedProtectedStatus}`]: (r) =>
        r.status === expectedProtectedStatus,
    });
  }

  sleep(0.5);
}
