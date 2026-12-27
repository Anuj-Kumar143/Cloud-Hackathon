import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ComposedChart,
  Line,
  Area,
  LineChart,
  ReferenceLine,
} from "recharts";
import {
  Sparkles,
  AlertTriangle,
  TrendingDown,
  Download,
  Share2,
  CheckCircle2,
  Layers,
  Server,
} from "lucide-react";
import { formatINR } from "../lib/api";
import { exportScenarioPdf } from "../lib/pdfExport";

export default function ResultsDashboard({ estimate, onSave, saving, savedShareUrl }) {
  if (!estimate) return null;

  const {
    summary,
    recommendation,
    monthlyComparison,
    elasticity,
    mixedPlan,
    breakEven,
  } = estimate;

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{estimate.workload.name}</h2>
          <p className="text-xs text-slate-500">
            Peak: <span className="font-semibold text-slate-700">{summary.peakRps} req/s</span> · Avg:{" "}
            <span className="font-semibold text-slate-700">{summary.avgRps} req/s</span> · Variance:{" "}
            <span className="font-semibold text-slate-700">{summary.peakToAvgRatio}×</span> · Users:{" "}
            <span className="font-semibold text-slate-700">{estimate.workload.users}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportScenarioPdf(estimate, savedShareUrl)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
          {onSave && (
            <button
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              <Share2 className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save & Get Share Link"}
            </button>
          )}
        </div>
      </div>

      {/* Share URL Banner */}
      {savedShareUrl && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Saved to MongoDB Atlas! Shareable link:{" "}
            <a href={savedShareUrl} className="font-semibold underline">
              {savedShareUrl}
            </a>
          </span>
        </div>
      )}

      {/* Recommendation Card */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
              <Layers className="h-4 w-4" /> Service Model
            </span>
            <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
              Rule {recommendation.serviceRuleId}
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {recommendation.serviceModel}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {recommendation.serviceReason}
          </p>
        </div>

        <div className="card border-sky-200 bg-gradient-to-br from-sky-50 to-white p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-700">
              <Server className="h-4 w-4" /> Deployment Model
            </span>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
              Rule {recommendation.deploymentRuleId}
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {recommendation.deploymentModel} Cloud
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {recommendation.deploymentReason}
          </p>
        </div>
      </div>

      {/* Monthly Cost Comparison (Table + Stacked Bar Chart) */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Monthly Cost Comparison (30 days / 720 hrs)
            </h3>
            <p className="text-xs text-slate-500">
              Compute, storage (₹2/GB-mo), and data transfer out (₹5/GB) shown separately.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Cheapest Standard: {summary.cheapestOption}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Option</th>
                  <th className="py-2 px-2 text-right font-semibold">Compute</th>
                  <th className="py-2 px-2 text-right font-semibold">Storage</th>
                  <th className="py-2 px-2 text-right font-semibold">Transfer</th>
                  <th className="py-2 pl-2 text-right font-semibold">Total/mo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyComparison.map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-2">
                      <div className="font-semibold text-slate-900">{row.label}</div>
                      <div className="text-[11px] text-slate-500">{row.detail}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700">
                      {formatINR(row.compute)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700">
                      {formatINR(row.storage)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums text-slate-700">
                      {formatINR(row.transfer)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-bold tabular-nums text-slate-900">
                      {formatINR(row.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyComparison.map((r) => ({
                  ...r,
                  short: r.label.replace("IaaS ", "").replace(" App Instance", "").replace(" Subscription", ""),
                }))}
                margin={{ top: 8, right: 8, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="short" tick={{ fontSize: 10 }} angle={-12} textAnchor="end" />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val) => formatINR(val)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="compute" name="Compute" stackId="a" fill="#4f46e5" radius={[0, 0, 0, 0]} />
                <Bar dataKey="storage" name="Storage" stackId="a" fill="#0ea5e9" />
                <Bar dataKey="transfer" name="Transfer" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bonus: Mixed Plan Optimizer */}
      <div className="card border-amber-200 bg-gradient-to-r from-amber-50/70 to-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
              <Sparkles className="h-4 w-4" /> Bonus: Optimal Mixed Plan (Reserved Base + On-Demand Peak)
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {mixedPlan.vmLabel}: <span className="text-brand-700">{mixedPlan.reservedInstances} reserved</span>{" "}
              (base load, 40% off) + elastic on-demand peaks (up to {mixedPlan.peakInstances} total)
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Saves <span className="font-semibold text-emerald-700">{formatINR(Math.max(0, mixedPlan.savingsVsOnDemand))}/mo</span>{" "}
              vs pure On-Demand and{" "}
              <span className="font-semibold text-emerald-700">{formatINR(Math.max(0, mixedPlan.savingsVsReserved))}/mo</span>{" "}
              vs pure Reserved on {mixedPlan.vmLabel}.
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">Cheapest Mixed Total</div>
            <div className="text-2xl font-extrabold text-slate-900">{formatINR(mixedPlan.total)}</div>
            <div className="text-[11px] text-slate-500">
              Compute {formatINR(mixedPlan.compute)} · Storage {formatINR(mixedPlan.storage)} · Transfer{" "}
              {formatINR(mixedPlan.transfer)}
            </div>
          </div>
        </div>
      </div>

      {/* Elasticity Simulator */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              24-Hour Elasticity Simulator ({elasticity.activeTier})
            </h3>
            <p className="text-xs text-slate-500">
              Target utilisation: 70% · Minimum: 1 instance · Scale-up delay: 1 hour (causes SLA breach if demand jumps).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="rounded-xl bg-slate-100 px-3 py-1.5 text-center">
              <div className="text-[10px] font-semibold uppercase text-slate-500">Waste Avoided</div>
              <div className="text-sm font-bold text-slate-900">{elasticity.overProvisioningWastePct}%</div>
            </div>
            <div className="rounded-xl bg-emerald-50 px-3 py-1.5 text-center">
              <div className="text-[10px] font-semibold uppercase text-emerald-700">Saved / Month</div>
              <div className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
                <TrendingDown className="h-3.5 w-3.5" /> {formatINR(elasticity.moneySavedByScaling)}
              </div>
            </div>
            <div
              className={`rounded-xl px-3 py-1.5 text-center ${
                elasticity.slaBreachCount > 0 ? "bg-rose-50" : "bg-emerald-50"
              }`}
            >
              <div
                className={`text-[10px] font-semibold uppercase ${
                  elasticity.slaBreachCount > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                SLA Breaches
              </div>
              <div
                className={`text-sm font-bold ${
                  elasticity.slaBreachCount > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {elasticity.slaBreachCount} hr(s)
              </div>
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={elasticity.hourly} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} label={{ value: "Instances", angle: -90, position: "insideLeft", fontSize: 10 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area
                type="stepAfter"
                dataKey="fixedPeakInstances"
                name="Fixed Peak Provisioning"
                fill="#e2e8f0"
                stroke="#64748b"
                strokeDasharray="5 5"
              />
              <Line
                type="stepAfter"
                dataKey="neededInstances"
                name="Instances Needed (Target)"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 2 }}
              />
              <Line
                type="stepAfter"
                dataKey="runningInstances"
                name="Running Instances (1h delay)"
                stroke="#f43f5e"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (payload?.slaBreach) {
                    return <circle key={payload.hour} cx={cx} cy={cy} r={4.5} fill="#e11d48" stroke="#fff" strokeWidth={1.5} />;
                  }
                  return <circle key={payload.hour} cx={cx} cy={cy} r={0} />;
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {elasticity.slaBreaches.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-rose-800">
              <AlertTriangle className="h-4 w-4" /> SLA Breach Hours (caused by 1-hour scale-up delay)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-rose-200 text-rose-700">
                    <th className="py-1 pr-3 font-semibold">Hour</th>
                    <th className="py-1 px-2 font-semibold">Demand</th>
                    <th className="py-1 px-2 font-semibold">Needed</th>
                    <th className="py-1 px-2 font-semibold">Running</th>
                    <th className="py-1 pl-2 font-semibold">Shortfall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100 text-rose-900">
                  {elasticity.slaBreaches.map((b) => (
                    <tr key={b.hour}>
                      <td className="py-1.5 pr-3 font-semibold">{String(b.hour).padStart(2, "0")}:00</td>
                      <td className="py-1.5 px-2">{b.demandRps} req/s</td>
                      <td className="py-1.5 px-2">{b.neededInstances}</td>
                      <td className="py-1.5 px-2">{b.runningInstances}</td>
                      <td className="py-1.5 pl-2">-{b.shortfallInstances} inst.</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Bonus: Break-even Chart */}
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Bonus: On-Premise vs Cloud Break-Even Chart ({breakEven.horizonMonths} Months)
            </h3>
            <p className="text-xs text-slate-600">{breakEven.message}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              breakEven.breakEvenMonth
                ? "bg-amber-100 text-amber-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {breakEven.breakEvenMonth
              ? `Break-even: Month ${breakEven.breakEvenMonth}`
              : `No break-even in ${breakEven.horizonMonths} mo`}
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={breakEven.series} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={5} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(val) => formatINR(val)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {breakEven.breakEvenMonth && (
                <ReferenceLine
                  x={`M${breakEven.breakEvenMonth}`}
                  stroke="#d97706"
                  strokeDasharray="4 4"
                  label={{ value: "Break-even", position: "top", fontSize: 10, fill: "#b45309" }}
                />
              )}
              <Line
                type="monotone"
                dataKey="cloudCumulative"
                name="Best Cloud Cumulative"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="onPremCumulative"
                name="On-Premise Cumulative (CAPEX + Upkeep)"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
