"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { usePathname } from "next/navigation";

import {
  LayoutDashboard,
  FileText,
  ClipboardList,
  PartyPopper,
  Trophy,
  MessageCircle,
  Megaphone,
  Handshake,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  MoreHorizontal,
  Sparkles,
  Gamepad2,
  ShieldCheck,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

// ============================================
// TYPES
// ============================================

interface AdminNavbarProps {
  email: string;
  role: string;
}

interface MenuItem {
  name: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  superadminOnly?: boolean;
}

// ============================================
// MAIN NAVIGATION
// ============================================

const mainMenu: MenuItem[] = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Letters",
    href: "/letters",
    icon: FileText,
  },
  {
    name: "Quizzes",
    href: "/quizzes",
    icon: ClipboardList,
  },
  {
    name: "Never Have I Ever",
    href: "/nhie",
    icon: Gamepad2,
  },
  {
    name: "New Year Wishes",
    href: "/new-year-wishes",
    icon: PartyPopper,
    badge: "NEW",
    superadminOnly: true,
  },
];

// ============================================
// MORE DROPDOWN
// ============================================

const moreMenu: MenuItem[] = [
  {
    name: "Scores",
    href: "/scores",
    icon: Trophy,
  },
  {
    name: "Blog",
    href: "/blogs",
    icon: FileText,
  },
  {
    name: "Feedback",
    href: "/feedback",
    icon: MessageCircle,
  },
  {
    name: "Ads",
    href: "/ads",
    icon: Megaphone,
  },
  {
    name: "Affiliate",
    href: "/affiliate",
    icon: Handshake,
  },
  {
    name: "Settings",
    href: "/settings",
    icon: Settings,
  },
];

// ============================================
// ADMIN NAVBAR
// ============================================

export default function AdminNavbarClient({
  email,
  role,
}: AdminNavbarProps) {
  const pathname = usePathname();

  const [mobileOpen, setMobileOpen] =
    useState(false);

  const [moreOpen, setMoreOpen] =
    useState(false);

  const [profileOpen, setProfileOpen] =
    useState(false);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const [logoutError, setLogoutError] =
    useState("");

  const moreRef =
    useRef<HTMLDivElement>(null);

  const profileRef =
    useRef<HTMLDivElement>(null);

  const mobileRef =
    useRef<HTMLDialogElement>(null);

  const menuButtonRef =
    useRef<HTMLButtonElement>(null);

  // ==========================================
  // ADMIN DETAILS
  // ==========================================

  const adminName =
    email?.split("@")[0] || "Admin";

  const initial =
    adminName.charAt(0).toUpperCase();

  const roleLabel =
    role === "superadmin"
      ? "Super Admin"
      : role === "admin"
        ? "Admin"
        : role;

  const visibleMainMenu = mainMenu.filter(
    (item) =>
      !item.superadminOnly ||
      role === "superadmin"
  );

  const allMenu = [
    ...visibleMainMenu,
    ...moreMenu,
  ];

  // ==========================================
  // ACTIVE ROUTE
  // ==========================================

  const isActive = (href: string) => {
    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  };

  const moreActive = moreMenu.some(
    (item) => isActive(item.href)
  );

  const activePage = allMenu.find(
    (item) => isActive(item.href)
  );

  // ==========================================
  // CLOSE MENUS
  // ==========================================

  const closeMenus = () => {
    setMobileOpen(false);
    setMoreOpen(false);
    setProfileOpen(false);
  };

  // ==========================================
  // EXISTING LOGOUT API
  // ==========================================

  const handleLogout = async () => {
    if (loggingOut) return;

    try {
      setLoggingOut(true);
      setLogoutError("");

      const response = await fetch(
        "/api/auth/logout",
        {
          method: "POST",
          credentials: "same-origin",
        }
      );

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      closeMenus();

      window.location.replace("/login");
    } catch (error) {
      console.error("Failed to log out:", error);

      setLogoutError(
        "Unable to log out. Please try again."
      );

      setLoggingOut(false);
    }
  };

  // ==========================================
  // CLOSE ON OUTSIDE CLICK
  // ==========================================

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        moreRef.current &&
        !moreRef.current.contains(target)
      ) {
        setMoreOpen(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(target)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (
      event: KeyboardEvent
    ) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener(
      "mousedown",
      handleClick
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  // ==========================================
  // MOBILE DRAWER
  // ==========================================

  useEffect(() => {
    const dialog = mobileRef.current;

    if (!dialog) return;

    if (mobileOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }

      const previousOverflow =
        document.body.style.overflow;

      document.body.style.overflow = "hidden";

      return () => {
        document.body.style.overflow =
          previousOverflow;

        if (dialog.open) {
          dialog.close();
        }
      };
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  // ==========================================
  // CLOSE MOBILE MENU ON DESKTOP
  // ==========================================

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 1280px)"
    );

    const handleResize = () => {
      if (media.matches) {
        setMobileOpen(false);
      }
    };

    media.addEventListener(
      "change",
      handleResize
    );

    return () => {
      media.removeEventListener(
        "change",
        handleResize
      );
    };
  }, []);

  // ==========================================
  // HIDE ON LOGIN PAGE
  // ==========================================

  if (pathname === "/login") {
    return null;
  }

  // ==========================================
  // RENDER NAVBAR
  // ==========================================

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur-xl">

        <div className="mx-auto flex h-[72px] max-w-[1920px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

          {/* BRAND */}

          <Link
            href="/dashboard"
            prefetch={false}
            onClick={closeMenus}
            className="flex shrink-0 items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-lg shadow-purple-200">
              <Sparkles size={23} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                Get
                <span className="text-violet-600">
                  Knowify
                </span>
              </h1>

              <p className="text-[9px] font-bold tracking-[2px] text-slate-400">
                ADMIN PANEL
              </p>
            </div>
          </Link>

          {/* DESKTOP NAVIGATION */}

          <nav
            aria-label="Admin navigation"
            className="hidden items-center gap-1 xl:flex"
          >
            {visibleMainMenu.map((item) => {
              const Icon = item.icon;

              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  onClick={closeMenus}
                  aria-current={
                    active ? "page" : undefined
                  }
                  className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? "bg-violet-100 text-violet-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-violet-600"
                  }`}
                >
                  <Icon size={17} />

                  {item.name}

                  {item.badge && (
                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-700">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* MORE DROPDOWN */}

            <div
              ref={moreRef}
              className="relative"
            >
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => {
                  setMoreOpen(!moreOpen);
                  setProfileOpen(false);
                }}
                className={`flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                  moreActive || moreOpen
                    ? "bg-violet-100 text-violet-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <MoreHorizontal size={18} />

                More

                <ChevronDown
                  size={15}
                  className={`transition-transform ${
                    moreOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {moreOpen && (
                <div className="absolute right-0 top-full mt-3 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">

                  <p className="px-3 py-2 text-[10px] font-bold tracking-widest text-slate-400">
                    MANAGEMENT
                  </p>

                  {moreMenu.map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={false}
                        onClick={closeMenus}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                          isActive(item.href)
                            ? "bg-violet-100 text-violet-700"
                            : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                        }`}
                      >
                        <Icon size={18} />

                        {item.name}

                        <ChevronRight
                          size={15}
                          className="ml-auto text-slate-400"
                        />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* RIGHT SECTION */}

          <div className="flex shrink-0 items-center gap-3">

            {/* VISIT WEBSITE */}

            <a
              href="https://www.getknowify.com"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit Website"
              aria-label="Visit GetKnowify website"
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-violet-50 hover:text-violet-600 sm:flex"
            >
              <ExternalLink size={18} />
            </a>

            {/* PROFILE DROPDOWN */}

            <div
              ref={profileRef}
              className="relative"
            >
              <button
                type="button"
                aria-label="Admin profile"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setMoreOpen(false);
                }}
                className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-slate-50"
              >
                <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-base font-bold text-violet-700">
                  {initial}

                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                </div>

                <div className="hidden max-w-28 text-left 2xl:block">
                  <p className="truncate text-sm font-bold capitalize text-slate-800">
                    {adminName}
                  </p>

                  <p className="text-xs font-medium text-violet-600">
                    {roleLabel}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className={`hidden text-slate-400 transition-transform sm:block ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-full mt-3 w-72 max-w-[calc(100vw-90px)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">

                  <div className="flex items-center gap-3 p-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 text-xl font-bold text-white">
                      {initial}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-bold capitalize text-slate-900">
                        {adminName}
                      </p>

                      <p className="truncate text-xs text-slate-500">
                        {email}
                      </p>

                      <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-violet-100 px-2 py-1 text-[11px] font-bold text-violet-700">
                        <ShieldCheck size={13} />

                        {roleLabel}
                      </span>
                    </div>
                  </div>

                  <div className="my-2 h-px bg-slate-100" />

                  <Link
                    href="/settings"
                    prefetch={false}
                    onClick={closeMenus}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                  >
                    <Settings size={18} />

                    Settings
                  </Link>

                  <a
                    href="https://www.getknowify.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-violet-50 hover:text-violet-700"
                  >
                    <ExternalLink size={18} />

                    Visit Website
                  </a>

                  <div className="my-2 h-px bg-slate-100" />

                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    {loggingOut ? (
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                    ) : (
                      <LogOut size={18} />
                    )}

                    {loggingOut
                      ? "Signing Out..."
                      : "Sign Out"}
                  </button>

                  {logoutError && (
                    <p
                      role="alert"
                      className="px-3 py-2 text-xs text-red-600"
                    >
                      {logoutError}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* MOBILE MENU BUTTON */}

            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              onClick={() => {
                setMobileOpen(true);
                setProfileOpen(false);
                setMoreOpen(false);
              }}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 xl:hidden"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>

        {/* MOBILE ACTIVE PAGE */}

        <div className="flex items-center gap-2 border-t border-slate-100 bg-violet-50/60 px-5 py-2 text-sm font-semibold text-violet-700 xl:hidden">
          <LayoutDashboard size={16} />

          {activePage?.name || "Admin Panel"}
        </div>
      </header>

      {/* ===================================== */}
      {/* MOBILE NAVIGATION */}
      {/* ===================================== */}

      <dialog
        ref={mobileRef}
        aria-label="Admin navigation menu"
        onCancel={() => setMobileOpen(false)}
        onClose={() => {
          setMobileOpen(false);
          menuButtonRef.current?.focus();
        }}
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            event.clientX >
              event.currentTarget.getBoundingClientRect()
                .right
          ) {
            setMobileOpen(false);
          }
        }}
        className="fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-dvh w-[320px] max-w-[88vw] overflow-y-auto border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <div className="flex min-h-full flex-col p-5">

          {/* MOBILE LOGO */}

          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-600 text-white">
                <Sparkles size={22} />
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  GetKnowify
                </h2>

                <p className="text-[10px] font-bold tracking-widest text-slate-400">
                  ADMIN PANEL
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          {/* MOBILE PROFILE */}

          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-violet-100 bg-violet-50 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-xl font-bold text-white">
              {initial}
            </div>

            <div className="min-w-0">
              <strong className="block truncate capitalize">
                {adminName}
              </strong>

              <p className="truncate text-xs text-slate-500">
                {email}
              </p>

              <p className="mt-1 text-xs font-semibold text-violet-600">
                {roleLabel}
              </p>
            </div>
          </div>

          {/* MOBILE NAVIGATION LINKS */}

          <p className="mb-3 px-3 text-[11px] font-bold tracking-widest text-slate-400">
            MAIN MENU
          </p>

          <nav className="space-y-1">
            {allMenu.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  onClick={closeMenus}
                  aria-current={
                    isActive(item.href)
                      ? "page"
                      : undefined
                  }
                  className={`flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    isActive(item.href)
                      ? "bg-violet-100 text-violet-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon size={19} />

                  <span>{item.name}</span>

                  {item.badge && (
                    <span className="rounded-md bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-700">
                      {item.badge}
                    </span>
                  )}

                  <ChevronRight
                    size={16}
                    className="ml-auto text-slate-400"
                  />
                </Link>
              );
            })}
          </nav>

          {/* MOBILE FOOTER */}

          <div className="mt-auto pt-6">
            <div className="mb-3 h-px bg-slate-200" />

            <a
              href="https://www.getknowify.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              <ExternalLink size={19} />

              Visit Website
            </a>

            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {loggingOut ? (
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
              ) : (
                <LogOut size={19} />
              )}

              {loggingOut
                ? "Signing Out..."
                : "Sign Out"}
            </button>

            {logoutError && (
              <p
                role="alert"
                className="p-3 text-xs text-red-600"
              >
                {logoutError}
              </p>
            )}

            <p className="mt-5 text-center text-xs text-slate-400">
              GetKnowify Administration
            </p>
          </div>
        </div>
      </dialog>
    </>
  );
}