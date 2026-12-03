import PageShell from "@/components/PageShell";
import { LAST_POLICY_UPDATE } from "@/lib/siteConfig";

interface LegalShellProps {
  badge: string;
  title: string;
  summary: string;
  children: React.ReactNode;
}

export default function LegalShell({
  badge,
  title,
  summary,
  children,
}: LegalShellProps) {
  return (
    <PageShell
      badge={badge}
      title={title}
      summary={summary}
      maxWidth="4xl"
      metaLine={`Last Updated: ${LAST_POLICY_UPDATE}`}
    >
      <article className="space-y-6">{children}</article>
    </PageShell>
  );
}
