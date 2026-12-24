"use client";

import React, { useEffect, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { Badge, Button, Card, CardBody, Input, apiFetch } from "@/components/ui";

interface Message {
  role: "user" | "assistant";
  content: string;
  provider?: string;
}

export default function AiAssistantPage() {
  const { t, locale } = useI18n();
  const [config, setConfig] = useState<{ provider: string; model: string; externalEnabled: boolean } | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content: t.ai.welcome,
        provider: "system",
      },
    ]);
  }, [locale, t.ai.welcome]);

  useEffect(() => {
    apiFetch<{ provider: string; model: string; externalEnabled: boolean }>("/api/ai")
      .then(setConfig)
      .catch(() => {});
  }, []);

  const ask = async (text: string) => {
    const q = text.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", content: q }]);
    setPrompt("");
    setLoading(true);
    try {
      const res = await apiFetch<{ answer: string; provider: string; model: string }>("/api/ai", {
        method: "POST",
        body: JSON.stringify({ prompt: q }),
      });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: res.answer, provider: `${res.provider} · ${res.model}` },
      ]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Assistant unavailable");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.ai.title}
        description={t.ai.desc}
        actions={
          config && (
            <Badge variant={config.externalEnabled ? "success" : "info"}>
              <Sparkles className="size-3" />
              {config.externalEnabled ? `${config.provider} (${config.model})` : t.ai.localBadge}
            </Badge>
          )
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {t.ai.suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => ask(s)}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:bg-accent cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      <Card className="flex min-h-[420px] flex-col overflow-hidden">
        <CardBody className="flex-1 space-y-4 overflow-y-auto pt-5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-2xl rounded-[18px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background text-foreground"
                }`}
              >
                {m.content}
                {m.provider && m.role === "assistant" && (
                  <p className="mt-2 text-[10px] font-semibold text-muted-foreground">
                    Source: {m.provider}
                  </p>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <p className="text-xs text-muted-foreground">{t.ai.thinking}</p>
          )}
        </CardBody>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(prompt);
          }}
          className="flex gap-2 border-t border-border bg-card p-3.5"
        >
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t.ai.placeholder}
          />
          <Button type="submit" disabled={loading || !prompt.trim()}>
            <Send className="size-4 rtl:rotate-180" /> {t.ai.askBtn}
          </Button>
        </form>
      </Card>
    </div>
  );
}
