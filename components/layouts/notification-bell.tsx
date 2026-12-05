"use client";

import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { NotificationItemDto } from "@/app/api/notifications/route";
import { apiClient } from "@/libs/axios";
import type { ApiResponse } from "@/types";

interface NotificationsResponse {
  unreadCount: number;
  items: NotificationItemDto[];
}

const TONE_DOT_MAP: Record<NotificationItemDto["tone"], string> = {
  info: "bg-[#09198F]",
  warning: "bg-amber-500",
  success: "bg-emerald-500",
  danger: "bg-rose-500",
};

const shortTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["notifications", "me"],
    queryFn: async () => {
      const { data: res } =
        await apiClient.get<ApiResponse<NotificationsResponse>>(
          "/notifications",
        );
      return res.data;
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const count = data?.unreadCount ?? 0;
  const items = data?.items ?? [];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifikasi"
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#14213D] shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-11 sm:w-11"
      >
        <span className="relative inline-flex items-center justify-center">
          <Bell
            className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]"
            aria-hidden="true"
          />
          {count > 0 ? (
            <span
              className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500 dark:border-slate-900"
              aria-label={`${count} notifikasi belum dibaca`}
            />
          ) : null}
        </span>
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-slate-950/60 sm:w-96">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-slate-800">
            <h3 className="text-xs font-bold tracking-wide text-slate-900 uppercase dark:text-slate-100">
              Notifikasi ({count})
            </h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-gray-400 transition-colors hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Tutup
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <p className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                Memuat notifikasi...
              </p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Belum ada notifikasi baru saat ini.
              </p>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-slate-800">
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE_DOT_MAP[item.tone]}`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-snug text-slate-900 dark:text-slate-100">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-200">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[10.5px] text-slate-400 dark:text-slate-400">
                          {shortTimeFormatter.format(new Date(item.timestamp))}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
