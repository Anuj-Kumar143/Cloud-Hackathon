import React, { useEffect, useState } from "react";
import { Loader2, Play, RotateCcw, AlertCircle } from "lucide-react";
import { api } from "../lib/api";
import ResultsDashboard from "../components/ResultsDashboard";

const FALLBACK_CURVE = [
  12, 8, 6, 5, 8, 18, 45, 110, 260, 390, 340, 290,
  210, 240, 310, 280, 190, 120, 75, 52, 40, 28, 18, 14,
];

export default function AdvisorPage() {
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState({
    name: "College ERP",
    users: 120,
    storageGb: 250,
    dataOutGb: 180,
    osControlNeeded: false,
    dataOnCampus: true,
    trafficCurve: FALLBACK_CURVE,
  });
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedShareUrl, setSavedShareUrl] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cfg = await api.getConfig();
        if (!active) return;
        setTemplates(cfg.templates || []);
        const first = cfg.templates?.[0];
        if (first) {
          const initial = {
            name: first.name,
            users: first.users,
            storageGb: first.storageGb,
            dataOutGb: first.dataOutGb,
            osControlNeeded: first.osControlNeeded,
            dataOnCampus: first.dataOnCampus,
            trafficCurve: [...first.trafficCurve],
          };
          setForm(initial);
          const est = await api.estimate(initial);
          if (active) setEstimate(est);
        }
      } catch (err) {
        if (active) setError(`Could not reach backend API (${api.baseUrl}). ${err.message}`);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const applyTemplate = (tpl) => {
    setSavedShareUrl("");
    setError("");
    const next = {
      name: tpl.name,
      users: tpl.users,
      storageGb: tpl.storageGb,
      dataOutGb: tpl.dataOutGb,
      osControlNeeded: tpl.osControlNeeded,
      dataOnCampus: tpl.dataOnCampus,
      trafficCurve: [...tpl.trafficCurve],
    };
    setForm(next);
    runEstimate(next);
  };

  const updateHour = (idx, value) => {
    const num = value === "" ? 0 : Math.max(0, Number(value) || 0);
    setForm((prev) => {
      const next = [...prev.trafficCurve];
      next[idx] = num;
      return { ...prev, trafficCurve: next };
    });
  };

  const runEstimate = async (payload = form) => {
    setLoading(true);
    setError("");
    setSavedShareUrl("");
    try {
      const data = await api.estimate(payload);
      setEstimate(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await api.saveScenario(form);
      const url = `${window.location.origin}${res.sharePath}`;
      setSavedShareUrl(url);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
    } catch (err) {
      setError(`Could not save scenario: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro Hero */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-900 via-brand-700 to-indigo-600 p-6 text-white shadow-sm">
        <div className="max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
            ABES Cloud Hackathon 2026 · Problem 2
          </div>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
            Plan your cloud stack before you spend a rupee.
          </h1>
          <p className="mt-2 text-sm text-indigo-100">
            Enter your workload and 24-hour traffic curve to get a transparent service &amp; deployment
            recommendation, monthly cost breakdown on the ABES Cloud rate card, elasticity simulation,
            mixed-plan optimizer, and break-even analysis.
          </p>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Workload Form */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">1. Describe Your Workload</h2>
            <p className="text-xs text-slate-500">Pick a quick template or customize every input below.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runEstimate();
          }}
          className="space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Scenario Name</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Total Users</span>
              <input
                type="number"
                min="1"
                value={form.users}
                onChange={(e) => setForm({ ...form, users: Math.max(1, Number(e.target.value) || 1) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Storage (GB)</span>
              <input
                type="number"
                min="0"
                value={form.storageGb}
                onChange={(e) => setForm({ ...form, storageGb: Math.max(0, Number(e.target.value) || 0) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                required
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Data Transfer Out (GB/mo)</span>
              <input
                type="number"
                min="0"
                value={form.dataOutGb}
                onChange={(e) => setForm({ ...form, dataOutGb: Math.max(0, Number(e.target.value) || 0) })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                required
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.osControlNeeded}
                onChange={(e) => setForm({ ...form, osControlNeeded: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                <span className="font-semibold">OS-level control needed</span>{" "}
                <span className="text-xs text-slate-500">(custom packages / kernel)</span>
              </span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.dataOnCampus}
                onChange={(e) => setForm({ ...form, dataOnCampus: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                <span className="font-semibold">Data must stay on campus</span>{" "}
                <span className="text-xs text-slate-500">(data residency constraint)</span>
              </span>
            </label>
          </div>

          {/* 24-Hour Traffic Curve */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                24-Hour Traffic Curve (requests/sec for hours 00–23)
              </span>
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, trafficCurve: [...FALLBACK_CURVE] }))}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-brand-700"
              >
                <RotateCcw className="h-3 w-3" /> Reset curve
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12">
              {form.trafficCurve.map((val, idx) => (
                <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-1.5">
                  <div className="text-[10px] font-semibold text-slate-500">
                    {String(idx).padStart(2, "0")}:00
                  </div>
                  <input
                    type="number"
                    min="0"
                    value={val}
                    onChange={(e) => updateHour(idx, e.target.value)}
                    className="mt-0.5 w-full rounded bg-white px-1 py-0.5 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {loading ? "Calculating..." : "Analyze Workload"}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      <ResultsDashboard
        estimate={estimate}
        onSave={handleSave}
        saving={saving}
        savedShareUrl={savedShareUrl}
      />
    </div>
  );
}
