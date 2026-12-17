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
import { reportSchematicAction } from "@/features/schematics/actions/schematic-actions";

const REPORT_REASONS = [
  "Corrupted or broken file",
  "Stolen or uncredited schematic",
  "Lag-machine or server exploit build",
  "Misleading title or category",
  "Inappropriate preview or description",
];

export function SchematicReportDialog({
  schematicId,
  disabled,
}: {
  schematicId: string;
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
      const res = await reportSchematicAction({
        schematicId,
        reason,
        description: description.trim() || null,
      });

      if (!res.ok) {
        toast.error(res.error ?? "Unable to submit report.");
        return;
      }

      toast.success("Report submitted privately for staff review.");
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
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="min-h-11"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          <span>Report</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="border-[#2a314a] bg-[#0e1017] text-[#f1f3f9]">
        <DialogHeader>
          <DialogTitle>Report Schematic</DialogTitle>
          <DialogDescription className="text-[#adb6cf]">
            Reports are kept confidential and reviewed only by Lunex staff.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger aria-label="Report reason">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="schematic-report-notes">
              Additional Context (optional)
            </Label>
            <Textarea
              id="schematic-report-notes"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share details that help moderators inspect this file..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
                "Submit Report"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
