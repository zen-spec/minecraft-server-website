"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  ImageUp,
  Loader2,
  MailCheck,
  Shield,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { sendVerificationEmailAction } from "@/features/auth/actions/auth-actions";
import {
  getSignedAvatarPreviewAction,
  updateOwnProfileAction,
} from "@/features/profiles/actions/profile-actions";
import type { AuthenticatedUser } from "@/types/auth";
import type { PrivateMemberProfile } from "@/types/profile";

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

interface ProfileSettingsFormProps {
  user: AuthenticatedUser;
  profile: PrivateMemberProfile | null;
  profileError: string | null;
}

export function ProfileSettingsForm({
  user,
  profile,
  profileError,
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [displayName, setDisplayName] = useState(
    profile?.displayName ?? user.name ?? ""
  );
  const [username, setUsername] = useState(profile?.username ?? "");
  const [minecraftIgn, setMinecraftIgn] = useState(profile?.minecraftIgn ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [avatarPath, setAvatarPath] = useState<string | null>(
    profile?.avatarPath ?? null
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    profile?.avatarUrl ?? null
  );
  const [isPublic, setIsPublic] = useState(profile?.isPublic ?? true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(profileError);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
      toast.error("Only PNG, JPEG, and WebP images are supported.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Avatar image must be 2 MB or smaller.");
      return;
    }
    if (!isSupabaseConfigured()) {
      toast.error("Supabase is not configured in this environment.");
      return;
    }

    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
    const targetPath = `${user.id}/avatar-${Date.now()}.${ext}`;

    setIsUploadingAvatar(true);
    try {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(targetPath, file, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadError) {
        toast.error(uploadError.message || "Unable to upload avatar.");
        return;
      }

      const signedResult = await getSignedAvatarPreviewAction(targetPath);

      setAvatarPath(targetPath);
      setPreviewUrl(signedResult.ok ? (signedResult.data?.signedUrl ?? null) : null);
      toast.success("Avatar uploaded. Click Save Changes to apply.");
    } catch {
      toast.error("Unable to upload avatar right now.");
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  function handleClearAvatar() {
    setAvatarPath(null);
    setPreviewUrl(null);
    toast.info("Avatar cleared. Click Save Changes to apply.");
  }

  function handleUpdateProfile(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    startTransition(async () => {
      const result = await updateOwnProfileAction({
        displayName,
        username,
        minecraftIgn: minecraftIgn.trim() ? minecraftIgn.trim() : null,
        bio: bio.trim() ? bio.trim() : null,
        avatarPath,
        isPublic,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        const errMsg = result.error ?? "Unable to update member profile.";
        setFormError(errMsg);
        toast.error(errMsg);
        return;
      }

      toast.success("Profile settings updated.");
      router.refresh();
    });
  }

  async function handleSendVerification() {
    setIsSendingVerify(true);
    try {
      const result = await sendVerificationEmailAction();
      if (!result.ok) {
        toast.error(result.error ?? "Unable to send verification email.");
        return;
      }
      toast.success("Verification email sent. Check your inbox.");
    } catch {
      toast.error("Unable to send verification email right now.");
    } finally {
      setIsSendingVerify(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8 space-y-6">
        <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 sm:p-8 space-y-6">
          <div className="space-y-1 border-b border-[#242a3f] pb-4">
            <h2 className="font-display text-xl font-bold text-[#f1f3f9]">
              Public Member Profile
            </h2>
            <p className="text-sm text-[#adb6cf]">
              Manage your avatar and public details stored in Supabase PostgreSQL.
            </p>
          </div>

          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-[#f87171]/40 bg-[#f87171]/10 px-4 py-3 text-sm text-[#fca5a5]"
            >
              {formError}
            </div>
          ) : null}

          {!profile ? (
            <div
              role="alert"
              className="rounded-lg border border-[#fcd374]/40 bg-[#fcd374]/10 px-4 py-3 text-sm text-[#fde68a]"
            >
              Your profile row has not been provisioned yet. Ensure the initial
              Supabase SQL migration trigger (`on_auth_user_created`) has been
              applied to your database.
            </div>
          ) : (
            <form onSubmit={handleUpdateProfile} className="space-y-5">
              <div className="flex flex-col gap-4 rounded-lg border border-[#242a3f] bg-[#171a26] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    username={username || user.email}
                    displayName={displayName}
                    avatarUrl={previewUrl}
                    size="lg"
                  />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#f1f3f9]">
                      Profile Avatar
                    </p>
                    <p className="text-xs text-[#8e98b5]">
                      PNG, JPEG, or WebP up to 2 MB. Stored under avatars/
                      {user.id}/.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#55628c] bg-[#11131c] px-3.5 py-2 text-xs font-semibold text-[#f1f3f9] hover:bg-[#1f2435]">
                    {isUploadingAvatar ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImageUp className="h-3.5 w-3.5 text-[#a594ff]" aria-hidden="true" />
                    )}
                    <span>{isUploadingAvatar ? "Uploading..." : "Upload Image"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={isUploadingAvatar}
                      onChange={handleAvatarUpload}
                      className="sr-only"
                    />
                  </label>
                  {avatarPath ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleClearAvatar}
                      className="min-h-10 text-xs text-[#adb6cf] hover:text-[#fca5a5]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="settings-displayName">Display Name</Label>
                  <Input
                    id="settings-displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={40}
                    required
                    placeholder="Alden Prakoso"
                  />
                  {fieldErrors.displayName ? (
                    <p className="text-xs text-[#f87171]">
                      {fieldErrors.displayName}
                    </p>
                  ) : (
                    <p className="text-xs text-[#8e98b5]">2 to 40 characters.</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="settings-username">Community Username</Label>
                  <Input
                    id="settings-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={20}
                    required
                    placeholder="alden_builds"
                  />
                  {fieldErrors.username ? (
                    <p className="text-xs text-[#f87171]">
                      {fieldErrors.username}
                    </p>
                  ) : (
                    <p className="text-xs text-[#8e98b5]">
                      3 to 20 characters: letters, numbers, or underscores.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="settings-minecraftIgn">
                  Minecraft IGN (Optional)
                </Label>
                <Input
                  id="settings-minecraftIgn"
                  value={minecraftIgn}
                  onChange={(e) => setMinecraftIgn(e.target.value)}
                  maxLength={16}
                  placeholder="AldenSMP"
                />
                {fieldErrors.minecraftIgn ? (
                  <p className="text-xs text-[#f87171]">
                    {fieldErrors.minecraftIgn}
                  </p>
                ) : (
                  <p className="text-xs text-[#8e98b5]">
                    Java or Bedrock username (3 to 16 characters, letters/numbers/underscore).
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="settings-bio">Builder Bio (Optional)</Label>
                <Textarea
                  id="settings-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={400}
                  rows={4}
                  placeholder="Share your favorite Minecraft build styles, redstone specialties, or server projects."
                />
                <div className="flex items-center justify-between text-xs text-[#8e98b5]">
                  <span>
                    {fieldErrors.bio ? (
                      <span className="text-[#f87171]">{fieldErrors.bio}</span>
                    ) : (
                      "Shown on your public member profile."
                    )}
                  </span>
                  <span className="tabular-nums">{bio.length}/400</span>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-[#242a3f] bg-[#171a26] p-4">
                <input
                  id="settings-isPublic"
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#3a4566] bg-[#0e1018] accent-[#6552e8]"
                />
                <div className="space-y-0.5">
                  <Label
                    htmlFor="settings-isPublic"
                    className="cursor-pointer font-medium text-[#f1f3f9]"
                  >
                    Make my member profile publicly visible
                  </Label>
                  <p className="text-xs text-[#adb6cf]">
                    When enabled, visitors can view your profile at /members/
                    {username || profile.username}. Your email address is never shown publicly.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href={`/members/${profile.username}`}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#5eb2ff] hover:text-[#a594ff]"
                >
                  <span>View public profile</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>

                <Button type="submit" disabled={isPending} className="min-h-11 px-6">
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 space-y-6">
        <div className="rounded-xl border border-[#242a3f] bg-[#11131c] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#f1f3f9]">
            <Shield className="h-4 w-4 text-[#a594ff]" aria-hidden="true" />
            <h2>Account &amp; Verification</h2>
          </div>

          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5 space-y-1">
              <p className="text-xs text-[#8e98b5]">Account Email (Private)</p>
              <p className="font-mono text-xs text-[#f1f3f9] break-all">
                {user.email}
              </p>
            </div>

            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#8e98b5]">Email Verification</p>
                {user.emailVerified ? (
                  <Badge tone="emerald">Verified</Badge>
                ) : (
                  <Badge tone="amber">Unverified</Badge>
                )}
              </div>

              {user.emailVerified ? (
                <p className="flex items-center gap-1.5 text-xs text-[#34d399]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Your email address is verified.</span>
                </p>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#adb6cf]">
                    Verify your email address via Supabase Auth (requires email delivery configured in Supabase).
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isSendingVerify}
                    onClick={handleSendVerification}
                    className="w-full min-h-10"
                  >
                    {isSendingVerify ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Send Verification Email</span>
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#242a3f] bg-[#171a26] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#8e98b5]">Protected Role</p>
                <Badge tone={profile?.staffRole ? "violet" : "slate"}>
                  {profile?.staffRole ? profile.staffRole : "member"}
                </Badge>
              </div>
              <p className="flex items-start gap-1.5 text-xs text-[#8e98b5]">
                <UserCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5eb2ff]" aria-hidden="true" />
                <span>
                  Roles are stored in a protected PostgreSQL table (`user_roles`) and cannot be modified from user settings.
                </span>
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#242a3f]">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[#2d3550] bg-[#171a26] px-4 py-2 text-sm font-medium text-[#f1f3f9] hover:bg-[#1f2435]"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </aside>
    </div>
  );
}
