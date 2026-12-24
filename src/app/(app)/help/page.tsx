import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { DICT } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import { PageHeader } from "@/components/brand";
import { Card, CardBody, CardHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function HelpPage() {
  const locale = await getServerLocale();
  const t = DICT[locale];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.help.title}
        description={t.help.desc}
        watermark={locale === "ar" ? undefined : "Help"}
      />

      <div className="grid gap-5 md:grid-cols-2">
        {t.help.guides.map((g) => (
          <Card key={g.title}>
            <CardHeader
              title={g.title}
              action={
                <Link href={g.href} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                  {t.open} <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Link>
              }
            />
            <CardBody>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {g.steps.map((s) => (
                  <li key={s} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
