"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  MousePointerClick,
  Megaphone,
  CalendarDays,
  ExternalLink,
  Power,
  Loader2,
  X,
} from "lucide-react";

const adsApi = axios.create({
  baseURL: "api/ads",
});
// Connect this instance to your existing authenticated admin API before deployment.

const emptyForm = {
  title: "",
  advertiser: "",
  image: "",
  targetUrl: "",
  placement: "HOME_TOP",
  startDate: "",
  endDate: "",
  status: "active",
  adType: "house",
  countries: "ALL",
  priority: 1,
};

const adTypes = {
  house: "Own advertisement",
  direct: "Direct advertiser",
  affiliate: "Affiliate",
};

function campaignStatus(ad, now = Date.now()) {
  if (ad.status !== "active") return "Paused";
  const start = Date.parse(ad.startDate);
  const end = Date.parse(ad.endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "Invalid dates";
  if (now < start) return "Scheduled";
  if (now > end) return "Expired";
  return "Running";
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString("en-GB", { timeZone: "UTC" })
    : "—";
}

function dateInput(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime())
    ? date.toISOString().slice(0, 10)
    : "";
}

function imageUrl(value) {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return new URL(value, "https://www.getknowify.com").href;
  }
  return httpUrl(value) ? value : "";
}

function httpUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export default function AdsPage() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingAd, setEditingAd] = useState(null);

  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState(emptyForm);

  // ============================================================
  // FETCH ADS
  // ============================================================

  const fetchAds = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError("");

      const response = await adsApi.get("");

      if (response.data?.success) {
        setAds(response.data.ads || []);
      } else {
        throw new Error(response.data?.message || "Failed to fetch advertisements");
      }
    } catch (error) {
      console.error("Failed to fetch ads:", error);
      setLoadError(error.response?.data?.message || error.message || "Failed to fetch advertisements");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAds();
  }, [fetchAds]);

  // ============================================================
  // FORM
  // ============================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openCreateModal = () => {
    setEditingAd(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditModal = (ad) => {
    setEditingAd(ad);

    setForm({
      title: ad.title || "",
      advertiser: ad.advertiser || "",
      image: ad.image || "",
      targetUrl: ad.targetUrl || "",
      placement: ad.placement || "HOME_TOP",
      startDate: dateInput(ad.startDate),
      endDate: dateInput(ad.endDate),
      status: ad.status || "active",
      adType: ad.adType || "house",
      countries: ad.countries?.length ? ad.countries.join(", ") : "ALL",
      priority: ad.priority ?? 1,
    });

    setShowModal(true);
  };

  // ============================================================
  // CREATE / UPDATE
  // ============================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const countries = [...new Set(form.countries.toUpperCase().split(/[\s,]+/).filter(Boolean))];
      if (!countries.length || countries.some(code => code !== "ALL" && !/^[A-Z]{2}$/.test(code))) {
        throw new Error("Enter ALL or two-letter country codes, e.g. IN, US, GB.");
      }
      if (countries.includes("ALL") && countries.length > 1) {
        throw new Error("Use ALL alone, or choose specific country codes.");
      }
      const priority = Number(form.priority);
      if (!Number.isSafeInteger(priority) || priority < 1) {
        throw new Error("Priority must be a positive whole number.");
      }
      if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
        throw new Error("End date must be on or after the start date.");
      }
      const image = imageUrl(form.image.trim());
      const targetUrl = form.targetUrl.trim();
      if (!httpUrl(image) || !httpUrl(targetUrl)) {
        throw new Error("Enter valid HTTP or HTTPS image and destination URLs.");
      }
      if (!form.title.trim() || !form.advertiser.trim()) {
        throw new Error("Title and advertiser are required.");
      }
      const payload = {
        ...form,
        title: form.title.trim(),
        advertiser: form.advertiser.trim(),
        image,
        targetUrl,
        countries,
        priority,
        startDate: `${form.startDate}T00:00:00.000Z`,
        endDate: `${form.endDate}T23:59:59.999Z`,
      };
      const response = editingAd
        ? await adsApi.put(`/${editingAd._id}`, payload)
        : await adsApi.post("", payload);
      if (!response.data?.success) {
        throw new Error(response.data?.message || "Failed to save advertisement");
      }

      setShowModal(false);
      setEditingAd(null);
      setForm(emptyForm);

      await fetchAds();
    } catch (error) {
      console.error("Save ad error:", error);

      alert(
        error.response?.data?.message || error.message ||
          "Failed to save advertisement"
      );
    } finally {
      setSaving(false);
    }
  };

  // ============================================================
  // DELETE
  // ============================================================

  const deleteAd = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this advertisement?"
    );

    if (!confirmed) return;

    try {
      const response = await adsApi.delete(`/${id}`);
      if (!response.data?.success) throw new Error(response.data?.message || "Delete failed");

      await fetchAds();
    } catch (error) {
      console.error("Delete ad error:", error);

      alert(
        error.response?.data?.message ||
          "Failed to delete advertisement"
      );
    }
  };

  // ============================================================
  // TOGGLE STATUS
  // ============================================================

  const toggleStatus = async (ad) => {
    try {
      const newStatus =
        ad.status === "active" ? "inactive" : "active";

      const response = await adsApi.put(`/${ad._id}`, {
        status: newStatus,
      });
      if (!response.data?.success) throw new Error(response.data?.message || "Status update failed");

      await fetchAds();
    } catch (error) {
      console.error("Toggle status error:", error);

      alert(
        error.response?.data?.message ||
          "Failed to update advertisement"
      );
    }
  };

  // ============================================================
  // STATS
  // ============================================================

  const totalAds = ads.length;

  const activeAds = ads.filter(
    (ad) => campaignStatus(ad) === "Running"
  ).length;

  const totalImpressions = ads.reduce(
    (sum, ad) => sum + (ad.impressions || 0),
    0
  );

  const totalClicks = ads.reduce(
    (sum, ad) => sum + (ad.clicks || 0),
    0
  );

  const ctr =
    totalImpressions > 0
      ? ((totalClicks / totalImpressions) * 100).toFixed(2)
      : "0.00";

  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 animate-spin text-blue-600" />

          <p className="text-sm font-medium text-zinc-500">
            Loading advertisements...
          </p>
        </div>
      </div>
    );
  }

  // ============================================================
  // PAGE
  // ============================================================

  return (
    <div className="min-h-screen space-y-8 bg-zinc-50/50 p-4 md:p-8">

      {/* HEADER */}

      <div className="flex flex-col gap-5 rounded-3xl border bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">

        <div>
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-xl bg-purple-100 p-2">
              <Megaphone className="h-6 w-6 text-purple-600" />
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900">
              Advertisement Manager
            </h1>
          </div>

          <p className="text-zinc-500">
            Manage your sponsored advertisements and campaigns.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          Create Advertisement
        </button>
      </div>

      {/* STATS */}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">

        <StatCard
          title="Total Ads"
          value={totalAds}
          icon={Megaphone}
          color="purple"
        />

        <StatCard
          title="Running Ads"
          value={activeAds}
          icon={Power}
          color="green"
        />

        <StatCard
          title="Impressions"
          value={totalImpressions}
          icon={Eye}
          color="blue"
        />

        <StatCard
          title="Clicks"
          value={totalClicks}
          icon={MousePointerClick}
          color="orange"
        />

        <StatCard
          title="CTR"
          value={`${ctr}%`}
          icon={ExternalLink}
          color="pink"
        />

      </div>

      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span>{loadError}</span>
          <button onClick={fetchAds} className="rounded-lg border border-red-300 px-3 py-2 font-semibold">Retry</button>
        </div>
      )}

      {/* ADS */}

      <Card className="rounded-3xl border-0 bg-white shadow-md">

        <CardHeader className="border-b border-zinc-100">
          <CardTitle className="text-xl">
            Advertisements
          </CardTitle>

          <CardDescription>
            Manage all advertisements running on GetKnowify.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">

          {loadError ? (
            <p className="p-6 text-sm text-zinc-500">Unable to load current campaigns.</p>
          ) : ads.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">

              <div className="mb-4 rounded-2xl bg-zinc-100 p-4">
                <Megaphone className="h-8 w-8 text-zinc-400" />
              </div>

              <h3 className="text-lg font-bold text-zinc-900">
                No advertisements yet
              </h3>

              <p className="mt-1 max-w-md text-sm text-zinc-500">
                Create your first advertisement to start showing
                sponsored content on GetKnowify.
              </p>

              <button
                onClick={openCreateModal}
                className="mt-5 flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-zinc-800"
              >
                <Plus className="h-4 w-4" />
                Create Advertisement
              </button>

            </div>
          ) : (
            <div className="divide-y divide-zinc-100">

              {ads.map((ad) => {

                const adCtr =
                  ad.impressions > 0
                    ? (
                        ((ad.clicks || 0) / ad.impressions) *
                        100
                      ).toFixed(2)
                    : "0.00";

                const statusLabel = campaignStatus(ad);
                const isRunning = statusLabel === "Running";

                return (
                  <div
                    key={ad._id}
                    className="flex flex-col gap-5 p-5 transition hover:bg-zinc-50/50 lg:flex-row lg:items-center"
                  >

                    {/* IMAGE */}

                    <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl border bg-zinc-50 lg:w-48">
                      <img
                        src={imageUrl(ad.image || "")}
                        alt={ad.title}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* INFO */}

                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">

                        <h3 className="font-bold text-zinc-900">
                          {ad.title}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                            isRunning
                              ? "bg-green-100 text-green-700"
                              : "bg-zinc-100 text-zinc-500"
                          }`}
                        >
                          {statusLabel}
                        </span>

                      </div>

                      <p className="mt-1 text-sm font-medium text-zinc-500">
                        {ad.advertiser}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">

                        <span className="rounded-lg bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-600">
                          {ad.placement}
                        </span>

                        <span className="flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-medium text-zinc-600">
                          <CalendarDays className="h-3 w-3" />

                          {dateLabel(ad.startDate)} - {dateLabel(ad.endDate)} (UTC)
                        </span>
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                          {adTypes[ad.adType] || adTypes.house}
                        </span>
                        <span className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[11px] font-semibold text-zinc-600">
                          {ad.countries?.length ? ad.countries.join(", ") : "ALL"} · Priority {ad.priority ?? 1}
                        </span>

                      </div>

                    </div>

                    {/* PERFORMANCE */}

                    <div className="grid grid-cols-3 gap-4 lg:w-[300px]">

                      <Performance
                        icon={Eye}
                        label="Impressions"
                        value={(ad.impressions || 0).toLocaleString()}
                      />

                      <Performance
                        icon={MousePointerClick}
                        label="Clicks"
                        value={(ad.clicks || 0).toLocaleString()}
                      />

                      <Performance
                        icon={ExternalLink}
                        label="CTR"
                        value={`${adCtr}%`}
                      />

                    </div>

                    {/* ACTIONS */}

                    <div className="flex items-center gap-2">

                      <button
                        onClick={() => toggleStatus(ad)}
                        title={
                          ad.status === "active"
                            ? "Disable advertisement"
                            : "Enable advertisement"
                        }
                        className={`rounded-xl p-2.5 transition ${
                          ad.status === "active"
                            ? "bg-green-50 text-green-600 hover:bg-green-100"
                            : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200"
                        }`}
                      >
                        <Power className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => openEditModal(ad)}
                        className="rounded-xl bg-blue-50 p-2.5 text-blue-600 transition hover:bg-blue-100"
                        title="Edit advertisement"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => deleteAd(ad._id)}
                        className="rounded-xl bg-red-50 p-2.5 text-red-600 transition hover:bg-red-100"
                        title="Delete advertisement"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                    </div>

                  </div>
                );
              })}

            </div>
          )}

        </CardContent>

      </Card>

      {/* CREATE / EDIT MODAL */}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b p-6">

              <div>
                <h2 className="text-xl font-bold text-zinc-900">
                  {editingAd
                    ? "Edit Advertisement"
                    : "Create Advertisement"}
                </h2>

                <p className="mt-1 text-sm text-zinc-500">
                  Configure your sponsored advertisement.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="rounded-xl bg-zinc-100 p-2 text-zinc-500 hover:bg-zinc-200"
              >
                <X className="h-5 w-5" />
              </button>

            </div>

            {/* FORM */}

            <form
              onSubmit={handleSubmit}
              className="space-y-5 p-6"
            >

              <div className="grid gap-5 md:grid-cols-2">

                <FormField
                  label="Advertiser Name"
                  name="advertiser"
                  value={form.advertiser}
                  onChange={handleChange}
                  placeholder="ABC Academy"
                  required
                />

                <FormField
                  label="Advertisement Title"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Learn Web Development"
                  required
                />

              </div>

              <FormField
                label="Banner Image URL"
                name="image"
                value={form.image}
                onChange={handleChange}
                placeholder="https://www.getknowify.com/ads/my-banner.jpg"
                required
              />

              {form.image && (
                <div className="overflow-hidden rounded-xl border bg-zinc-50">
                  <img
                    src={imageUrl(form.image)}
                    alt="Advertisement preview"
                    className="max-h-48 w-full object-contain"
                  />
                </div>
              )}

              <FormField
                label="Destination URL"
                name="targetUrl"
                value={form.targetUrl}
                onChange={handleChange}
                placeholder="https://example.com"
                required
              />

              <div className="grid gap-5 md:grid-cols-2">

                <FormSelect
                  label="Placement"
                  name="placement"
                  value={form.placement}
                  onChange={handleChange}
                  options={[
                    ["HOME_TOP", "Home - Top"],
                    ["HOME_MIDDLE", "Home - Middle"],
                    ["HOME_BOTTOM", "Home - Bottom"],
                    ["HOME_SIDEBAR", "Home - Sidebar"],
                    ["ARTICLE_TOP", "Article - Top"],
                    ["ARTICLE_MIDDLE", "Article - Middle"],
                    ["ARTICLE_BOTTOM", "Article - Bottom"],
                    ["ARTICLE_SIDEBAR", "Article - Sidebar"],
                  ]}
                />

                <FormSelect
                  label="Status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  options={[
                    ["active", "Active"],
                    ["inactive", "Inactive"],
                  ]}
                />

              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <FormSelect
                  label="Advertisement Type"
                  name="adType"
                  value={form.adType}
                  onChange={handleChange}
                  options={Object.entries(adTypes)}
                />
                <FormField
                  label="Priority (higher shows first)"
                  name="priority"
                  type="number"
                  min={1}
                  step={1}
                  value={form.priority}
                  onChange={handleChange}
                  required
                />
              </div>
              <FormField
                label="Target Countries (ALL or codes separated by commas)"
                name="countries"
                value={form.countries}
                onChange={handleChange}
                placeholder="ALL or IN, US, GB"
                required
              />
              <p className="text-xs text-zinc-500">Examples: IN = India, US = United States, GB = United Kingdom. ALL = worldwide.</p>
              <p className="text-xs text-zinc-500">Campaign dates use UTC. The end date includes the full selected day.</p>
              <div className="grid gap-5 md:grid-cols-2">

                <FormField
                  label="Start Date"
                  name="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={handleChange}
                  required
                />

                <FormField
                  label="End Date"
                  name="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={handleChange}
                  required
                />

              </div>

              {/* ACTIONS */}

              <div className="flex justify-end gap-3 border-t pt-5">

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-bold text-zinc-600 hover:bg-zinc-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}

                  {editingAd
                    ? "Update Advertisement"
                    : "Create Advertisement"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

// ============================================================
// STAT CARD
// ============================================================

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}) {
  const colors = {
    purple: "bg-purple-50 text-purple-600",
    green: "bg-green-50 text-green-600",
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    pink: "bg-pink-50 text-pink-600",
  };

  return (
    <Card className="rounded-3xl border-0 bg-white shadow-md">
      <CardContent className="p-5">

        <div className="flex items-start justify-between">

          <div>
            <p className="text-xs font-bold text-zinc-500">
              {title}
            </p>

            <h2 className="mt-2 text-2xl font-black text-zinc-900">
              {typeof value === "number"
                ? value.toLocaleString()
                : value}
            </h2>
          </div>

          <div
            className={`rounded-xl p-2.5 ${colors[color]}`}
          >
            <Icon className="h-5 w-5" />
          </div>

        </div>

      </CardContent>
    </Card>
  );
}

// ============================================================
// PERFORMANCE
// ============================================================

function Performance({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div>
      <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-zinc-400">
        <Icon className="h-3 w-3" />
        {label}
      </div>

      <p className="text-sm font-black text-zinc-800">
        {value}
      </p>
    </div>
  );
}

// ============================================================
// FORM FIELD
// ============================================================

function FormField({
  label,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
  min,
  step,
  required = false,
}) {
  return (
    <div>

      <label className="mb-2 block text-sm font-bold text-zinc-700">
        {label}
      </label>

      <input
        type={type}
        min={min}
        step={step}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      />

    </div>
  );
}

// ============================================================
// FORM SELECT
// ============================================================

function FormSelect({
  label,
  name,
  value,
  onChange,
  options,
}) {
  return (
    <div>

      <label className="mb-2 block text-sm font-bold text-zinc-700">
        {label}
      </label>

      <select
        name={name}
        value={value}
        onChange={onChange}
        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

    </div>
  );
}