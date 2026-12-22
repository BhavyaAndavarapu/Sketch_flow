"use client";

import { FormEventHandler, useState } from "react";
import { toast } from "sonner";
import { useOrganization, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import {
  Building2,
  Crown,
  Eye,
  Globe,
  Link2,
  Lock,
  Pencil,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useShareModal } from "@/store/use-share-modal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type AccessChoice = "view" | "edit";
type OrgAccessOption = "edit" | "view" | "private";
type LinkAccessOption = "off" | "view" | "edit";

export const ShareModal = () => {
  const { isOpen, onClose, initialValues } = useShareModal();
  const { user } = useUser();
  const primaryEmail = user?.primaryEmailAddress?.emailAddress;

  const { organization, memberships } = useOrganization({
    memberships: {
      infinite: true,
    },
  });

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteAccess, setInviteAccess] = useState<AccessChoice>("view");

  const details = useQuery(
    api.board.getAccessDetails,
    isOpen && initialValues.id
      ? {
          id: initialValues.id as Id<"boards">,
          orgId: organization?.id,
          email: primaryEmail,
        }
      : "skip"
  );

  const { mutate: updateSettings, pending: updatingSettings } = useApiMutation(
    api.board.updateAccessSettings
  );
  const { mutate: setUserAccess, pending: updatingMember } = useApiMutation(
    api.board.setUserAccess
  );
  const { mutate: removeUserAccess, pending: removingMember } = useApiMutation(
    api.board.removeUserAccess
  );

  const isBusy = updatingSettings || updatingMember || removingMember;
  const isOwner = Boolean(details?.isOwner);

  const handleCopyLink = () => {
    if (!initialValues.id) return;
    navigator.clipboard
      .writeText(`${window.location.origin}/board/${initialValues.id}`)
      .then(() => toast.success("Share link copied"))
      .catch(() => toast.error("Failed to copy link"));
  };

  const handleInviteSubmit: FormEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    const trimmed = inviteEmail.trim().toLowerCase();
    if (!trimmed || !details) return;

    setUserAccess({
      id: details.boardId,
      email: trimmed,
      access: inviteAccess,
    })
      .then(() => {
        toast.success(`Granted ${inviteAccess} access to ${trimmed}`);
        setInviteEmail("");
      })
      .catch(() => toast.error("Failed to update access"));
  };

  const handleOrgAccessChange = (orgAccess: OrgAccessOption) => {
    if (!details) return;
    updateSettings({
      id: details.boardId,
      orgAccess,
    })
      .then(() => toast.success("Workspace access updated"))
      .catch(() => toast.error("Failed to update workspace access"));
  };

  const handleLinkAccessChange = (linkAccess: LinkAccessOption) => {
    if (!details) return;
    updateSettings({
      id: details.boardId,
      linkAccess,
    })
      .then(() => toast.success("Link sharing updated"))
      .catch(() => toast.error("Failed to update link sharing"));
  };

  const handleMemberOverride = (
    targetUserId: string,
    email: string | undefined,
    name: string,
    imageUrl: string | undefined,
    value: "default" | AccessChoice
  ) => {
    if (!details) return;

    if (value === "default") {
      removeUserAccess({
        id: details.boardId,
        targetUserId,
      })
        .then(() => toast.success("Reset to workspace default"))
        .catch(() => toast.error("Failed to update member access"));
      return;
    }

    setUserAccess({
      id: details.boardId,
      targetUserId,
      email,
      name,
      imageUrl,
      access: value,
    })
      .then(() => toast.success(`${name} set to ${value} access`))
      .catch(() => toast.error("Failed to update member access"));
  };

  const orgMembers =
    details && organization?.id === details.orgId
      ? (memberships?.data ?? [])
      : [];

  const orgMemberUserIds = new Set(
    orgMembers
      .map((m) => m.publicUserData?.userId)
      .filter((id): id is string => Boolean(id))
  );

  const guestEntries = (details?.entries ?? []).filter(
    (entry) => !orgMemberUserIds.has(entry.userId)
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="rounded-2xl max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3 pr-6">
            <DialogTitle className="truncate">
              Share &ldquo;{details?.title || initialValues.title || "Canvas"}&rdquo;
            </DialogTitle>
            {details && (
              <span
                className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  details.isOwner
                    ? "bg-amber-100 text-amber-800"
                    : details.myAccess === "edit"
                    ? "bg-teal-100 text-teal-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {details.isOwner ? (
                  <>
                    <Crown className="h-3 w-3" />
                    Owner
                  </>
                ) : details.myAccess === "edit" ? (
                  <>
                    <Pencil className="h-3 w-3" />
                    Can edit
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" />
                    Can view
                  </>
                )}
              </span>
            )}
          </div>
          <DialogDescription>
            {isOwner
              ? "Manage who can view or edit this canvas."
              : "View your access level and copy the canvas link."}
          </DialogDescription>
        </DialogHeader>

        {details === undefined ? (
          <div className="py-6 text-sm text-slate-500 text-center">
            Loading access settings...
          </div>
        ) : details === null ? (
          <div className="py-6 text-sm text-rose-600 text-center">
            You do not have access to manage or view this canvas.
          </div>
        ) : (
          <div className="space-y-5">
            {isOwner && (
              <form onSubmit={handleInviteSubmit} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                  <Input
                    type="email"
                    required
                    disabled={isBusy}
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="Add person by email..."
                    className="pl-9 rounded-xl h-9 text-sm"
                  />
                </div>
                <select
                  aria-label="Invite access level"
                  disabled={isBusy}
                  value={inviteAccess}
                  onChange={(e) => setInviteAccess(e.target.value as AccessChoice)}
                  className="h-9 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                >
                  <option value="view">Can view</option>
                  <option value="edit">Can edit</option>
                </select>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isBusy || !inviteEmail.trim()}
                  className="h-9 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-3.5"
                >
                  Add
                </Button>
              </form>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Users className="h-3.5 w-3.5" />
                People with access
              </div>
              <div className="max-h-48 overflow-y-auto rounded-xl border border-stone-200/90 divide-y divide-stone-100 bg-stone-50/50">
                <div className="flex items-center justify-between gap-3 px-3 py-2.5 bg-white">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {details.authorName}
                    </p>
                    <p className="text-xs text-slate-500">Canvas owner</p>
                  </div>
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200/70 rounded-lg px-2 py-1">
                    Owner
                  </span>
                </div>

                {isOwner &&
                  orgMembers.map((membership) => {
                    const memberId = membership.publicUserData?.userId;
                    if (!memberId || memberId === details.authorId) {
                      return null;
                    }

                    const fullName =
                      [
                        membership.publicUserData?.firstName,
                        membership.publicUserData?.lastName,
                      ]
                        .filter(Boolean)
                        .join(" ") ||
                      membership.publicUserData?.identifier ||
                      "Teammate";
                    const memberEmail = membership.publicUserData?.identifier;
                    const memberImage = membership.publicUserData?.imageUrl;

                    const override = details.entries.find(
                      (entry) =>
                        entry.userId === memberId ||
                        (memberEmail &&
                          entry.userEmail === memberEmail.toLowerCase())
                    );

                    return (
                      <div
                        key={memberId}
                        className="flex items-center justify-between gap-3 px-3 py-2 bg-white"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar className="h-7 w-7">
                            <AvatarImage src={memberImage} />
                            <AvatarFallback className="text-xs">
                              {fullName[0]?.toUpperCase() || "T"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-800 truncate">
                              {fullName}
                            </p>
                            {memberEmail && (
                              <p className="text-xs text-slate-500 truncate">
                                {memberEmail}
                              </p>
                            )}
                          </div>
                        </div>
                        <select
                          aria-label={`Access for ${fullName}`}
                          disabled={isBusy}
                          value={override ? override.access : "default"}
                          onChange={(e) =>
                            handleMemberOverride(
                              memberId,
                              memberEmail,
                              fullName,
                              memberImage,
                              e.target.value as "default" | AccessChoice
                            )
                          }
                          className="h-8 rounded-lg border border-stone-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                        >
                          <option value="default">Workspace default</option>
                          <option value="view">Can view</option>
                          <option value="edit">Can edit</option>
                        </select>
                      </div>
                    );
                  })}

                {isOwner &&
                  guestEntries.map((entry) => (
                    <div
                      key={entry._id}
                      className="flex items-center justify-between gap-3 px-3 py-2 bg-white"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {entry.userName || entry.userEmail || entry.userId}
                        </p>
                        {entry.userEmail && entry.userName && (
                          <p className="text-xs text-slate-500 truncate">
                            {entry.userEmail}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          aria-label={`Access for ${entry.userEmail || entry.userId}`}
                          disabled={isBusy}
                          value={entry.access}
                          onChange={(e) =>
                            setUserAccess({
                              id: details.boardId,
                              targetUserId: entry.userId,
                              email: entry.userEmail,
                              access: e.target.value as AccessChoice,
                            })
                              .then(() => toast.success("Access updated"))
                              .catch(() => toast.error("Failed to update access"))
                          }
                          className="h-8 rounded-lg border border-stone-200 bg-white px-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                        >
                          <option value="view">Can view</option>
                          <option value="edit">Can edit</option>
                        </select>
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label="Remove access"
                          onClick={() =>
                            removeUserAccess({
                              id: details.boardId,
                              accessId: entry._id,
                            })
                              .then(() => toast.success("Access removed"))
                              .catch(() => toast.error("Failed to remove access"))
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-stone-200/90 p-3 bg-stone-50/70">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0">
                    <Building2 className="h-4 w-4 text-slate-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      Workspace access
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Default permission for team members
                    </p>
                  </div>
                </div>
                {isOwner ? (
                  <select
                    aria-label="Workspace access"
                    disabled={isBusy}
                    value={details.orgAccess}
                    onChange={(e) =>
                      handleOrgAccessChange(e.target.value as OrgAccessOption)
                    }
                    className="h-8 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                  >
                    <option value="edit">Can edit</option>
                    <option value="view">Can view</option>
                    <option value="private">Restricted</option>
                  </select>
                ) : (
                  <span className="text-xs font-medium text-slate-600 capitalize">
                    {details.orgAccess === "private"
                      ? "Restricted"
                      : `Can ${details.orgAccess}`}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-stone-200/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0">
                    {details.linkAccess === "off" ? (
                      <Lock className="h-4 w-4 text-slate-600" />
                    ) : (
                      <Globe className="h-4 w-4 text-teal-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      Link sharing
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Signed-in users opening the share URL
                    </p>
                  </div>
                </div>
                {isOwner ? (
                  <select
                    aria-label="Link sharing access"
                    disabled={isBusy}
                    value={details.linkAccess}
                    onChange={(e) =>
                      handleLinkAccessChange(e.target.value as LinkAccessOption)
                    }
                    className="h-8 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500"
                  >
                    <option value="off">Off</option>
                    <option value="view">Anyone can view</option>
                    <option value="edit">Anyone can edit</option>
                  </select>
                ) : (
                  <span className="text-xs font-medium text-slate-600">
                    {details.linkAccess === "off"
                      ? "Off"
                      : `Anyone can ${details.linkAccess}`}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyLink}
                className="rounded-xl flex-1"
              >
                <Link2 className="h-4 w-4 mr-2" />
                Copy share link
              </Button>
              <Button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white"
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
