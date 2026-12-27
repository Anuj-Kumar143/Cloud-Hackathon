import React, { useEffect, useState } from "react";
import { Loader2, GitCompareArrows } from "lucide-react";
import { api, formatINR } from "../lib/api";

export default function ComparePage() {
  const [scenarios, setScenarios] = useState([]);
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await api.listScenarios();
        const list = data.scenarios || [];
        setScenarios(list);
        if (list.length >= 2) {
          setIdA(list[0].shortId);
          setIdB(list[1].shortId);
        }
      } catch (err) {
        setError(err.message);
      }
    })();
  }, []);

  const handleCompare = async () => {
    if (!idA || !idB) return;
    setLoading(true);
    setError("");
    try {
      const data = await api.compareScenarios(idA, idB);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const rows = result
    ? [
        ["Users", result.scenarioA.workload.users, result.scenarioB.workload.users],
        ["Storage (GB)", result.scenarioA.workload.storageGb, result.scenarioB.workload.storageGb],
        ["Data Out (GB)", result.scenarioA.workload.dataOutGb, result.scenarioB.workload.dataOutGb],
        [
          "Peak Traffic (req/s)",
          result.scenarioA.estimate.summary.peakRps,
          result.scenarioB.estimate.summary.peakRps,
        ],
        [
          "Recommended Service",
          result.scenarioA.estimate.recommendation.serviceModel,
          result.scenarioB.estimate.recommendation.serviceModel,
        ],
        [
          "Recommended Deployment",
          result.scenarioA.estimate.recommendation.deploymentModel,
          result.scenarioB.estimate.recommendation.deploymentModel,
        ],
        [
          "IaaS On-Demand / mo",
          formatINR(result.scenarioA.estimate.monthlyComparison[0].total),
          formatINR(result.scenarioB.estimate.monthlyComparison[0].total),
        ],
        [
          "IaaS Reserved / mo",
          formatINR(result.scenarioA.estimate.monthlyComparison[1].total),
          formatINR(result.scenarioB.estimate.monthlyComparison[1].total),
        ],
        [
          "PaaS / mo",
          formatINR(result.scenarioA.estimate.monthlyComparison[2].total),
          formatINR(result.scenarioB.estimate.monthlyComparison[2].total),
        ],
        [
          "SaaS / mo",
          formatINR(result.scenarioA.estimate.monthlyComparison[3].total),
          formatINR(result.scenarioB.estimate.monthlyComparison[3].total),
        ],
        [
          "On-Premise / mo",
          formatINR(result.scenarioA.estimate.monthlyComparison[4].total),
          formatINR(result.scenarioB.estimate.monthlyComparison[4].total),
        ],
        [
          "Optimal Mixed Plan / mo",
          formatINR(result.scenarioA.estimate.mixedPlan.total),
          formatINR(result.scenarioB.estimate.mixedPlan.total),
        ],
        [
          "Elasticity Waste Avoided",
          `${result.scenarioA.estimate.elasticity.overProvisioningWastePct}%`,
          `${result.scenarioB.estimate.elasticity.overProvisioningWastePct}%`,
        ],
        [
          "SLA Breach Hours",
          result.scenarioA.estimate.elasticity.slaBreachCount,
          result.scenarioB.estimate.elasticity.slaBreachCount,
        ],
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">Side-by-Side Scenario Comparison</h1>
        <p className="text-xs text-slate-500">
          Select any two scenarios saved in MongoDB Atlas to compare costs, recommendations, and elasticity.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      <div className="card p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Scenario A</span>
            <select
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select scenario A...</option>
              {scenarios.map((s) => (
                <option key={s.shortId} value={s.shortId}>
                  {s.name} ({s.shortId})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Scenario B</span>
            <select
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select scenario B...</option>
              {scenarios.map((s) => (
                <option key={s.shortId} value={s.shortId}>
                  {s.name} ({s.shortId})
                </option>
              ))}
            </select>
          </label>

          <button
            onClick={handleCompare}
            disabled={loading || !idA || !idB}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitCompareArrows className="h-4 w-4" />}
            Compare
          </button>
        </div>

        {scenarios.length < 2 && (
          <p className="mt-3 text-xs text-amber-700">
            Save at least two scenarios from the Advisor page to compare them side by side.
          </p>
        )}
      </div>

      {result && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-bold">Metric</th>
                  <th className="px-4 py-3 font-bold text-brand-700">{result.scenarioA.name}</th>
                  <th className="px-4 py-3 font-bold text-indigo-700">{result.scenarioB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(([label, valA, valB]) => (
                  <tr key={label} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-semibold text-slate-700">{label}</td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-900">{valA}</td>
                    <td className="px-4 py-2.5 tabular-nums text-slate-900">{valB}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
