"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase, type DealListing } from "@/lib/supabase";
import {
  ExternalLink,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Building2,
  TrendingUp,
  Target,
  AlertTriangle,
  Search,
  MapPin,
  DollarSign,
  X,
} from "lucide-react";

// ─── Helpers ────────────────────────────────────────────────────────

function fmt(amount: number | null): string {
  if (amount === null || amount === undefined) return "—";
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `$${Math.round(amount / 1_000)}K`;
  return `$${amount.toLocaleString()}`;
}

function parseJson<T>(val: T | string): T {
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return val as T; }
  }
  return val;
}

const gradeConfig: Record<string, { bg: string; text: string; border: string; glow: string }> = {
  A: { bg: "bg-emerald-500/15", text: "text-emerald-400", border: "border-emerald-500/30", glow: "shadow-emerald-500/20" },
  B: { bg: "bg-blue-500/15", text: "text-blue-400", border: "border-blue-500/30", glow: "shadow-blue-500/20" },
  C: { bg: "bg-amber-500/15", text: "text-amber-400", border: "border-amber-500/30", glow: "shadow-amber-500/20" },
  D: { bg: "bg-orange-500/15", text: "text-orange-400", border: "border-orange-500/30", glow: "shadow-orange-500/20" },
  F: { bg: "bg-red-500/15", text: "text-red-400", border: "border-red-500/30", glow: "shadow-red-500/20" },
};

const statusConfig: Record<string, { bg: string; text: string }> = {
  new: { bg: "bg-blue-500/20", text: "text-blue-300" },
  reviewed: { bg: "bg-purple-500/20", text: "text-purple-300" },
  contacted: { bg: "bg-emerald-500/20", text: "text-emerald-300" },
  rejected: { bg: "bg-red-500/20", text: "text-red-300" },
  archived: { bg: "bg-zinc-500/20", text: "text-zinc-400" },
};

const recConfig: Record<string, { bg: string; text: string }> = {
  "worth pursuing": { bg: "bg-emerald-500/20", text: "text-emerald-300" },
  "maybe": { bg: "bg-amber-500/20", text: "text-amber-300" },
  "pass": { bg: "bg-red-500/20", text: "text-red-300" },
};

const breakdownLabels: Record<string, string> = {
  ebitda_fit: "EBITDA Fit",
  industry_fit: "Industry Fit",
  location_match: "Location",
  customer_concentration: "Customer Diversification",
  revenue_trend: "Revenue Trend",
  asset_base: "Asset Base",
  deal_complexity: "Deal Simplicity",
};

// ─── Components ─────────────────────────────────────────────────────

function ScoreBar({ score, label }: { score: number; label: string }) {
  const color = score >= 75 ? "bg-emerald-500" : score >= 50 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-44 text-zinc-400 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${score}%` }} />
      </div>
      <span className="w-8 text-right font-mono text-xs text-zinc-500">{score}</span>
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon }: { label: string; value: string | number; sub?: string; icon: React.ElementType }) {
  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</span>
        <Icon className="h-4 w-4 text-zinc-600" />
      </div>
      <div className="text-2xl font-bold tracking-tight">{value}</div>
      {sub && <div className="text-xs text-zinc-500 mt-1">{sub}</div>}
    </div>
  );
}

function DealCard({ deal, onStatusChange }: { deal: DealListing; onStatusChange: (id: string, status: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const g = gradeConfig[deal.grade] || gradeConfig.C;
  const rec = recConfig[deal.ai_recommendation] || recConfig.maybe;
  const st = statusConfig[deal.status] || statusConfig.new;
  const risks = parseJson<string[]>(deal.ai_risks) || [];
  const questions = parseJson<string[]>(deal.ai_questions) || [];
  const breakdown = parseJson<Record<string, number>>(deal.score_breakdown) || {};

  return (
    <div className={`bg-zinc-900/60 border ${g.border} rounded-xl overflow-hidden transition-all hover:shadow-lg ${g.glow}`}>
      {/* Header */}
      <div className="p-5 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-sm font-bold font-mono ${g.bg} ${g.text} border ${g.border}`}>
                {deal.score} {deal.grade}
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${rec.bg} ${rec.text}`}>
                {deal.ai_recommendation || "pending"}
              </span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${st.bg} ${st.text}`}>
                {deal.status}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-zinc-100 truncate">{deal.title}</h3>
            <p className="text-sm text-zinc-400 mt-1 line-clamp-1">{deal.ai_summary}</p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold text-zinc-100">{fmt(deal.ebitda)}</div>
            <div className="text-xs text-zinc-500">EBITDA</div>
          </div>
        </div>

        <div className="flex items-center gap-6 mt-3 text-sm text-zinc-500">
          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {deal.location || "—"}</span>
          <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {deal.industry || "—"}</span>
          <span className="flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" /> Ask: {fmt(deal.asking_price)}</span>
          <span className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> Rev: {fmt(deal.revenue)}</span>
          <div className="ml-auto">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </div>
      </div>

      {/* Expanded Detail */}
      {expanded && (
        <div className="border-t border-zinc-800 p-5 space-y-5 bg-zinc-950/40">
          {/* Score Breakdown */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-3">Score Breakdown</h4>
            <div className="space-y-2">
              {Object.entries(breakdown).map(([key, value]) => (
                <ScoreBar key={key} label={breakdownLabels[key] || key} score={value} />
              ))}
            </div>
          </div>

          {/* AI Analysis */}
          <div>
            <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-2">AI Analysis</h4>
            <p className="text-sm text-zinc-300">{deal.ai_reasoning}</p>
          </div>

          {/* Risks */}
          {risks.length > 0 && (
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> Key Risks
              </h4>
              <ul className="space-y-1">
                {risks.map((risk, i) => (
                  <li key={i} className="text-sm text-zinc-400 flex items-start gap-2">
                    <span className="text-amber-500/60 mt-1">-</span> {risk}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Broker Questions */}
          {questions.length > 0 && (
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" /> Questions for Broker
              </h4>
              <ol className="space-y-1 list-decimal list-inside">
                {questions.map((q, i) => (
                  <li key={i} className="text-sm text-zinc-400">{q}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2 border-t border-zinc-800">
            <select
              value={deal.status}
              onChange={(e) => onStatusChange(deal.id, e.target.value)}
              className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-zinc-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="contacted">Contacted</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
            </select>
            {deal.url && (
              <a href={deal.url} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition-colors">
                <ExternalLink className="h-3.5 w-3.5" /> View Listing
              </a>
            )}
            {deal.broker_email && deal.broker_email !== "n/a" && (
              <a href={`mailto:${deal.broker_email}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition-colors">
                Email Broker
              </a>
            )}
            <span className="ml-auto text-xs text-zinc-600 italic">AI Draft — requires human review</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────

export default function HomePage() {
  const [deals, setDeals] = useState<DealListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from("deal_listings")
      .select("*")
      .order("score", { ascending: false });

    if (statusFilter !== "all") query = query.eq("status", statusFilter);
    if (gradeFilter !== "all") query = query.eq("grade", gradeFilter);

    const { data, error } = await query;
    if (error) console.error("Error:", error);
    else setDeals(data || []);
    setLoading(false);
  }, [statusFilter, gradeFilter]);

  useEffect(() => { fetchDeals(); }, [fetchDeals]);

  async function updateStatus(id: string, newStatus: string) {
    const { error } = await supabase
      .from("deal_listings")
      .update({ status: newStatus, reviewed_at: new Date().toISOString() })
      .eq("id", id);
    if (!error) {
      setDeals((prev) => prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d)));
    }
  }

  const filtered = searchQuery
    ? deals.filter((d) =>
        `${d.title} ${d.location} ${d.industry} ${d.ai_summary}`.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : deals;

  const totalDeals = filtered.length;
  const avgScore = totalDeals > 0 ? Math.round(filtered.reduce((s, d) => s + (d.score || 0), 0) / totalDeals) : 0;
  const worthPursuing = filtered.filter((d) => d.ai_recommendation === "worth pursuing").length;
  const newDeals = filtered.filter((d) => d.status === "new").length;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                <span className="text-emerald-400">CIM</span> Review Pipeline
              </h1>
              <p className="text-xs text-zinc-500 mt-0.5">
                Lower Mainland · $500K–$2M EBITDA · Construction & Trades
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-600">Meister Strategies</span>
              <button
                onClick={fetchDeals}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-zinc-800 border border-zinc-700 text-zinc-300 hover:bg-zinc-700 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Deals" value={totalDeals} icon={Building2} />
          <StatCard label="Avg Score" value={`${avgScore}/100`} icon={TrendingUp} />
          <StatCard label="Worth Pursuing" value={worthPursuing} icon={Target} />
          <StatCard label="Unreviewed" value={newDeals} icon={Search} />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search deals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-8 py-2 text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-emerald-500/50 focus:border-emerald-500/50"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2">
                <X className="h-3.5 w-3.5 text-zinc-500 hover:text-zinc-300" />
              </button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="reviewed">Reviewed</option>
            <option value="contacted">Contacted</option>
            <option value="rejected">Rejected</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
          >
            <option value="all">All Grades</option>
            <option value="A">Grade A</option>
            <option value="B">Grade B</option>
            <option value="C">Grade C</option>
            <option value="D">Grade D</option>
          </select>
        </div>

        {/* Deal Cards */}
        <div className="space-y-4">
          {filtered.map((deal) => (
            <DealCard key={deal.id} deal={deal} onStatusChange={updateStatus} />
          ))}
          {filtered.length === 0 && !loading && (
            <div className="text-center py-16">
              <Building2 className="h-12 w-12 text-zinc-700 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-zinc-400">No deals found</h3>
              <p className="text-sm text-zinc-600 mt-1">
                Run the CIM Review automation to populate the pipeline.
              </p>
            </div>
          )}
          {loading && (
            <div className="text-center py-16">
              <RefreshCw className="h-8 w-8 text-zinc-600 mx-auto mb-3 animate-spin" />
              <p className="text-sm text-zinc-500">Loading deals...</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="text-center py-8 border-t border-zinc-800">
          <p className="text-xs text-zinc-600">
            AI Draft — All analysis requires human review before action · Meister Strategies CIM Review Automation
          </p>
        </footer>
      </main>
    </div>
  );
}
