"use client";

import { useEffect, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { Save, Loader2, Check } from "lucide-react";

interface ConfigEntry {
  id: number;
  config_key: string;
  config_value: unknown;
  description: string | null;
  updated_at: string;
}

export default function ConfigPage() {
  const [configs, setConfigs] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Local form state
  const [relevancyWeight, setRelevancyWeight] = useState("40");
  const [qualityWeight, setQualityWeight] = useState("30");
  const [authorityWeight, setAuthorityWeight] = useState("30");
  const [approveThreshold, setApproveThreshold] = useState("75");
  const [rejectThreshold, setRejectThreshold] = useState("65");
  const [aiModel, setAiModel] = useState("claude-sonnet-4-20250514");
  const [batchSize, setBatchSize] = useState("20");
  const [concurrency, setConcurrency] = useState("50");
  const [timeout, setTimeout_] = useState("10");
  const [staleDays, setStaleDays] = useState("30");
  const [schemaReject, setSchemaReject] = useState(
    "Product, LocalBusiness, Organization, JobPosting"
  );
  const [aiPrompt, setAiPrompt] = useState("");

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: ConfigEntry[] }>("/config");
      const map: Record<string, unknown> = {};
      for (const c of res.data || []) {
        map[c.config_key] = c.config_value;
      }
      setConfigs(map);

      // Populate form
      if (map.scoring_weights) {
        const w = map.scoring_weights as Record<string, number>;
        setRelevancyWeight(String(w.relevancy ?? 40));
        setQualityWeight(String(w.quality ?? 30));
        setAuthorityWeight(String(w.authority ?? 30));
      }
      if (map.decision_thresholds) {
        const t = map.decision_thresholds as Record<string, number>;
        setApproveThreshold(String(t.approve ?? 75));
        setRejectThreshold(String(t.reject ?? 65));
      }
      if (map.ai_model) setAiModel(String(map.ai_model).replace(/"/g, ""));
      if (map.ai_batch_size) setBatchSize(String(map.ai_batch_size));
      if (map.crawl_concurrency) setConcurrency(String(map.crawl_concurrency));
      if (map.crawl_timeout_secs) setTimeout_(String(map.crawl_timeout_secs));
      if (map.stale_threshold_days) setStaleDays(String(map.stale_threshold_days));
      if (map.schema_auto_reject) {
        const arr = map.schema_auto_reject as string[];
        setSchemaReject(arr.join(", "));
      }
      if (map.ai_prompt) setAiPrompt(String(map.ai_prompt));
    } catch {
      // keep defaults
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      const updates = [
        {
          key: "scoring_weights",
          value: {
            relevancy: parseInt(relevancyWeight) || 40,
            quality: parseInt(qualityWeight) || 30,
            authority: parseInt(authorityWeight) || 30,
          },
          description: "Point weights for each scoring dimension",
        },
        {
          key: "decision_thresholds",
          value: {
            approve: parseInt(approveThreshold) || 75,
            reject: parseInt(rejectThreshold) || 65,
          },
          description: "Score thresholds for auto-approve/reject",
        },
        {
          key: "ai_model",
          value: aiModel,
          description: "Claude model to use for scoring",
        },
        {
          key: "ai_batch_size",
          value: parseInt(batchSize) || 20,
          description: "Number of URLs per AI API call",
        },
        {
          key: "crawl_concurrency",
          value: parseInt(concurrency) || 50,
          description: "Max concurrent crawl requests",
        },
        {
          key: "crawl_timeout_secs",
          value: parseInt(timeout) || 10,
          description: "Timeout per crawl request in seconds",
        },
        {
          key: "stale_threshold_days",
          value: parseInt(staleDays) || 30,
          description: "Days before cached URL data is considered stale",
        },
        {
          key: "schema_auto_reject",
          value: schemaReject
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s.length > 0),
          description: "Schema types to auto-reject before AI scoring",
        },
        {
          key: "ai_prompt",
          value: aiPrompt,
          description: "AI scoring prompt template",
        },
      ];

      await Promise.all(
        updates.map((u) =>
          apiFetch("/config", {
            method: "POST",
            body: JSON.stringify(u),
          })
        )
      );

      setSaved(true);
      window.setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      alert(`Failed to save: ${e}`);
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Configuration</h2>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  const weightSum =
    (parseInt(relevancyWeight) || 0) +
    (parseInt(qualityWeight) || 0) +
    (parseInt(authorityWeight) || 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Configuration</h2>
        <p className="text-sm text-muted-foreground">
          Edit scoring criteria, prompts, and system settings. Changes take
          effect immediately after saving.
        </p>
      </div>

      {/* Scoring Weights */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">Scoring Weights</h3>
          <p className="text-xs text-muted-foreground">
            Point allocation for each scoring dimension (should sum to 100).
            {weightSum !== 100 && (
              <span className="ml-1 text-destructive">
                Current sum: {weightSum}
              </span>
            )}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label className="text-xs text-muted-foreground">Relevancy</Label>
            <Input
              type="number"
              value={relevancyWeight}
              onChange={(e) => setRelevancyWeight(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Quality</Label>
            <Input
              type="number"
              value={qualityWeight}
              onChange={(e) => setQualityWeight(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Authority</Label>
            <Input
              type="number"
              value={authorityWeight}
              onChange={(e) => setAuthorityWeight(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* Decision Thresholds */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">Decision Thresholds</h3>
          <p className="text-xs text-muted-foreground">
            Scores at which URLs are automatically approved or rejected.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="text-xs text-muted-foreground">Approve ≥</Label>
            <Input
              type="number"
              value={approveThreshold}
              onChange={(e) => setApproveThreshold(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Reject &lt;</Label>
            <Input
              type="number"
              value={rejectThreshold}
              onChange={(e) => setRejectThreshold(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* Crawler Settings */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">Crawler Settings</h3>
          <p className="text-xs text-muted-foreground">
            Control crawling behavior and caching.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label className="text-xs text-muted-foreground">Concurrency</Label>
            <Input
              type="number"
              value={concurrency}
              onChange={(e) => setConcurrency(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Timeout (sec)</Label>
            <Input
              type="number"
              value={timeout}
              onChange={(e) => setTimeout_(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              Stale after (days)
            </Label>
            <Input
              type="number"
              value={staleDays}
              onChange={(e) => setStaleDays(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* AI Settings */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">AI Settings</h3>
          <p className="text-xs text-muted-foreground">
            Claude API model and batching configuration.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="text-xs text-muted-foreground">Model</Label>
            <Input
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              Batch Size (URLs per API call)
            </Label>
            <Input
              type="number"
              value={batchSize}
              onChange={(e) => setBatchSize(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* Schema Auto-Reject */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">Schema Auto-Reject</h3>
          <p className="text-xs text-muted-foreground">
            Schema types to automatically reject before AI scoring
            (comma-separated). Saves API costs by filtering out irrelevant
            pages.
          </p>
        </div>
        <Input
          value={schemaReject}
          onChange={(e) => setSchemaReject(e.target.value)}
          placeholder="Product, LocalBusiness, Organization, JobPosting"
        />
      </Card>

      {/* AI Prompt */}
      <Card className="p-6">
        <div className="mb-4">
          <h3 className="text-sm font-semibold">AI Scoring Prompt</h3>
          <p className="text-xs text-muted-foreground">
            The prompt sent to Claude for relevancy scoring. Use variables like{" "}
            {"{reference_url_content}"} and {"{target_urls}"}.
          </p>
        </div>
        <Textarea
          rows={10}
          value={aiPrompt}
          onChange={(e) => setAiPrompt(e.target.value)}
          placeholder={`Reference Content:\n{reference_url_content}\n\nTarget URLs to Score (batch of {batch_size}):\n{target_urls}\n\nFor each URL, score on:\n1. Content Relevancy ({relevancy_weight} points)\n2. Quality Signals ({quality_weight} points)\n3. Authority Indicators ({authority_weight} points)\n\nReturn JSON array with url, total_score, relevancy_score, quality_score, authority_score, reasoning.`}
          className="font-mono text-sm"
        />
      </Card>

      {/* Save button */}
      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
            <Check className="h-4 w-4" />
            All changes saved
          </span>
        )}
        <Button onClick={handleSave} disabled={saving} className="gap-2">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save All Changes
        </Button>
      </div>
    </div>
  );
}
