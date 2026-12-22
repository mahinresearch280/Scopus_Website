import { Badge } from "@/components/ui/badge";
import type { ApplicationStatus, PublicationStatus } from "@/generated/prisma/enums";
import { APPLICATION_STATUS_LABELS, PUBLICATION_STATUS_LABELS } from "@/lib/format";

const VARIANT = { PUBLISHED: "success", DRAFT: "warning", ARCHIVED: "neutral" } as const;

export const PublicationStatusBadge = ({ status }: { status: PublicationStatus }) => <Badge variant={VARIANT[status]}>{PUBLICATION_STATUS_LABELS[status]}</Badge>;
export const PublishedBadge = ({ published }: { published: boolean }) => <Badge variant={published ? "success" : "warning"}>{published ? "Published" : "Draft"}</Badge>;

const APPLICATION_VARIANT = { NEW: "info", SHORTLISTED: "warning", ACCEPTED: "success", REJECTED: "neutral" } as const;
export const ApplicationStatusBadge = ({ status }: { status: ApplicationStatus }) => <Badge variant={APPLICATION_VARIANT[status]}>{APPLICATION_STATUS_LABELS[status]}</Badge>;
