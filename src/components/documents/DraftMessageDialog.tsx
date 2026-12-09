import { useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Loader2, Mail, MessageCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface DraftedMessage {
  subject: string;
  emailBody: string;
  whatsappMessage: string;
}

interface DraftMessageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentLabel: string;
  documentNo: string;
  date?: string;
  amount: number;
  contactName: string;
  companyName: string;
  email: string | null;
  phone: string | null;
  sending: boolean;
  onSendEmail: (draft: DraftedMessage) => Promise<boolean>;
  onSendWhatsApp: (draft: DraftedMessage) => Promise<boolean>;
}

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "si", label: "සිංහල (Sinhala)" },
  { value: "ta", label: "தமிழ் (Tamil)" },
];

const TONES = [
  { value: "friendly", label: "Friendly" },
  { value: "formal", label: "Formal" },
  { value: "reminder", label: "Payment reminder" },
];

export function DraftMessageDialog({
  open,
  onOpenChange,
  documentLabel,
  documentNo,
  date,
  amount,
  contactName,
  companyName,
  email,
  phone,
  sending,
  onSendEmail,
  onSendWhatsApp,
}: DraftMessageDialogProps) {
  const [language, setLanguage] = useState("en");
  const [tone, setTone] = useState("friendly");
  const [context, setContext] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [draft, setDraft] = useState<DraftedMessage | null>(null);

  const handleDraft = async () => {
    setDrafting(true);
    try {
      const { data, error } = await supabase.functions.invoke("draft-document-message", {
        body: {
          documentType: documentLabel,
          documentNo: String(documentNo),
          date: date ? new Date(date).toLocaleDateString("en-GB") : undefined,
          amount: Number(amount) || 0,
          contactName,
          companyName,
          language,
          tone,
          context: context.trim() || undefined,
        },
      });
      if (error) {
        let message = error.message;
        if (error instanceof FunctionsHttpError) {
          const details = await error.context.json().catch(() => null);
          if (details?.error) message = details.error;
        }
        throw new Error(message);
      }
      setDraft(data as DraftedMessage);
    } catch (error: any) {
      console.error("draft-document-message failed:", error);
      toast.error(error.message || "Could not write the message");
    } finally {
      setDrafting(false);
    }
  };

  const update = (field: keyof DraftedMessage, value: string) =>
    setDraft((current) => (current ? { ...current, [field]: value } : current));

  const send = async (channel: "email" | "whatsapp") => {
    if (!draft) return;
    const ok = channel === "email" ? await onSendEmail(draft) : await onSendWhatsApp(draft);
    if (ok) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Write message with AI
          </DialogTitle>
          <DialogDescription>
            {documentLabel} {documentNo} · {contactName} · Rs. {(Number(amount) || 0).toLocaleString()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="draft-language">Language</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger id="draft-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="draft-tone">Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger id="draft-tone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TONES.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="draft-context">Notes about this recipient (optional)</Label>
            <Textarea
              id="draft-context"
              value={context}
              onChange={(event) => setContext(event.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="e.g. Long-time customer, payment is due next Friday, thank them for the last order"
            />
          </div>

          <Button onClick={handleDraft} disabled={drafting || sending} className="w-full sm:w-auto">
            {drafting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" />
            )}
            {drafting ? "Writing…" : draft ? "Write again" : "Write message"}
          </Button>

          {draft && (
            <div className="space-y-4 border-t pt-4">
              <div className="space-y-2">
                <Label htmlFor="draft-subject">Email subject</Label>
                <Input
                  id="draft-subject"
                  value={draft.subject}
                  onChange={(event) => update("subject", event.target.value)}
                  maxLength={150}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="draft-email-body">Email message</Label>
                <Textarea
                  id="draft-email-body"
                  value={draft.emailBody}
                  onChange={(event) => update("emailBody", event.target.value)}
                  rows={8}
                  maxLength={5000}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="draft-whatsapp">WhatsApp message</Label>
                <Textarea
                  id="draft-whatsapp"
                  value={draft.whatsappMessage}
                  onChange={(event) => update("whatsappMessage", event.target.value)}
                  rows={5}
                  maxLength={1500}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                Read the message before sending. The PDF is attached automatically.
              </p>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  onClick={() => send("whatsapp")}
                  disabled={sending || drafting || !phone || !draft.whatsappMessage.trim()}
                  title={phone ? undefined : "No phone number saved for this contact"}
                >
                  <MessageCircle className="mr-2 h-4 w-4" />
                  {phone ? "Send via WhatsApp" : "No phone number"}
                </Button>
                <Button
                  onClick={() => send("email")}
                  disabled={sending || drafting || !email || !draft.emailBody.trim()}
                  title={email ? undefined : "No email address saved for this contact"}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  {email ? "Send via Email" : "No email address"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
