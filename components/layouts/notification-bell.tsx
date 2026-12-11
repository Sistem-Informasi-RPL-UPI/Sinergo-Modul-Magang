"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Info,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import type { NotificationItemDto } from "@/app/api/notifications/route";
import { ModalPortal } from "@/components/uis/modal-portal";
import { apiClient } from "@/libs/axios";
import type { ApiResponse } from "@/types";
import { cn } from "@/utils/cn";

interface NotificationsResponse {
  unreadCount: number;
  items: NotificationItemDto[];
}

type NotificationTab = "ALL" | "UNREAD" | "ACTION" | "INFO";

const READ_STORAGE_KEY = "sinergo_read_notification_ids";
const READ_CHANGE_EVENT = "sinergo-read-notifications-change";
const EMPTY_READ_IDS: string[] = [];

let cachedRawReadIds: string | null = null;
let cachedParsedReadIds: string[] = EMPTY_READ_IDS;

function getReadIdsSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (raw === cachedRawReadIds) {
      return cachedParsedReadIds;
    }
    cachedRawReadIds = raw;
    if (!raw) {
      cachedParsedReadIds = EMPTY_READ_IDS;
      return cachedParsedReadIds;
    }
    const parsed = JSON.parse(raw);
    cachedParsedReadIds = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : EMPTY_READ_IDS;
    return cachedParsedReadIds;
  } catch {
    return EMPTY_READ_IDS;
  }
}

function getReadIdsServerSnapshot(): string[] {
  return EMPTY_READ_IDS;
}

function subscribeReadIds(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(READ_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(READ_CHANGE_EVENT, callback);
  };
}

function saveReadIds(nextIds: string[]) {
  try {
    const serialized = JSON.stringify(nextIds.slice(-100));
    window.localStorage.setItem(READ_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(READ_CHANGE_EVENT));
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

const TONE_STYLE_MAP: Record<
  NotificationItemDto["tone"],
  {
    wrapper: string;
    Icon: typeof Info;
  }
> = {
  info: {
    wrapper:
      "bg-blue-50 text-[#0300B7] dark:bg-blue-950/60 dark:text-blue-400",
    Icon: Info,
  },
  warning: {
    wrapper:
      "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    Icon: AlertTriangle,
  },
  success: {
    wrapper:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    Icon: CheckCircle2,
  },
  danger: {
    wrapper:
      "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400",
    Icon: AlertCircle,
  },
};

const shortTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function formatNotificationTime(rawTimestamp: string): string {
  const date = new Date(rawTimestamp);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);

  if (diffMinutes >= 0 && diffMinutes < 1) {
    return "Baru saja";
  }
  if (diffMinutes >= 1 && diffMinutes < 60) {
    return `${diffMinutes} mnt lalu`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours >= 1 && diffHours < 24) {
    return `${diffHours} jam lalu`;
  }
  return shortTimeFormatter.format(date);
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("ALL");
  const readIds = useSyncExternalStore(
    subscribeReadIds,
    getReadIdsSnapshot,
    getReadIdsServerSnapshot,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; right: number }>({
    top: 64,
    right: 16,
  });

  const updatePopoverPosition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) {
      return;
    }
    setPopoverPos({
      top: Math.round(rect.bottom + 10),
      right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    });
  }, []);

  const persistReadIds = (nextIds: string[]) => {
    saveReadIds(nextIds);
  };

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
    updatePopoverPosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        (!popoverRef.current || !popoverRef.current.contains(target))
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("resize", updatePopoverPosition, { passive: true });
    window.addEventListener("scroll", updatePopoverPosition, {
      passive: true,
      capture: true,
    });
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", updatePopoverPosition);
      window.removeEventListener("scroll", updatePopoverPosition, {
        capture: true,
      });
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, updatePopoverPosition]);

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const readIdSet = useMemo(() => new Set(readIds), [readIds]);

  const counts = useMemo(() => {
    let unread = 0;
    let action = 0;
    let info = 0;

    for (const item of items) {
      if (!readIdSet.has(item.id)) {
        unread += 1;
      }
      if (item.tone === "danger" || item.tone === "warning") {
        action += 1;
      } else {
        info += 1;
      }
    }

    return {
      all: items.length,
      unread,
      action,
      info,
    };
  }, [items, readIdSet]);

  const filteredItems = useMemo(() => {
    switch (activeTab) {
      case "UNREAD":
        return items.filter((item) => !readIdSet.has(item.id));
      case "ACTION":
        return items.filter(
          (item) => item.tone === "danger" || item.tone === "warning",
        );
      case "INFO":
        return items.filter(
          (item) => item.tone === "success" || item.tone === "info",
        );
      default:
        return items;
    }
  }, [activeTab, items, readIdSet]);

  const badgeCount = counts.unread;
  const badgeText = badgeCount > 99 ? "99+" : String(badgeCount);

  const handleMarkAsRead = (id: string) => {
    if (!readIdSet.has(id)) {
      persistReadIds([...readIds, id]);
    }
    setOpen(false);
  };

  const handleMarkAllRead = () => {
    const merged = Array.from(
      new Set([...readIds, ...items.map((item) => item.id)]),
    );
    persistReadIds(merged);
  };

  const tabs: Array<{ key: NotificationTab; label: string; count: number }> = [
    { key: "ALL", label: "Semua", count: counts.all },
    { key: "UNREAD", label: "Belum dibaca", count: counts.unread },
    { key: "ACTION", label: "Perlu Aksi", count: counts.action },
    { key: "INFO", label: "Info", count: counts.info },
  ];

  const emptyMessage =
    activeTab === "UNREAD"
      ? "Semua notifikasi sudah kamu baca."
      : activeTab === "ACTION"
        ? "Tidak ada notifikasi yang memerlukan aksi."
        : activeTab === "INFO"
          ? "Belum ada notifikasi informasi terbaru."
          : "Belum ada notifikasi baru saat ini.";

  return (
    <div ref={containerRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          if (!open) {
            updatePopoverPosition();
          }
          setOpen((prev) => !prev);
        }}
        aria-label={
          badgeCount > 0
            ? `Notifikasi, ${badgeCount} belum dibaca`
            : "Notifikasi"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          "relative flex h-10 w-10 items-center justify-center rounded-full border bg-white text-[#14213D] shadow-sm transition-all duration-200 hover:bg-slate-50 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:bg-slate-800 sm:h-11 sm:w-11",
          open
            ? "border-[#0300B7]/35 ring-2 ring-[#0300B7]/15 dark:border-blue-400/50 dark:ring-blue-500/20"
            : "border-slate-200 dark:border-slate-700/60",
        )}
      >
        <Bell
          className="h-[17px] w-[17px] sm:h-[19px] sm:w-[19px]"
          aria-hidden="true"
        />
        {badgeCount > 0 ? (
          <span
            className="absolute -right-1 -top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-none text-white shadow-xs ring-2 ring-white dark:ring-slate-900"
            aria-hidden="true"
          >
            {badgeText}
          </span>
        ) : null}
      </button>

      {open ? (
        <ModalPortal>
          <div
            aria-hidden="true"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[65] bg-slate-950/35 backdrop-blur-[2px] transition-opacity duration-200 sm:hidden"
          />
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Panel notifikasi"
            style={
              {
                top: `${popoverPos.top}px`,
                "--notif-right": `${popoverPos.right}px`,
              } as CSSProperties
            }
            className="popover-enter fixed left-3 right-3 z-[70] flex max-h-[calc(100dvh-5.5rem)] w-auto flex-col overflow-hidden rounded-[22px] border border-slate-200/90 bg-white shadow-[0_24px_56px_rgba(15,23,42,0.22)] dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-slate-950/80 sm:left-auto sm:right-[var(--notif-right)] sm:max-h-[calc(100dvh-6rem)] sm:w-[400px] sm:max-w-[calc(100vw-2rem)] sm:border-slate-200/80 sm:shadow-[0_20px_50px_rgba(15,23,42,0.14)]"
          >
          <div className="shrink-0 border-b border-slate-100 bg-slate-50/60 px-3.5 pb-3 pt-3.5 dark:border-slate-800 dark:bg-slate-900/80 sm:px-4 sm:pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <h3 className="font-heading text-[14px] font-bold text-[#14213D] dark:text-slate-100">
                  Notifikasi
                </h3>
                {badgeCount > 0 ? (
                  <span className="inline-flex shrink-0 items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold text-rose-600 dark:bg-rose-950/70 dark:text-rose-300">
                    {badgeCount} baru
                  </span>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {badgeCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold text-[#0300B7] transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50 sm:px-2.5"
                  >
                    <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Tandai dibaca</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup panel notifikasi"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 sm:h-8 sm:w-8 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filter kategori notifikasi"
              className="notif-tabs-scroll mt-3 flex items-center gap-1 overflow-x-auto pb-0.5"
            >
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all duration-200 sm:min-h-[28px]",
                      isActive
                        ? "border-transparent bg-gradient-to-r from-brand-deep to-brand-royal text-white shadow-[0_3px_10px_rgba(11,19,184,0.2)] dark:from-blue-600 dark:to-blue-600"
                        : "border-slate-200/80 bg-white text-slate-600 hover:border-brand-royal/40 hover:text-brand-royal dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-blue-500/50 dark:hover:text-blue-400",
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "inline-flex min-w-[16px] items-center justify-center rounded-full px-1 py-0.5 text-[9.5px] font-bold leading-none",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300",
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="notif-list-scroll min-h-0 flex-1 overflow-y-auto sm:max-h-[360px]">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="flex animate-pulse items-start gap-3 rounded-xl p-2"
                  >
                    <div className="h-9 w-9 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800" />
                    <div className="flex-1 space-y-2 pt-0.5">
                      <div className="h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
                      <div className="h-2.5 w-full rounded bg-slate-100 dark:bg-slate-800" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-9 text-center">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                  {activeTab === "UNREAD" ? (
                    <CheckCircle2
                      className="h-5 w-5 text-emerald-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <BellOff className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <p className="mt-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {emptyMessage}
                </p>
                {activeTab !== "ALL" && items.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab("ALL")}
                    className="mt-2.5 text-[11.5px] font-bold text-[#0300B7] hover:underline dark:text-blue-400"
                  >
                    Lihat semua notifikasi ({items.length})
                  </button>
                ) : null}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredItems.map((item) => {
                  const isUnread = !readIdSet.has(item.id);
                  const { wrapper, Icon } = TONE_STYLE_MAP[item.tone];
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        onClick={() => handleMarkAsRead(item.id)}
                        className={cn(
                          "group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/70",
                          isUnread &&
                            "bg-[#F5F7FF]/75 hover:bg-[#EDF2FF]/80 dark:bg-blue-950/20 dark:hover:bg-blue-950/35",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                            wrapper,
                          )}
                          aria-hidden="true"
                        >
                          <Icon className="h-4 w-4" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={cn(
                                "text-[12px] leading-snug text-[#14213D] dark:text-slate-100",
                                isUnread ? "font-bold" : "font-semibold",
                              )}
                            >
                              {item.title}
                            </p>
                            {isUnread ? (
                              <span
                                className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0300B7] dark:bg-blue-400"
                                aria-label="Belum dibaca"
                              />
                            ) : null}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
                            {item.description}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-400">
                              {formatNotificationTime(item.timestamp)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#0300B7] opacity-80 transition-all duration-200 sm:opacity-0 sm:group-hover:translate-x-0.5 sm:group-hover:opacity-100 dark:text-blue-400">
                              <span>Buka</span>
                              <ChevronRight
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {items.length > 0 ? (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-400 sm:px-4">
              <span>
                Menampilkan{" "}
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  {filteredItems.length}
                </strong>{" "}
                dari {items.length} notifikasi
              </span>
              {activeTab !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => setActiveTab("ALL")}
                  className="font-bold text-[#0300B7] hover:underline dark:text-blue-400"
                >
                  Reset filter
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
        </ModalPortal>
      ) : null}
    </div>
  );
}
