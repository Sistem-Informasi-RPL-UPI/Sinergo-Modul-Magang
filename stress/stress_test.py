import concurrent.futures
import csv
import os
import statistics
import time
import urllib.error
import urllib.request

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3000").rstrip("/")
SESSION_COOKIE = os.environ.get("SESSION_COOKIE", "").strip()
VU_LEVELS = [1, 10, 50, 100]
MIN_REQUESTS_PER_STAGE = 20
QUALITY_GATE_P95_MS = 2000.0

EXPECTED_PROTECTED_STATUS = 200 if SESSION_COOKIE else 401
EXPECTED_PROTECTED_LABEL = "200 OK (Session)" if SESSION_COOKIE else "401 Guard"

SCENARIOS = [
    ("Umum", "1. Health Check & Koneksi DB Aiven (GET /api/health)", "/api/health", 200, "200 OK", False),
    ("Mahasiswa", "2. Bursa Lowongan Aktif (GET /api/lowongans)", "/api/lowongans", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
    ("Mahasiswa", "3. Riwayat Logbook Kegiatan (GET /api/logbooks)", "/api/logbooks", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
    ("Mahasiswa", "4. Berkas Akhir 7 Slot (GET /api/berkas-akhirs)", "/api/berkas-akhirs", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
    ("Admin", "5. Daftar Verifikasi Pendataan (GET /api/verifikasis/pendataans)", "/api/verifikasis/pendataans", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
    ("Admin", "6. Daftar & Status SK Pembimbing (GET /api/sks)", "/api/sks", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
    ("Kaprodi", "7. Analitik & Monitoring MBKM (GET /api/kaprodi/analitik-mbkm)", "/api/kaprodi/analitik-mbkm", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
    ("Dosen", "8. Daftar Penilaian Rubrik & SK (GET /api/penilaians)", "/api/penilaians", EXPECTED_PROTECTED_STATUS, EXPECTED_PROTECTED_LABEL, True),
]


def hit_endpoint(path: str, expected_status: int, use_cookie: bool) -> tuple[float, bool]:
    url = f"{BASE_URL}{path}"
    headers = {"Cookie": SESSION_COOKIE} if (use_cookie and SESSION_COOKIE) else {}
    start = time.perf_counter()
    try:
        req = urllib.request.Request(url, headers=headers, method="GET")
        with urllib.request.urlopen(req, timeout=15) as resp:
            status = resp.status
            resp.read()
    except urllib.error.HTTPError as err:
        status = err.code
    except Exception:
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        return elapsed_ms, False

    elapsed_ms = (time.perf_counter() - start) * 1000.0
    return elapsed_ms, status == expected_status


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = min(len(ordered) - 1, max(0, int(round((p / 100.0) * (len(ordered) - 1)))))
    return ordered[idx]


def run_warmup() -> None:
    print("Running warm-up pass across 8 endpoints...")
    for _, _, path, expected_status, _, use_cookie in SCENARIOS:
        hit_endpoint(path, expected_status, use_cookie)


def run_stage(
    path: str, expected_status: int, use_cookie: bool, vu: int
) -> tuple[int, float, float, float, float, float]:
    total_requests = max(MIN_REQUESTS_PER_STAGE, vu)
    latencies: list[float] = []
    errors = 0
    stage_start = time.perf_counter()

    with concurrent.futures.ThreadPoolExecutor(max_workers=vu) as executor:
        futures = [
            executor.submit(hit_endpoint, path, expected_status, use_cookie)
            for _ in range(total_requests)
        ]
        for fut in concurrent.futures.as_completed(futures):
            ms, ok = fut.result()
            latencies.append(ms)
            if not ok:
                errors += 1

    stage_elapsed_s = max(time.perf_counter() - stage_start, 0.0001)
    p50 = statistics.median(latencies) if latencies else 0.0
    p95 = percentile(latencies, 95.0)
    max_ms = max(latencies) if latencies else 0.0
    throughput = total_requests / stage_elapsed_s
    err_rate = (errors / total_requests) * 100.0 if total_requests > 0 else 0.0
    return (
        total_requests,
        round(p50, 2),
        round(p95, 2),
        round(max_ms, 2),
        round(throughput, 2),
        round(err_rate, 2),
    )


def main() -> None:
    os.makedirs("stress/results", exist_ok=True)
    out_csv = os.path.join("stress", "results", "stress_summary.csv")

    run_warmup()

    rows = []
    tc_num = 1
    for role, label, path, expected_status, expected_label, use_cookie in SCENARIOS:
        for vu in VU_LEVELS:
            total_req, p50, p95, max_ms, throughput, err_rate = run_stage(
                path, expected_status, use_cookie, vu
            )
            status = (
                "PASS"
                if p95 <= QUALITY_GATE_P95_MS and err_rate == 0.0
                else "FAIL"
            )
            tc_id = f"ST-{tc_num:02d}"
            rows.append([
                tc_id,
                role,
                label,
                vu,
                total_req,
                expected_label,
                p50,
                p95,
                max_ms,
                throughput,
                err_rate,
                status,
            ])
            print(
                f"{tc_id} | {role:<9} | VU={vu:<3} | req={total_req:<3} | p50={p50}ms | p95={p95}ms | max={max_ms}ms | rps={throughput} | err={err_rate}% | {status}"
            )
            tc_num += 1

    with open(out_csv, "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow([
            "ID TC",
            "Role",
            "Endpoint / Skenario",
            "Jumlah VU",
            "Total Request",
            "Expected HTTP",
            "Actual p50 (ms)",
            "Actual p95 (ms)",
            "Actual Max (ms)",
            "Throughput (req/s)",
            "Error Rate (%)",
            "Status",
        ])
        writer.writerows(rows)

    print(f"Summary saved to {out_csv}")


if __name__ == "__main__":
    main()
