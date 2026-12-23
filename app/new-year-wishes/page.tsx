import Link from "next/link";

import { getNewYearReport } from "@/lib/newYearReport";

import styles from "./NewYearAdmin.module.css";

export const dynamic = "force-dynamic";

export const runtime = "nodejs";

export const metadata = {
  title: "New Year Wishes | GetKnowify Admin",

  robots: {
    index: false,
    follow: false,
  },
};

// ============================================
// TYPES
// ============================================

interface Creator {
  creatorId: string;
  sender: string;
  totalWishes: number;
  totalViews: number;
  latestCountry: string;
  latestLanguage: string;
  latestActivity: string | null;
  hasOwner: boolean;
}

interface Wish {
  wishId: string;
  sender: string;
  receiver: string;
  country: string;
  language: string;
  relationship: string;
  theme: string;
  views: number;
  createdAt: string | null;

  greeting: {
    title: string;
    message: string;
    from: string;
    surprise: string;
    open: string;
  };
}

interface Report {
  stats: {
    totalWishes: number;
    todayWishes: number;
    uniqueCreators: number;
    totalViews: number;
    totalGroups: number;
  };

  creators: Creator[];

  expandedWishes: Wish[];

  pagination: {
    currentPage: number;
    totalPages: number;
    filteredTotal: number;
    limit: number;
    currentWishPage: number;
    totalWishPages: number;
    wishLimit: number;
  };
}

interface PageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
    group?: string;
    expanded?: string;
    wishPage?: string;
  }>;
}

// ============================================
// DATE FORMAT
// ============================================

function formatDate(date: string | null) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(parsedDate);
}

// ============================================
// COUNTRY FORMAT
// ============================================

function formatCountry(code: string) {
  if (!code) return "—";

  try {
    return (
      new Intl.DisplayNames(["en"], {
        type: "region",
      }).of(code.toUpperCase()) || code
    );
  } catch {
    return code;
  }
}

// ============================================
// LANGUAGE FORMAT
// ============================================

function formatLanguage(code: string) {
  if (!code) return "—";

  try {
    return (
      new Intl.DisplayNames(["en"], {
        type: "language",
      }).of(code) || code
    );
  } catch {
    return code;
  }
}

// ============================================
// RELATIONSHIP EMOJI
// ============================================

function getEmoji(relationship: string) {
  const value = relationship.toLowerCase();

  const emojis: Record<string, string> = {
    love: "❤️",
    wife: "💍",
    husband: "💖",
    friend: "🥳",
    bestfriend: "🤝",
    mother: "🌷",
    father: "💙",
    brother: "👦",
    sister: "👧",
    family: "🏡",
    crush: "💕",
    colleague: "🤝",
    teacher: "📚",
    special: "✨",
  };

  return emojis[value] || "💌";
}

// ============================================
// ADMIN DASHBOARD
// ============================================

export default async function NewYearWishesPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;

  const search =
    typeof params.search === "string"
      ? params.search.trim().slice(0, 50)
      : "";

  const expanded =
    typeof params.expanded === "string" &&
    /^[a-f0-9]{24}$/i.test(params.expanded)
      ? params.expanded
      : "";

  const group =
    params.group === "browser"
      ? "browser"
      : "name";

  const page = Number(params.page || 1);

  const wishPage = Number(
    params.wishPage || 1
  );

  // Superadmin verification happens
  // inside getNewYearReport()

  const {
    stats,
    creators,
    expandedWishes,
    pagination,
  }: Report = await getNewYearReport({
    search,
    page,
    group,
    expanded,
    wishPage,
  });

  // ==========================================
  // URL BUILDER
  // ==========================================

  function buildUrl(
    options: {
      page?: number;
      expanded?: string;
      wishPage?: number;
      group?: string;
    } = {}
  ) {
    const query = new URLSearchParams();

    query.set(
      "page",
      String(
        options.page ?? pagination.currentPage
      )
    );

    query.set(
      "group",
      options.group ?? group
    );

    if (search) {
      query.set("search", search);
    }

    if (options.expanded) {
      query.set(
        "expanded",
        options.expanded
      );
    }

    if (options.wishPage) {
      query.set(
        "wishPage",
        String(options.wishPage)
      );
    }

    return `/new-year-wishes?${query.toString()}`;
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  const cards = [
    {
      title: "Total Wishes",
      value: stats.totalWishes,
      emoji: "💌",
      color: styles.purple,
    },
    {
      title: "Created Today",
      value: stats.todayWishes,
      emoji: "🎉",
      color: styles.green,
    },
    {
      title: "Creator Browsers",
      value: stats.uniqueCreators,
      emoji: "👥",
      color: styles.blue,
    },
    {
      title: "Recorded Views",
      value: stats.totalViews,
      emoji: "👁️",
      color: styles.orange,
    },
  ];

  return (
    <div className={styles.page}>

      {/* HEADER */}

      <header className={styles.header}>
        <div>
          <span className={styles.label}>
            GETKNOWIFY ADMIN
          </span>

          <h1>New Year Wishes 2027</h1>

          <p>
            Explore creators, personalized
            greetings and engagement.
          </p>
        </div>

        <a
          href={buildUrl({
            expanded,
            wishPage:
              pagination.currentWishPage,
          })}
          className={styles.refresh}
        >
          ↻ Refresh
        </a>
      </header>

      {/* STATS */}

      <section className={styles.stats}>
        {cards.map((card) => (
          <article
            key={card.title}
            className={styles.statCard}
          >
            <div
              className={`${styles.icon} ${card.color}`}
            >
              {card.emoji}
            </div>

            <div>
              <p>{card.title}</p>

              <strong>
                {card.value.toLocaleString("en-IN")}
              </strong>
            </div>
          </article>
        ))}
      </section>

      {/* GROUPING OPTIONS */}

      <div className={styles.groupTabs}>
        <Link
          href={buildUrl({
            page: 1,
            group: "name",
          })}
          prefetch={false}
          className={
            group === "name"
              ? styles.activeTab
              : styles.tab
          }
        >
          👤 Group by Name
        </Link>

        <Link
          href={buildUrl({
            page: 1,
            group: "browser",
          })}
          prefetch={false}
          className={
            group === "browser"
              ? styles.activeTab
              : styles.tab
          }
        >
          📱 Group by Browser
        </Link>
      </div>

      {/* CREATOR PANEL */}

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <div>
            <h2>Wish Creators</h2>

            <p>
              {pagination.filteredTotal}{" "}
              {group === "name"
                ? "sender name groups"
                : "browser groups and older records"}
            </p>
          </div>

          <form
            method="GET"
            action="/new-year-wishes"
            className={styles.search}
          >
            <input
              type="hidden"
              name="group"
              value={group}
            />

            <input
              type="search"
              name="search"
              defaultValue={search}
              maxLength={50}
              placeholder="Search sender, receiver or ID"
              aria-label="Search wishes"
            />

            <button type="submit">
              Search
            </button>

            {search && (
              <Link
                href={`/new-year-wishes?group=${group}`}
                prefetch={false}
              >
                Clear
              </Link>
            )}
          </form>
        </div>

        {/* CREATOR LIST */}

        <div className={styles.creatorList}>
          {creators.length === 0 ? (
            <div className={styles.empty}>
              <h3>No creators found</h3>

              <p>Try a different search.</p>
            </div>
          ) : (
            creators.map(
              (creator: Creator) => {
                const isOpen =
                  expanded === creator.creatorId;

                return (
                  <article
                    key={creator.creatorId}
                    id={`creator-${creator.creatorId}`}
                    className={`${styles.creatorCard} ${
                      isOpen
                        ? styles.creatorOpen
                        : ""
                    }`}
                  >
                    {/* CREATOR SUMMARY */}

                    <Link
                      href={buildUrl({
                        expanded: isOpen
                          ? ""
                          : creator.creatorId,
                      })}
                      scroll={false}
                      prefetch={false}
                      aria-expanded={isOpen}
                      className={styles.creatorRow}
                    >
                      <div
                        className={styles.creatorIdentity}
                      >
                        <div
                          className={styles.creatorAvatar}
                        >
                          {creator.sender
                            .trim()
                            .charAt(0)
                            .toUpperCase() || "?"}
                        </div>

                        <div>
                          <h3>{creator.sender}</h3>

                          <p>
                            {group === "name"
                              ? "Sender name group"
                              : creator.hasOwner
                                ? "Identified browser"
                                : "Older wish"}
                          </p>
                        </div>
                      </div>

                      <div
                        className={styles.creatorMetric}
                      >
                        <strong>
                          {creator.totalWishes}
                        </strong>

                        <small>Wishes Created</small>
                      </div>

                      <div
                        className={styles.creatorMetric}
                      >
                        <strong>
                          {creator.totalViews}
                        </strong>

                        <small>Total Views</small>
                      </div>

                      <div
                        className={styles.creatorDate}
                      >
                        <small>Latest Activity</small>

                        <span>
                          {formatDate(
                            creator.latestActivity
                          )}
                        </span>
                      </div>

                      <span
                        className={styles.expandButton}
                      >
                        {isOpen
                          ? "▲ Hide Wishes"
                          : "▼ View Wishes"}
                      </span>
                    </Link>

                    {/* EXPANDED WISHES */}

                    {isOpen && (
                      <div
                        className={styles.expandedPanel}
                      >
                        <div
                          className={styles.expandedHeader}
                        >
                          <h3>
                            💌 Wishes created by{" "}
                            {creator.sender}
                          </h3>

                          <span>
                            {creator.totalWishes} wishes
                          </span>
                        </div>

                        <div
                          className={styles.wishesGrid}
                        >
                          {expandedWishes.map(
                            (
                              wish: Wish,
                              index: number
                            ) => (
                              <div
                                key={wish.wishId}
                                className={
                                  styles.wishCard
                                }
                              >
                                {/* WISH HEADER */}

                                <div
                                  className={
                                    styles.wishHeader
                                  }
                                >
                                  <div>
                                    <span
                                      className={
                                        styles.wishNumber
                                      }
                                    >
                                      WISH #
                                      {(pagination.currentWishPage -
                                        1) *
                                        pagination.wishLimit +
                                        index +
                                        1}
                                    </span>

                                    <h3>
                                      {getEmoji(
                                        wish.relationship
                                      )}{" "}
                                      For {wish.receiver}
                                    </h3>

                                    <p>
                                      From {wish.sender}
                                    </p>
                                  </div>

                                  <span
                                    className={
                                      styles.viewBadge
                                    }
                                  >
                                    👁️ {wish.views}
                                  </span>
                                </div>

                                {/* META */}

                                <div
                                  className={
                                    styles.wishMeta
                                  }
                                >
                                  <span>
                                    🌍{" "}
                                    {formatCountry(
                                      wish.country
                                    )}
                                  </span>

                                  <span>
                                    🌐{" "}
                                    {formatLanguage(
                                      wish.language
                                    )}
                                  </span>

                                  <span>
                                    {getEmoji(
                                      wish.relationship
                                    )}{" "}
                                    {wish.relationship}
                                  </span>

                                  <span>
                                    🎨 {wish.theme}
                                  </span>
                                </div>

                                {/* ACTUAL MESSAGE */}

                                <div
                                  className={
                                    styles.messageBox
                                  }
                                >
                                  <span
                                    className={
                                      styles.messageLabel
                                    }
                                  >
                                    PERSONAL MESSAGE
                                  </span>

                                  <h4 dir="auto">
                                    {wish.greeting.title}
                                  </h4>

                                  <p dir="auto">
                                    {wish.greeting.message}
                                  </p>

                                  {wish.greeting.from && (
                                    <div
                                      dir="auto"
                                      className={
                                        styles.signature
                                      }
                                    >
                                      {wish.greeting.from}

                                      <strong>
                                        {wish.sender}
                                      </strong>
                                    </div>
                                  )}
                                </div>

                                {/* ADDITIONAL DETAILS */}

                                <details
                                  className={
                                    styles.extraDetails
                                  }
                                >
                                  <summary>
                                    More greeting details
                                  </summary>

                                  <p>
                                    <strong>
                                      Surprise text
                                    </strong>
                                  </p>

                                  <p dir="auto">
                                    {
                                      wish.greeting
                                        .surprise
                                    }
                                  </p>

                                  <p>
                                    <strong>
                                      Opening button
                                    </strong>
                                  </p>

                                  <p dir="auto">
                                    {wish.greeting.open}
                                  </p>

                                  <p>
                                    <strong>
                                      Wish ID
                                    </strong>
                                  </p>

                                  <code>
                                    {wish.wishId}
                                  </code>
                                </details>

                                {/* FOOTER */}

                                <div
                                  className={
                                    styles.wishFooter
                                  }
                                >
                                  <span>
                                    📅{" "}
                                    {formatDate(
                                      wish.createdAt
                                    )}
                                  </span>
                                </div>
                              </div>
                            )
                          )}
                        </div>

                        {/* INDIVIDUAL WISH PAGINATION */}

                        {pagination.totalWishPages >
                          1 && (
                          <div
                            className={styles.pagination}
                          >
                            <span>
                              Wish page{" "}
                              {pagination.currentWishPage}
                              {" "}of{" "}
                              {pagination.totalWishPages}
                            </span>

                            <div>
                              {pagination.currentWishPage >
                                1 && (
                                <Link
                                  href={buildUrl({
                                    expanded:
                                      creator.creatorId,
                                    wishPage:
                                      pagination.currentWishPage -
                                      1,
                                  })}
                                  scroll={false}
                                  prefetch={false}
                                >
                                  ← Previous
                                </Link>
                              )}

                              {pagination.currentWishPage <
                                pagination.totalWishPages && (
                                <Link
                                  href={buildUrl({
                                    expanded:
                                      creator.creatorId,
                                    wishPage:
                                      pagination.currentWishPage +
                                      1,
                                  })}
                                  scroll={false}
                                  prefetch={false}
                                >
                                  Next →
                                </Link>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              }
            )
          )}
        </div>

        {/* MAIN PAGINATION */}

        <div className={styles.pagination}>
          <span>
            Page {pagination.currentPage} of{" "}
            {pagination.totalPages}
          </span>

          <div>
            {pagination.currentPage > 1 && (
              <Link
                href={buildUrl({
                  page:
                    pagination.currentPage - 1,
                })}
                prefetch={false}
              >
                ← Previous
              </Link>
            )}

            {pagination.currentPage <
              pagination.totalPages && (
              <Link
                href={buildUrl({
                  page:
                    pagination.currentPage + 1,
                })}
                prefetch={false}
              >
                Next →
              </Link>
            )}
          </div>
        </div>
      </section>

      <p className={styles.note}>
        {group === "name"
          ? "Sender names are entered by users. Different people using the same name may appear together."
          : "Browser groups use saved ownership information. Older wishes without ownership are displayed separately."}
      </p>

      <p className={styles.note}>
        🔒 Private greeting messages are available
        to authorized superadmins only in this dashboard.
      </p>
    </div>
  );
}