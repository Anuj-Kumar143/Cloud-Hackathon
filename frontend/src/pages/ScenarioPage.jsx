import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { api } from "../lib/api";
import ResultsDashboard from "../components/ResultsDashboard";

export default function ScenarioPage() {
  const { id } = useParams();
  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const data = await api.getScenario(id);
        if (active) setScenario(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading saved scenario...
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="card mx-auto max-w-lg p-6 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
        <h2 className="mt-2 text-base font-bold text-slate-900">Scenario not found</h2>
        <p className="mt-1 text-xs text-slate-500">{error || `No scenario matches ID '${id}'.`}</p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Advisor
        </Link>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/scenario/${scenario.shortId}`;

  return (
    <div className="space-y-4">
      <Link
        to="/saved"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Saved Scenarios
      </Link>
      <ResultsDashboard estimate={scenario.estimate} savedShareUrl={shareUrl} />
    </div>
  );
}
