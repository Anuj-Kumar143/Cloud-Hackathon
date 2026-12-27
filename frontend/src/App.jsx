import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import AdvisorPage from "./pages/AdvisorPage";
import ScenarioPage from "./pages/ScenarioPage";
import SavedPage from "./pages/SavedPage";
import ComparePage from "./pages/ComparePage";
import HowWeDecidePage from "./pages/HowWeDecidePage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Routes>
            <Route path="/" element={<AdvisorPage />} />
            <Route path="/scenario/:id" element={<ScenarioPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/how-we-decide" element={<HowWeDecidePage />} />
          </Routes>
        </main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-500">
          CloudWise · Abhi Kashyap (2500321530008 · CSE AIML) · ABES Cloud Hackathon 2026 (Problem 2)
        </footer>
      </div>
    </BrowserRouter>
  );
}
