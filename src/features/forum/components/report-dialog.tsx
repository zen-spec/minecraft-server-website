"use client";

import { useState } from "react";
import { Flag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createReportAction } from "@/features/forum/actions/forum-actions";

const REPORT_REASONS = [
  "Spam or advertising",
  "Harassment or disrespect",
  "Off-topic or wrong board",
  "Misinformation or exploit",
  "Server rule violation",
];

export function ReportDialog({
  threadId,
  postId,
  targetLabel,
  disabled,
}: {
  threadId?: string;
  postId?: string;
  targetLabel: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createReportAction({
        threadId: threadId ?? null,
        postId: postId ?? null,
        reason,
        description: description.trim() || null,
      });

      if (!res.ok) {
        toast.error(res.error ?? "Unable to submit report.");
        return;
      }

      toast.success("Report submitted for staff review.");
      setDescription("");
      setOpen(false);
    } catch {
      toast.error("Unable to submit report right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="secondary" size="sm" disabled={disabled}>
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Report</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-[#2a3148] bg-[#0e1017]">
        <DialogHeader>
          <DialogTitle className="font-display text-lg text-[#f1f3f9]">
            Report {targetLabel}
          </DialogTitle>
          <DialogDescription>
            Reports are private and reviewed only by Lunex Community moderators.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="report-reason-select">Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="report-reason-select">
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-details">Additional Details (Optional)</Label>
            <Textarea
              id="report-details"
              rows={4}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide context that helps moderators evaluate this report..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Submit Report</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
