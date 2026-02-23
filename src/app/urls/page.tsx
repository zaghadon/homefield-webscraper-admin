"use client";

import { useEffect, useState, useCallback, useRef } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiFetch } from "@/lib/api";
import {
  Upload,
  Download,
  Trash2,
  Plus,
  FileUp,
  Loader2,
  Search,
} from "lucide-react";

interface UrlEntry {
  id: number;
  url: string;
  domain: string | null;
  title: string | null;
  status_code: number | null;
  schema_types: string[] | null;
  last_crawled_at: string;
  crawl_count: number;
}

interface UrlsResponse {
  data: UrlEntry[];
  total: number;
  page: number;
  per_page: number;
}

export default function UrlsPage() {
  const [urls, setUrls] = useState<UrlEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Add URL dialog
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addTab, setAddTab] = useState("single");
  const [singleUrl, setSingleUrl] = useState("");
  const [bulkUrlsText, setBulkUrlsText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    total: number;
  } | null>(null);

  // CSV upload
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvImporting, setCsvImporting] = useState(false);

  // Export
  const [exporting, setExporting] = useState(false);

  // Delete
  const [deleting, setDeleting] = useState<number | null>(null);

  const fetchUrls = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<UrlsResponse>(
        `/urls?page=${page}${search ? `&domain=${encodeURIComponent(search)}` : ""}`
      );
      setUrls(res.data || []);
      setTotal(res.total || 0);
    } catch {
      setUrls([]);
    }
    setLoading(false);
  }, [page, search]);

  useEffect(() => {
    fetchUrls();
  }, [fetchUrls]);

  const handleAddUrls = async () => {
    setImporting(true);
    setImportResult(null);
    try {
      let urlList: string[];
      if (addTab === "single") {
        urlList = [singleUrl.trim()].filter((u) => u.length > 0);
      } else {
        urlList = bulkUrlsText
          .split(/[\n,]+/)
          .map((u) => u.trim())
          .filter((u) => u.length > 0);
      }

      if (urlList.length === 0) {
        setImporting(false);
        return;
      }

      const res = await apiFetch<{ imported: number; total: number }>("/urls", {
        method: "POST",
        body: JSON.stringify({ urls: urlList }),
      });
      setImportResult(res);
      setSingleUrl("");
      setBulkUrlsText("");
      fetchUrls();
    } catch (e) {
      alert(`Failed to import URLs: ${e}`);
    }
    setImporting(false);
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvImporting(true);
    try {
      const text = await file.text();
      const lines = text.split(/[\n\r]+/).filter((l) => l.trim());

      // Try to detect if first line is a header
      const firstLine = lines[0]?.toLowerCase() || "";
      const startIdx =
        firstLine.includes("url") || firstLine.includes("http") ? 0 : 0;

      const urls: string[] = [];
      for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i].trim();
        // Extract URL: could be the whole line or first CSV column
        const parts = line.split(",");
        for (const part of parts) {
          const cleaned = part.trim().replace(/^["']|["']$/g, "");
          if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) {
            urls.push(cleaned);
            break;
          }
        }
      }

      if (urls.length === 0) {
        alert("No valid URLs found in CSV. URLs must start with http:// or https://");
        setCsvImporting(false);
        return;
      }

      const res = await apiFetch<{ imported: number; total: number }>("/urls", {
        method: "POST",
        body: JSON.stringify({ urls }),
      });
      setImportResult(res);
      setAddDialogOpen(true);
      fetchUrls();
    } catch (e) {
      alert(`Failed to import CSV: ${e}`);
    }
    setCsvImporting(false);
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await apiFetch<string>("/urls/export");
      const blob = new Blob([csv as string], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `urls-export-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert(`Failed to export: ${e}`);
    }
    setExporting(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this URL from the database?")) return;
    setDeleting(id);
    try {
      await apiFetch(`/urls/${id}`, { method: "DELETE" });
      fetchUrls();
    } catch (e) {
      alert(`Failed to delete: ${e}`);
    }
    setDeleting(null);
  };

  const bulkCount = bulkUrlsText
    .split(/[\n,]+/)
    .filter((u) => u.trim().length > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">URL Database</h2>
          <p className="text-sm text-muted-foreground">
            {total.toLocaleString()} URLs in database. Manage crawled URLs and metadata.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleExport}
            disabled={exporting || total === 0}
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Export CSV
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            className="hidden"
            onChange={handleCsvUpload}
          />
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => fileInputRef.current?.click()}
            disabled={csvImporting}
          >
            {csvImporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileUp className="h-4 w-4" />
            )}
            Upload CSV
          </Button>

          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Add URLs
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add URLs</DialogTitle>
                <DialogDescription>
                  Add URLs to the database for crawling and scoring.
                </DialogDescription>
              </DialogHeader>

              <Tabs value={addTab} onValueChange={setAddTab}>
                <TabsList className="w-full">
                  <TabsTrigger value="single" className="flex-1">
                    Single URL
                  </TabsTrigger>
                  <TabsTrigger value="bulk" className="flex-1">
                    Bulk Import
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="single" className="space-y-3 pt-2">
                  <div>
                    <Label htmlFor="single-url">URL</Label>
                    <Input
                      id="single-url"
                      placeholder="https://example.com/page"
                      value={singleUrl}
                      onChange={(e) => setSingleUrl(e.target.value)}
                      className="mt-1"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddUrls();
                      }}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="bulk" className="space-y-3 pt-2">
                  <div>
                    <Label htmlFor="bulk-urls">URLs</Label>
                    <Textarea
                      id="bulk-urls"
                      rows={8}
                      placeholder={
                        "Paste URLs, one per line or comma-separated:\nhttps://site1.com/page\nhttps://site2.com/article\nhttps://site3.com/post"
                      }
                      value={bulkUrlsText}
                      onChange={(e) => setBulkUrlsText(e.target.value)}
                      className="mt-1 font-mono text-sm"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {bulkCount} URL(s) detected
                    </p>
                  </div>
                </TabsContent>
              </Tabs>

              {importResult && (
                <div className="rounded-md border border-border bg-muted p-3 text-sm">
                  Imported {importResult.imported} of {importResult.total} URLs
                  {importResult.total - importResult.imported > 0 && (
                    <span className="text-muted-foreground">
                      {" "}
                      ({importResult.total - importResult.imported} duplicates
                      skipped)
                    </span>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setAddDialogOpen(false);
                    setImportResult(null);
                  }}
                >
                  {importResult ? "Done" : "Cancel"}
                </Button>
                <Button
                  onClick={handleAddUrls}
                  disabled={
                    importing ||
                    (addTab === "single"
                      ? !singleUrl.trim()
                      : bulkCount === 0)
                  }
                >
                  {importing && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {addTab === "single"
                    ? "Add URL"
                    : `Import ${bulkCount} URL(s)`}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Filter by domain..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="pl-9"
        />
      </div>

      <Card>
        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : urls.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-sm text-muted-foreground">
            <p>No URLs in database.</p>
            <p className="mt-1">
              Click &quot;Add URLs&quot; or &quot;Upload CSV&quot; to get started.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>URL</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead>Schema</TableHead>
                <TableHead className="text-center">Crawls</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {urls.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="max-w-xs truncate font-mono text-xs">
                    <a
                      href={u.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {u.url}
                    </a>
                  </TableCell>
                  <TableCell className="text-sm">
                    {u.domain || "—"}
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-sm">
                    {u.title || "—"}
                  </TableCell>
                  <TableCell className="text-center">
                    {u.status_code ? (
                      <Badge
                        variant={
                          u.status_code === 200 ? "secondary" : "destructive"
                        }
                      >
                        {u.status_code}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {u.schema_types?.join(", ") || "—"}
                  </TableCell>
                  <TableCell className="text-center text-sm">
                    {u.crawl_count}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(u.id)}
                      disabled={deleting === u.id}
                      className="text-destructive hover:text-destructive"
                    >
                      {deleting === u.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {total > 50 && (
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
            Page {page} of {Math.ceil(total / 50)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= Math.ceil(total / 50)}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
