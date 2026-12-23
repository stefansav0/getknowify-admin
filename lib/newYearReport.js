import "server-only";

import { connectNewYearDB } from "@/lib/newYearDB";
import { requireAdmin } from "@/lib/requireAdmin";

// ============================================
// ADMIN NEW YEAR REPORT
// ============================================

export async function getNewYearReport({
  search = "",
  page = 1,
  group = "name",
  expanded = "",
  wishPage = 1,
} = {}) {
  await requireAdmin();

  const connection = await connectNewYearDB();

  const collection =
    connection.db.collection("newyearwishes");

  const limit = 20;
  const wishLimit = 10;

  const groupMode =
    group === "browser" ? "browser" : "name";

  // ==========================================
  // SEARCH
  // ==========================================

  const safeSearch = String(search)
    .trim()
    .slice(0, 50);

  const escapedSearch = safeSearch.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  // ==========================================
  // IST DATE
  // ==========================================

  const indiaOffset = 330 * 60 * 1000;

  const indiaTime = new Date(
    Date.now() + indiaOffset
  );

  const todayStart = new Date(
    Date.UTC(
      indiaTime.getUTCFullYear(),
      indiaTime.getUTCMonth(),
      indiaTime.getUTCDate()
    ) - indiaOffset
  );

  const tomorrowStart = new Date(
    todayStart.getTime() + 86400000
  );

  // ==========================================
  // GROUPING RULES
  // ==========================================

  const normalizedSender = {
    $toLower: {
      $trim: {
        input: {
          $ifNull: ["$sender", "Unknown"],
        },
      },
    },
  };

  const creatorKey =
    groupMode === "browser"
      ? {
          $cond: [
            {
              $and: [
                {
                  $eq: [
                    { $type: "$ownerHash" },
                    "string",
                  ],
                },
                {
                  $ne: ["$ownerHash", ""],
                },
              ],
            },
            {
              $concat: [
                "browser:",
                "$ownerHash",
              ],
            },
            {
              $concat: [
                "legacy:",
                { $toString: "$_id" },
              ],
            },
          ],
        }
      : normalizedSender;

  // ==========================================
  // SEARCH MATCHING
  // ==========================================

  const matchesSearch = safeSearch
    ? {
        $or: [
          {
            $regexMatch: {
              input: {
                $ifNull: ["$sender", ""],
              },
              regex: escapedSearch,
              options: "i",
            },
          },

          {
            $regexMatch: {
              input: {
                $ifNull: ["$receiver", ""],
              },
              regex: escapedSearch,
              options: "i",
            },
          },

          {
            $eq: [
              "$wishId",
              { $literal: safeSearch },
            ],
          },
        ],
      }
    : true;

  // ==========================================
  // GROUP CREATORS
  // ==========================================

  const groupedPipeline = [
    {
      $sort: {
        createdAt: -1,
        _id: -1,
      },
    },

    {
      $group: {
        _id: creatorKey,

        creatorId: {
          $first: {
            $toString: "$_id",
          },
        },

        sender: {
          $first: "$sender",
        },

        totalWishes: {
          $sum: 1,
        },

        totalViews: {
          $sum: {
            $ifNull: ["$views", 0],
          },
        },

        latestActivity: {
          $first: "$createdAt",
        },

        latestCountry: {
          $first: "$country",
        },

        latestLanguage: {
          $first: "$language",
        },

        hasOwner: {
          $max: {
            $cond: [
              {
                $and: [
                  {
                    $eq: [
                      { $type: "$ownerHash" },
                      "string",
                    ],
                  },
                  {
                    $ne: ["$ownerHash", ""],
                  },
                ],
              },
              1,
              0,
            ],
          },
        },

        matched: {
          $max: {
            $cond: [
              matchesSearch,
              1,
              0,
            ],
          },
        },
      },
    },

    {
      $match: {
        matched: 1,
      },
    },

    {
      $sort: {
        latestActivity: -1,
        creatorId: -1,
      },
    },
  ];

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const [
    totalWishes,
    todayWishes,
    creatorStats,
    viewStats,
    creatorTotal,
  ] = await Promise.all([
    collection.countDocuments({}),

    collection.countDocuments({
      createdAt: {
        $gte: todayStart,
        $lt: tomorrowStart,
      },
    }),

    collection
      .aggregate(
        [
          {
            $match: {
              ownerHash: {
                $type: "string",
                $ne: "",
              },
            },
          },

          {
            $group: {
              _id: "$ownerHash",
            },
          },

          {
            $count: "total",
          },
        ],
        {
          allowDiskUse: true,
        }
      )
      .toArray(),

    collection
      .aggregate([
        {
          $group: {
            _id: null,

            total: {
              $sum: {
                $ifNull: ["$views", 0],
              },
            },
          },
        },
      ])
      .toArray(),

    collection
      .aggregate(
        [
          ...groupedPipeline,
          {
            $count: "total",
          },
        ],
        {
          allowDiskUse: true,
        }
      )
      .toArray(),
  ]);

  // ==========================================
  // PAGINATION
  // ==========================================

  const filteredTotal =
    creatorTotal[0]?.total || 0;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTotal / limit)
  );

  const requestedPage = Number(page);

  const currentPage =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0
      ? Math.min(requestedPage, totalPages)
      : 1;

  // ==========================================
  // FETCH GROUPED CREATORS
  // ==========================================

  const creators = await collection
    .aggregate(
      [
        ...groupedPipeline,

        {
          $skip: (currentPage - 1) * limit,
        },

        {
          $limit: limit,
        },
      ],
      {
        allowDiskUse: true,
      }
    )
    .toArray();

  // ==========================================
  // FETCH EXPANDED CREATOR'S WISHES
  // ==========================================

  const selectedCreator = creators.find(
    (creator) => creator.creatorId === expanded
  );

  let expandedWishes = [];

  let currentWishPage = 1;

  let totalWishPages = 1;

  if (selectedCreator) {
    totalWishPages = Math.max(
      1,
      Math.ceil(
        selectedCreator.totalWishes / wishLimit
      )
    );

    const requestedWishPage = Number(wishPage);

    currentWishPage =
      Number.isSafeInteger(requestedWishPage) &&
      requestedWishPage > 0
        ? Math.min(
            requestedWishPage,
            totalWishPages
          )
        : 1;

    expandedWishes = await collection
      .aggregate(
        [
          {
            $match: {
              $expr: {
                $eq: [
                  creatorKey,
                  {
                    $literal: selectedCreator._id,
                  },
                ],
              },
            },
          },

          {
            $sort: {
              createdAt: -1,
              _id: -1,
            },
          },

          {
            $skip:
              (currentWishPage - 1) * wishLimit,
          },

          {
            $limit: wishLimit,
          },

          {
            $project: {
              _id: 0,

              wishId: 1,
              sender: 1,
              receiver: 1,
              country: 1,
              language: 1,
              relationship: 1,
              theme: 1,
              views: 1,
              createdAt: 1,

              "greeting.title": 1,
              "greeting.message": 1,
              "greeting.from": 1,
              "greeting.surprise": 1,
              "greeting.open": 1,
            },
          },
        ],
        {
          allowDiskUse: true,
        }
      )
      .toArray();
  }

  // ==========================================
  // RETURN REPORT
  // ==========================================

  return {
    stats: {
      totalWishes,

      todayWishes,

      uniqueCreators:
        creatorStats[0]?.total || 0,

      totalViews:
        viewStats[0]?.total || 0,

      totalGroups: filteredTotal,
    },

    creators: creators.map((creator) => ({
      creatorId: creator.creatorId,

      sender: creator.sender || "Unknown",

      totalWishes: creator.totalWishes,

      totalViews: creator.totalViews,

      latestCountry:
        creator.latestCountry || "",

      latestLanguage:
        creator.latestLanguage || "",

      hasOwner: Boolean(creator.hasOwner),

      latestActivity: creator.latestActivity
        ? new Date(
            creator.latestActivity
          ).toISOString()
        : null,
    })),

    expandedWishes: expandedWishes.map((wish) => ({
      wishId: wish.wishId,

      sender: wish.sender || "Unknown",

      receiver: wish.receiver || "Unknown",

      country: wish.country || "",

      language: wish.language || "",

      relationship:
        wish.relationship || "Special",

      theme: wish.theme || "Gold",

      views: wish.views || 0,

      createdAt: wish.createdAt
        ? new Date(wish.createdAt).toISOString()
        : null,

      greeting: {
        title:
          wish.greeting?.title ||
          "Happy New Year",

        message:
          wish.greeting?.message ||
          "No message available.",

        from: wish.greeting?.from || "",

        surprise:
          wish.greeting?.surprise || "",

        open: wish.greeting?.open || "",
      },
    })),

    pagination: {
      currentPage,
      totalPages,
      filteredTotal,
      limit,

      currentWishPage,
      totalWishPages,
      wishLimit,
    },
  };
}