"use client";

import { useQuery } from "@tanstack/react-query";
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
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-brand-border bg-white text-brand-ink transition hover:border-[#09198F] hover:text-[#09198F]"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {count > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {count > 99 ? "99+" : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-brand-border bg-white shadow-modal sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <h3 className="text-xs font-bold tracking-wide text-brand-ink uppercase">
              Notifikasi ({count})
            </h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-slate-400 hover:text-slate-700"
            >
              Tutup
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <p className="p-4 text-center text-xs text-slate-500">
                Memuat notifikasi...
              </p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                Belum ada notifikasi baru saat ini.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50"
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${TONE_DOT_MAP[item.tone]}`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-brand-ink">
                          {item.title}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] text-slate-600">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[10.5px] text-slate-400">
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
