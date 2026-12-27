import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trash2, ExternalLink, Loader2, GitCompareArrows } from "lucide-react";
import { api, formatINR } from "../lib/api";

export default function SavedPage() {
  const [scenarios, setScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.listScenarios();
      setScenarios(data.scenarios || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (shortId) => {
    try {
      await api.deleteScenario(shortId);
      setScenarios((prev) => prev.filter((s) => s.shortId !== shortId));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Saved Scenarios</h1>
          <p className="text-xs text-slate-500">
            Persisted in MongoDB Atlas — survives server restarts and redeploys.
          </p>
        </div>
        <Link
          to="/compare"
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
        >
          <GitCompareArrows className="h-3.5 w-3.5" /> Compare Any Two
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading scenarios...
        </div>
      ) : scenarios.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">No saved scenarios yet.</p>
          <p className="mt-1 text-xs text-slate-500">
            Run an estimate on the Advisor page and click “Save &amp; Get Share Link”.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Go to Advisor
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {scenarios.map((s) => (
            <div key={s.shortId} className="card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-slate-900">{s.name}</h2>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                    {s.estimate?.recommendation?.serviceModel} /{" "}
                    {s.estimate?.recommendation?.deploymentModel}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {s.workload.users} users · Peak {s.estimate?.summary?.peakRps} req/s ·{" "}
                  {s.workload.storageGb} GB storage
                </p>
                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <span className="text-slate-500">Optimal Mixed Plan: </span>
                  <span className="font-bold text-slate-900">
                    {formatINR(s.estimate?.mixedPlan?.total)}/mo
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Link
                  to={`/scenario/${s.shortId}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                >
                  Open share link <ExternalLink className="h-3 w-3" />
                </Link>
                <button
                  onClick={() => handleDelete(s.shortId)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete scenario"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
