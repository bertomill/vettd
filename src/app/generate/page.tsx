"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { HoverBorderGradient } from "@/components/ui/hover-border-gradient";

const PRESETS = [
  {
    name: "Hero — Abstract Document Flow",
    prompt: "Abstract minimal illustration of flowing document pages transforming into glowing checkmarks, soft lavender and purple gradient background, white and violet tones, clean modern design, no text, editorial quality, subtle depth of field, ethereal light rays, professional SaaS product art",
    size: "landscape_16_9",
  },
  {
    name: "Hero — Shield & Approval",
    prompt: "Minimal 3D illustration of a translucent glass shield with a soft purple glow protecting a floating document, checkmark symbols orbiting around it, clean white and lavender background, soft shadows, modern product illustration style, no text, pastel color palette with purple and mint accents",
    size: "landscape_16_9",
  },
  {
    name: "Card — Risk Scoring",
    prompt: "Abstract minimal illustration of three floating cards arranged in a cascade, colored red amber and green with soft glow, clean white background, modern flat design with subtle 3D depth, professional SaaS product art style, no text, soft shadows, lavender accents",
    size: "square_hd",
  },
  {
    name: "Card — Client Review",
    prompt: "Minimal 3D illustration of a finger tapping an approve button on a floating glass card, soft green checkmark appearing, clean lavender and white background, modern product illustration, no text, pastel colors, gentle lighting, professional quality",
    size: "square_hd",
  },
];

export default function GeneratePage() {
  const [prompt, setPrompt] = useState(PRESETS[0].prompt);
  const [size, setSize] = useState(PRESETS[0].size);
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    setImageUrl(null);

    try {
      const res = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, size }),
      });

      if (!res.ok) {
        throw new Error("Generation failed");
      }

      const data = await res.json();
      setImageUrl(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-lavender">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
          <h1 className="text-xl font-bold">Generate Visuals</h1>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-2 mb-6">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => {
                setPrompt(preset.prompt);
                setSize(preset.size);
              }}
              className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-colors cursor-pointer ${
                prompt === preset.prompt
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border hover:border-primary/30"
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>

        {/* Prompt */}
        <div className="bg-card rounded-2xl shadow-[0_2px_20px_rgba(124,92,252,0.08)] p-6 space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground/70">Prompt</label>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[120px] bg-muted/30 border-border rounded-xl text-sm resize-none"
            />
          </div>

          <div className="flex items-center gap-4">
            <div>
              <label className="block text-xs font-medium mb-1 text-foreground/70">Size</label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-muted/30 text-sm cursor-pointer"
              >
                <option value="landscape_16_9">Landscape 16:9</option>
                <option value="landscape_4_3">Landscape 4:3</option>
                <option value="square_hd">Square HD</option>
                <option value="portrait_4_3">Portrait 4:3</option>
              </select>
            </div>

            <div className="flex-1" />

            <HoverBorderGradient
              containerClassName="rounded-full"
              as="button"
              className="bg-black text-white flex items-center space-x-2 px-6 py-2 text-sm font-semibold"
              onClick={generate}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Generating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="M21 15l-5-5L5 21" />
                  </svg>
                  Generate
                </span>
              )}
            </HoverBorderGradient>
          </div>
        </div>

        {/* Result */}
        {error && (
          <div className="bg-red-50 text-red-700 rounded-2xl p-4 text-sm mb-6">
            {error}
          </div>
        )}

        {imageUrl && (
          <div className="bg-card rounded-2xl shadow-[0_2px_20px_rgba(124,92,252,0.08)] p-4 space-y-4">
            <img
              src={imageUrl}
              alt="Generated visual"
              className="w-full rounded-xl"
            />
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Right-click to save, or copy the URL below</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(imageUrl);
                }}
                className="rounded-full text-xs cursor-pointer"
              >
                Copy URL
              </Button>
            </div>
            <input
              readOnly
              value={imageUrl}
              className="w-full px-3 py-2 rounded-xl border border-border bg-muted/30 text-xs font-mono"
            />
          </div>
        )}
      </div>
    </div>
  );
}
