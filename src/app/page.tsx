"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { Globe, Activity, DollarSign, TrendingUp } from "lucide-react";

interface DashboardStats {
  urls_today?: number;
  active_campaigns?: number;
  today_cost?: number;
  approval_rate?: number;
  week_cost?: number;
  month_cost?: number;
  cost_per_url?: number;
  recent_campaigns?: Array<{
    id: number;
    name: string;
    status: string;
    urls_processed: number;
    created_at: string;
  }>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ data: DashboardStats }>("/stats/dashboard").catch(() => ({ data: {} })),
    ]).then(([dashboard]) => {
      setStats(dashboard.data || {});
      setLoading(false);
    });
  }, []);

  const cards = [
    {
      label: "URLs Processed Today",
      value: stats.urls_today ?? 0,
      icon: Globe,
      format: (v: number) => v.toLocaleString(),
    },
    {
      label: "Active Campaigns",
      value: stats.active_campaigns ?? 0,
      icon: Activity,
      format: (v: number) => v.toString(),
    },
    {
      label: "Today's Cost",
      value: stats.today_cost ?? 0,
      icon: DollarSign,
      format: (v: number) => `$${v.toFixed(2)}`,
    },
    {
      label: "Approval Rate",
      value: stats.approval_rate ?? 0,
      icon: TrendingUp,
      format: (v: number) => `${v.toFixed(1)}%`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-sm text-muted-foreground">
          Overview of your relevancy scoring operations.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">
                {card.label}
              </p>
              <card.icon className="h-4 w-4 text-muted-foreground/60" />
            </div>
            <div className="mt-2">
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <p className="text-2xl font-bold">
                  {card.format(card.value)}
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground">
            Recent Campaigns
          </h3>
          {loading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ) : stats.recent_campaigns && stats.recent_campaigns.length > 0 ? (
            <div className="mt-4 space-y-3">
              {stats.recent_campaigns.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between text-sm"
                >
                  <span>{c.name}</span>
                  <Badge variant="secondary">{c.status}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground/60">
              No campaigns yet. Create one to get started.
            </p>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground">
            Cost Breakdown
          </h3>
          <div className="mt-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">This Week</span>
              <span className="font-medium">
                ${(stats.week_cost ?? 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">This Month</span>
              <span className="font-medium">
                ${(stats.month_cost ?? 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cost per URL</span>
              <span className="font-medium">
                ${(stats.cost_per_url ?? 0).toFixed(4)}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
