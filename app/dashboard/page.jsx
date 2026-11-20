"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Mail, Brain, Users, FileQuestion, Sparkles, Activity, Loader2, Calendar, Smile, RefreshCw } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const emptyData = { letters: [], quizzes: [], nhiequizzes: [], scores: [] };
const asArray = (value) => (Array.isArray(value) ? value : []);
const localDateInput = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const parseLocalDate = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};
const validDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

function StatCard({ title, subtitle, value, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
    pink: "bg-pink-50 text-pink-600",
    green: "bg-green-50 text-green-600",
    zinc: "bg-zinc-100 text-zinc-600",
  };
  return (
    <Card className="rounded-3xl border-0 bg-white shadow-md transition-transform duration-300 hover:-translate-y-1">
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-zinc-500">{title}</p>
            <p className="mb-2 truncate text-[10px] text-zinc-400">{subtitle}</p>
            <h2 className="mt-1 text-2xl font-black tracking-tight text-zinc-900 lg:text-3xl">
              {Number(value || 0).toLocaleString()}
            </h2>
          </div>
          <div className={`shrink-0 rounded-xl p-2.5 ${colors[color] || colors.zinc}`}>
            <Icon size={20} strokeWidth={2.5} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [rawData, setRawData] = useState(emptyData);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [dateFilter, setDateFilter] = useState("today");
  const [customDates, setCustomDates] = useState(() => ({
    start: localDateInput(),
    end: localDateInput(),
  }));

  async function fetchAllData(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      // No custom visitor tracking API is called.
      const endpoints = ["/api/letters", "/api/quizzes", "/api/nhie", "/api/scores"];
      const results = await Promise.allSettled(endpoints.map((url) => axios.get(url)));
      const data = results.map((result) => result.status === "fulfilled" ? result.value.data : null);

      const [letters, quizzes, nhiequizzes, scores] = data;
      setRawData({
        letters: asArray(Array.isArray(letters) ? letters : letters?.letters),
        quizzes: asArray(Array.isArray(quizzes) ? quizzes : quizzes?.quizzes),
        nhiequizzes: asArray(Array.isArray(nhiequizzes) ? nhiequizzes : (nhiequizzes?.nhiequizzes ?? nhiequizzes?.quizzes)),
        scores: asArray(Array.isArray(scores) ? scores : scores?.scores),
      });

      const failed = results.flatMap((result, index) => result.status === "rejected" ? [endpoints[index]] : []);
      if (failed.length) setError(`Some data could not be loaded: ${failed.join(", ")}.`);
    } catch (err) {
      console.error("Dashboard Fetch Error:", err);
      setError("Unable to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { fetchAllData(); }, []);

  const stats = useMemo(() => {
    const now = new Date();
    let start = new Date(0);
    let end = new Date(now);
    end.setHours(23, 59, 59, 999);

    if (dateFilter === "today") {
      start = new Date(now);
      start.setHours(0, 0, 0, 0);
    } else if (dateFilter === "7d" || dateFilter === "30d") {
      start = new Date(now);
      start.setDate(now.getDate() - (dateFilter === "7d" ? 6 : 29));
      start.setHours(0, 0, 0, 0);
    } else if (dateFilter === "custom") {
      start = parseLocalDate(customDates.start);
      end = parseLocalDate(customDates.end);
      end.setHours(23, 59, 59, 999);
    }

    const inRange = (item) => {
      const d = validDate(item?.createdAt);
      return d && d >= start && d <= end;
    };
    const letters = rawData.letters.filter(inRange);
    const quizzes = rawData.quizzes.filter(inRange);
    const nhie = rawData.nhiequizzes.filter(inRange);
    const scores = rawData.scores.filter(inRange);
    const names = (items) => new Set(items.map((s) => s.playerName?.trim().toLowerCase()).filter(Boolean)).size;

    const recentQuizzes = [
      ...quizzes.map((q) => ({ ...q, kind: "Quiz" })),
      ...nhie.map((n) => ({ ...n, kind: "NHIE", quizTitle: n.quizTitle || `NHIE Game (${n.creatorName || "Anonymous"})` })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);

    const chartData = [];
    if (start <= end) {
      if (dateFilter === "today") {
        for (let hour = 0; hour <= now.getHours(); hour++) {
          const sameHour = (item) => {
            const d = validDate(item.createdAt);
            return d && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate() && d.getHours() === hour;
          };
          chartData.push({
            name: `${hour % 12 || 12} ${hour >= 12 ? "PM" : "AM"}`,
            ActiveUsers: names(scores.filter(sameHour)),
            Quizzes: quizzes.filter(sameHour).length,
            NHIEQuizzes: nhie.filter(sameHour).length,
            Letters: letters.filter(sameHour).length,
            Attempts: scores.filter(sameHour).length,
          });
        }
      } else {
        let first = new Date(start);
        if (dateFilter === "all") {
          const timestamps = [...rawData.letters, ...rawData.quizzes, ...rawData.nhiequizzes, ...rawData.scores]
            .map((item) => validDate(item.createdAt)?.getTime())
            .filter((time) => time != null);
          first = timestamps.length ? new Date(Math.min(...timestamps)) : new Date(now);
          first.setHours(0, 0, 0, 0);
        }
        // Cap chart points to protect the browser; cards still count the entire selected range.
        const days = Math.max(1, Math.ceil((end - first) / 86400000));
        const stride = Math.max(1, Math.ceil(days / 365));
        for (let d = new Date(first); d <= end; d.setDate(d.getDate() + stride)) {
          const from = new Date(d);
          const to = new Date(d);
          to.setDate(to.getDate() + stride);
          const withinBucket = (item) => {
            const time = validDate(item.createdAt);
            return time && time >= from && time < to && time <= end;
          };
          chartData.push({
            name: from.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
            ActiveUsers: names(scores.filter(withinBucket)),
            Quizzes: quizzes.filter(withinBucket).length,
            NHIEQuizzes: nhie.filter(withinBucket).length,
            Letters: letters.filter(withinBucket).length,
            Attempts: scores.filter(withinBucket).length,
          });
        }
      }
    }

    return {
      lettersCount: letters.length,
      quizzesCount: quizzes.length,
      nhiequizzesCount: nhie.length,
      scoresCount: scores.length,
      uniqueUsers: names(scores),
      questionsCount: quizzes.reduce((count, q) => count + (q.questions?.length || 0), 0)
        + nhie.reduce((count, n) => count + (n.questions?.length || 0), 0),
      recentQuizzes,
      chartData,
    };
  }, [rawData, dateFilter, customDates]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
        <p className="font-medium text-zinc-500">Loading platform data...</p>
      </div>
    );
  }

  const chartSeries = [
    { dataKey: "ActiveUsers", name: "Active Players", color: "#f97316" },
    { dataKey: "Quizzes", name: "Standard Quizzes", color: "#9333ea" },
    { dataKey: "NHIEQuizzes", name: "NHIE Quizzes", color: "#22c55e" },
    { dataKey: "Letters", name: "Letters", color: "#3b82f6" },
    { dataKey: "Attempts", name: "Game Attempts", color: "#ec4899" },
  ];

  return (
    <div className="min-h-screen space-y-8 bg-zinc-50/50 p-4 md:p-8">
      <div className="flex flex-col justify-between gap-6 rounded-3xl border bg-white p-6 shadow-sm lg:flex-row lg:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 md:text-4xl">Analytics Overview</h1>
          <p className="mt-2 text-zinc-500">Quiz, NHIE, game attempt and letter activity. Traffic reports are in Google Analytics.</p>
          <a href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-blue-600 hover:underline">Open Google Analytics</a>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 h-5 w-5 text-zinc-400" />
            <select aria-label="Date range" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 pl-10 text-sm font-medium text-zinc-900">
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="all">All Time</option>
              <option value="custom">Custom Date Range...</option>
            </select>
          </div>
          {dateFilter === "custom" && (
            <div className="flex items-center gap-2">
              <input aria-label="Start date" type="date" value={customDates.start} onChange={(e) => setCustomDates((prev) => ({ ...prev, start: e.target.value }))} className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-sm" />
              <span className="text-zinc-400">to</span>
              <input aria-label="End date" type="date" value={customDates.end} onChange={(e) => setCustomDates((prev) => ({ ...prev, end: e.target.value }))} className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-sm" />
            </div>
          )}
          <button type="button" onClick={() => fetchAllData(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-semibold hover:bg-zinc-50 disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{error}</div>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Active Players" subtitle="Unique score player names" value={stats.uniqueUsers} icon={Users} color="orange" />
        <StatCard title="Quizzes Created" subtitle="Standard trivia" value={stats.quizzesCount} icon={Brain} color="purple" />
        <StatCard title="NHIE Created" subtitle="Never Have I Ever" value={stats.nhiequizzesCount} icon={Smile} color="green" />
        <StatCard title="Game Attempts" subtitle="Scores submitted" value={stats.scoresCount} icon={Sparkles} color="pink" />
        <StatCard title="Letters Created" subtitle="In selected period" value={stats.lettersCount} icon={Mail} color="blue" />
        <StatCard title="Total Questions" subtitle="Across created games" value={stats.questionsCount} icon={FileQuestion} color="zinc" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="rounded-3xl border-0 bg-white shadow-md xl:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-indigo-100 p-2"><Activity className="h-5 w-5 text-indigo-600" /></div>
              <div>
                <CardTitle className="text-xl">Platform Growth & Activity</CardTitle>
                <CardDescription>{dateFilter === "today" ? "Hourly" : "Daily / grouped"} quiz and game activity. Does not include website visits.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e4e7" />
                  <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} minTickGap={20} />
                  <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)" }} />
                  <Legend verticalAlign="top" height={36} />
                  {chartSeries.map((series) => (
                    <Area key={series.dataKey} type="monotone" dataKey={series.dataKey} name={series.name} stroke={series.color} strokeWidth={2} fill={series.color} fillOpacity={0.08} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-0 bg-white shadow-md">
          <CardHeader className="border-b border-zinc-100 pb-3">
            <CardTitle className="text-xl">Recent Activities</CardTitle>
            <CardDescription>Recently created quizzes and NHIE games</CardDescription>
          </CardHeader>
          <CardContent className="max-h-[420px] space-y-3 overflow-y-auto pt-4">
            {stats.recentQuizzes.length ? stats.recentQuizzes.map((quiz, index) => (
              <div key={`${quiz._id || index}-${quiz.kind}`} className="rounded-2xl border border-zinc-100 p-3 hover:bg-blue-50/50">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="line-clamp-1 text-sm font-semibold text-zinc-900">{quiz.quizTitle || "Untitled Quiz"}</h3>
                  <span className="rounded bg-zinc-100 px-2 py-1 text-[10px] font-bold text-zinc-600">{quiz.kind}</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-zinc-500">
                  <span>by {quiz.creatorName || "Unknown"}</span>
                  <span>{validDate(quiz.createdAt)?.toLocaleDateString("en-US", { month: "short", day: "numeric" }) || ""}</span>
                </div>
              </div>
            )) : <p className="rounded-xl border border-dashed p-6 text-center text-sm text-zinc-400">No creations found for this period.</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
