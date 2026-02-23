"use client";

import { useEffect, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { Plus, Play, Eye, Loader2 } from "lucide-react";
import Link from "next/link";

interface Campaign {
  id: number;
  name: string;
  reference_url: string | null;
  status: string;
  created_at: string;
  urls_processed: number | null;
  urls_approved: number | null;
  urls_rejected: number | null;
  estimated_cost_usd: number | null;
}

interface CampaignsResponse {
  data: Campaign[];
  total: number;
  page: number;
  per_page: number;
}

const statusColor: Record<string, string> = {
  pending: "secondary",
  queued: "outline",
  running: "default",
  completed: "secondary",
  failed: "destructive",
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [starting, setStarting] = useState<number | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [urlsText, setUrlsText] = useState("");

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<CampaignsResponse>(`/campaigns?page=${page}`);
      setCampaigns(res.data || []);
      setTotal(res.total || 0);
    } catch {
      setCampaigns([]);
    }
    setLoading(false);
  }, [page]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const urls = urlsText
        .split(/[\n,]+/)
        .map((u) => u.trim())
        .filter((u) => u.length > 0);

      await apiFetch("/campaigns", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          reference_url: referenceUrl.trim() || null,
          urls,
        }),
      });
      setName("");
      setReferenceUrl("");
      setUrlsText("");
      setDialogOpen(false);
      fetchCampaigns();
    } catch (e) {
      alert(`Failed to create campaign: ${e}`);
    }
    setCreating(false);
  };

  const handleStart = async (id: number) => {
    setStarting(id);
    try {
      await apiFetch(`/campaigns/${id}/start`, { method: "POST" });
      fetchCampaigns();
    } catch (e) {
      alert(`Failed to start campaign: ${e}`);
    }
    setStarting(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Campaigns</h2>
          <p className="text-sm text-muted-foreground">
            Create and manage relevancy scoring campaigns.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create Campaign</DialogTitle>
              <DialogDescription>
                Set up a new relevancy scoring campaign. Upload URLs to evaluate
                against a reference page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="name">Campaign Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Q1 Outreach List"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="ref">Reference URL</Label>
                <Input
                  id="ref"
                  placeholder="https://example.com/target-page"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  The page you&apos;re comparing all URLs against.
                </p>
              </div>
              <div>
                <Label htmlFor="urls">URLs to Evaluate</Label>
                <Textarea
                  id="urls"
                  rows={6}
                  placeholder={"Paste URLs, one per line or comma-separated:\nhttps://site1.com/page\nhttps://site2.com/article\nhttps://site3.com/post"}
                  value={urlsText}
                  onChange={(e) => setUrlsText(e.target.value)}
                  className="mt-1 font-mono text-sm"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {urlsText
                    .split(/[\n,]+/)
                    .filter((u) => u.trim().length > 0).length}{" "}
                  URL(s) detected
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={creating || !name.trim()}
              >
                {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Campaign
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-sm text-muted-foreground">
            <p>No campaigns yet.</p>
            <p className="mt-1">Click &quot;New Campaign&quot; to create your first one.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Processed</TableHead>
                <TableHead className="text-right">Approved</TableHead>
                <TableHead className="text-right">Rejected</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        (statusColor[c.status] as "secondary" | "outline" | "default" | "destructive") ||
                        "secondary"
                      }
                    >
                      {c.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {c.urls_processed ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.urls_approved ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    {c.urls_rejected ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    ${(c.estimated_cost_usd ?? 0).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {c.status === "pending" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStart(c.id)}
                          disabled={starting === c.id}
                        >
                          {starting === c.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                      <Link href={`/campaigns/${c.id}`}>
                        <Button size="sm" variant="ghost">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {total > 20 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="flex items-center px-3 text-sm text-muted-foreground">
            Page {page} of {Math.ceil(total / 20)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= Math.ceil(total / 20)}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
