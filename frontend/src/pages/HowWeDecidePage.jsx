import React, { useEffect, useState } from "react";
import { api } from "../lib/api";

export default function HowWeDecidePage() {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    api.getConfig().then(setConfig).catch(() => {});
  }, []);

  if (!config) {
    return <p className="py-10 text-center text-sm text-slate-500">Loading decision rules...</p>;
  }

  const { systemParameters, rateCard, decisionRules } = config;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900">How We Decide</h1>
        <p className="text-xs text-slate-500">
          Every recommendation rule, system parameter, and ABES Cloud rate card value is loaded live from{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
            backend/src/config/cloudwise.config.js
          </code>
          .
        </p>
      </div>

      {/* Service Model Rules */}
      <div className="card p-5">
        <h2 className="mb-3 text-base font-bold text-slate-900">Service Model Rules (IaaS / PaaS / SaaS)</h2>
        <div className="space-y-3">
          {decisionRules.serviceModel.map((rule) => (
            <div key={rule.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  {rule.id}: Recommend {rule.model}
                </span>
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                  {rule.condition}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">{rule.rationale}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Deployment Model Rules */}
      <div className="card p-5">
        <h2 className="mb-3 text-base font-bold text-slate-900">
          Deployment Model Rules (Public / Private / Hybrid / Community)
        </h2>
        <div className="space-y-3">
          {decisionRules.deploymentModel.map((rule) => (
            <div key={rule.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  {rule.id}: Recommend {rule.model} Cloud
                </span>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                  {rule.condition}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">{rule.rationale}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Parameters & Rate Card */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">System Parameters</h2>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2 font-semibold text-slate-700">Target utilisation</td>
                <td className="py-2 text-right font-bold">{systemParameters.targetUtilisation * 100}%</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">Minimum instances</td>
                <td className="py-2 text-right font-bold">{systemParameters.minInstances} per hour</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">Scale-up delay</td>
                <td className="py-2 text-right font-bold">{systemParameters.scaleUpDelayHours} hour</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">Billing month</td>
                <td className="py-2 text-right font-bold">
                  {systemParameters.daysInMonth} days ({systemParameters.hoursInMonth} hours)
                </td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
            Formula: <strong>instances = max(min, ceil(req/s ÷ (capacity × 0.70)))</strong>
          </p>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 text-base font-bold text-slate-900">ABES Cloud Rate Card (Simulated)</h2>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100">
              {Object.values(rateCard.iaasVms).map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2 font-semibold text-slate-700">
                    {vm.label} ({vm.specs})
                  </td>
                  <td className="py-2 text-right">
                    ₹{vm.hourlyPrice}/hr · {vm.capacityRps} req/s
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2 font-semibold text-slate-700">Reserved IaaS</td>
                <td className="py-2 text-right">{rateCard.reservedDiscount * 100}% off, 720 hrs/mo</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">PaaS app instance</td>
                <td className="py-2 text-right">₹{rateCard.paas.hourlyPrice}/hr · {rateCard.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">SaaS subscription</td>
                <td className="py-2 text-right">₹{rateCard.saas.monthlyPricePerUser}/user/mo</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">On-premise server</td>
                <td className="py-2 text-right">₹2,40,000 / 36 mo + ₹3,000/mo</td>
              </tr>
              <tr>
                <td className="py-2 font-semibold text-slate-700">Storage / Transfer Out</td>
                <td className="py-2 text-right">
                  ₹{rateCard.storagePerGbMonth}/GB-mo · ₹{rateCard.dataTransferOutPerGb}/GB
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
