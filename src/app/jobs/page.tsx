"use client";

import { useEffect, useState, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiFetch } from "@/lib/api";
import { XCircle, RefreshCw, Loader2 } from "lucide-react";

interface Job {
  id: string;
  job_type: string;
  campaign_id: number | null;
  status: string;
  priority: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  error: string | null;
  retry_count: number;
}

interface JobsResponse {
  data: Job[];
}

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  running: "default",
  completed: "secondary",
  failed: "destructive",
  cancelled: "secondary",
};

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<JobsResponse>("/jobs");
      setJobs(res.data || []);
    } catch {
      setJobs([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchJobs();
    const interval = setInterval(fetchJobs, 10000);
    return () => clearInterval(interval);
  }, [fetchJobs]);

  const handleCancel = async (id: string) => {
    setCancelling(id);
    try {
      await apiFetch(`/jobs/${id}/cancel`, { method: "POST" });
      fetchJobs();
    } catch (e) {
      alert(`Failed to cancel: ${e}`);
    }
    setCancelling(null);
  };

  const formatDate = (d: string | null) => {
    if (!d) return "—";
    return new Date(d).toLocaleString();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Jobs Queue</h2>
          <p className="text-sm text-muted-foreground">
            Monitor crawling and scoring tasks. Auto-refreshes every 10s.
          </p>
        </div>
        <Button variant="outline" className="gap-2" onClick={fetchJobs}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <Card>
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            No jobs in queue.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Campaign</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead className="text-center">Retries</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((j) => (
                <TableRow key={j.id}>
                  <TableCell className="font-mono text-sm">
                    {j.job_type}
                  </TableCell>
                  <TableCell>{j.campaign_id ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[j.status] || "secondary"}>
                      {j.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDate(j.created_at)}
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDate(j.started_at)}
                  </TableCell>
                  <TableCell className="text-xs">
                    {formatDate(j.completed_at)}
                  </TableCell>
                  <TableCell className="text-center">
                    {j.retry_count}
                  </TableCell>
                  <TableCell className="text-right">
                    {(j.status === "pending" || j.status === "running") && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleCancel(j.id)}
                        disabled={cancelling === j.id}
                        className="text-destructive hover:text-destructive"
                      >
                        {cancelling === j.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                    {j.error && (
                      <span
                        className="ml-2 cursor-help text-xs text-destructive"
                        title={j.error}
                      >
                        Error
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
