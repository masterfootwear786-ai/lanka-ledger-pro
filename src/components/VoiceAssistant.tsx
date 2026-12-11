import { useEffect, useRef, useState } from 'react';
import { Bot, Check, Loader2, MessageSquarePlus, Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUserPermissions } from '@/hooks/useUserPermissions';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { supabase } from '@/integrations/supabase/client';
import { ASSISTANT_PAGES } from '../../supabase/functions/_shared/assistant-actions';
import { isRouteInWorkspace, type WorkspaceId } from '@/lib/workspaces';
import { localDateString } from '@/lib/activityFeed';
import { assistantDraftSchema, assistantInvoiceLines, type AssistantDraft, type AssistantItem } from '@/lib/voiceAssistant';

interface Recognition {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
interface SearchResult { records: { title: string; fields: { label: string; value: string }[] }[]; source: string; checkedAt: string; }
interface Message { role: 'user' | 'assistant'; text: string; result?: SearchResult; }
interface DraftResult { draft: AssistantDraft; customer: { name: string; code: string }; items: AssistantItem[]; }

export function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [language, setLanguage] = useState<'en' | 'si' | 'ta'>('si');
  const [speak, setSpeak] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<DraftResult | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const pending = useRef(false);
  const latestSubmit = useRef<(text: string) => void>(() => {});
  const bottom = useRef<HTMLDivElement>(null);
  const { canView, canCreate, isAdmin, loading } = useUserPermissions();
  const { activeWorkspace, selectWorkspace } = useWorkspace();
  const navigate = useNavigate();

  useEffect(() => () => { recognition.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [messages, busy, draft]);

  const openPage = (path: string, create = false) => {
    const base = create ? path.replace('/create', '') : path;
    const page = ASSISTANT_PAGES.find(page => page.path === base);
    if (!page || !canView(page.module, page.subModule ?? undefined) || (create && !canCreate(page.module, page.subModule ?? undefined))) throw new Error('You do not have permission for this action.');
    const candidates: WorkspaceId[] = isAdmin ? ['admin', 'sales', 'store', 'office', 'chat'] : ['sales', 'store', 'office', 'chat'];
    const workspace = activeWorkspace && isRouteInWorkspace(path, activeWorkspace) ? activeWorkspace : candidates.find(workspace => isRouteInWorkspace(path, workspace));
    if (!workspace) throw new Error('This page is not available in your workspaces.');
    selectWorkspace(workspace);
    return path;
  };
  const reply = (text: string, result?: SearchResult) => {
    setMessages(current => [...current, { role: 'assistant', text, result }]);
    if (speak && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(text);
      speech.lang = language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-US';
      window.speechSynthesis.speak(speech);
    }
  };
  const submit = async (text: string) => {
    const command = text.trim();
    if (!command || pending.current || loading) return;
    if (command.length > 3000) { setError('Please use a shorter command.'); return; }
    pending.current = true; setBusy(true); setError(''); setDraft(null); setInput('');
    setMessages(current => [...current, { role: 'user', text: command }]);
    try {
      // Exact open commands can run immediately without spending an AI call.
      const normalized = command.toLowerCase().replace(/[.!?]+$/, '').trim();
      const direct = ASSISTANT_PAGES.find(page => [`open ${page.label.toLowerCase()}`, `show ${page.label.toLowerCase()}`, `go to ${page.label.toLowerCase()}`].includes(normalized));
      if (direct) {
        const path = openPage(direct.path);
        reply(`Opening ${direct.label}.`); setOpen(false); navigate(path); return;
      }
      const { data, error: requestError } = await supabase.functions.invoke('voice-assistant', { body: { message: command, language, date: localDateString(), history: messages.slice(-6).map(({role,text}) => ({role,text:text.slice(0,3000)})) } });
      if (requestError) {
        const response = requestError.context;
        const detail = response instanceof Response ? await response.json().catch(() => null) : null;
        throw new Error(detail?.error ?? 'The assistant is unavailable. Please try again.');
      }
      if (data?.error) throw new Error(data.error);
      if (typeof data?.reply !== 'string') throw new Error('The assistant returned an incomplete reply.');
      if (data.draft) {
        const parsed = assistantDraftSchema.parse(data.draft);
        if (!Array.isArray(data.items) || !data.customer?.name) throw new Error('The invoice details are incomplete.');
        assistantInvoiceLines(parsed, data.items);
        if (!canCreate('sales', parsed.documentType === 'invoice' ? 'invoices' : 'orders')) throw new Error('You do not have permission to create this document.');
        setDraft({ draft: parsed, items: data.items, customer: data.customer });
      }
      const result = Array.isArray(data.records) && typeof data.source === 'string' && typeof data.checkedAt === 'string' ? { records: data.records, source: data.source, checkedAt: data.checkedAt } : undefined;
      reply(data.reply, result);
      if (typeof data.path === 'string') { const path = openPage(data.path); setOpen(false); navigate(path); }
    } catch (err) { setInput(command); setError(err instanceof Error ? err.message : 'Unable to complete this command.'); }
    finally { pending.current = false; setBusy(false); }
  };
  latestSubmit.current = text => { void submit(text); };

  const startListening = () => {
    const Speech = (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;
    if (!Speech) { setError('Voice input is not supported in this browser. Type your command or use Chrome.'); return; }
    window.speechSynthesis?.cancel();
    const recorder = new Speech(); recognition.current = recorder;
    recorder.lang = language === 'si' ? 'si-LK' : language === 'ta' ? 'ta-LK' : 'en-US';
    recorder.continuous = false; recorder.interimResults = true;
    let finalText = ''; let failed = false;
    recorder.onresult = event => {
      const rows = Array.from(event.results);
      setInput(rows.map(row => row[0].transcript).join(' '));
      finalText = rows.filter(row => row.isFinal).map(row => row[0].transcript).join(' ');
    };
    recorder.onerror = event => { failed = true; setListening(false); setError(event.error === 'not-allowed' ? 'Allow microphone access to use voice commands.' : event.error === 'no-speech' ? 'No speech was detected. Please try again.' : 'Voice input failed. You can type your command.'); };
    recorder.onend = () => { setListening(false); recognition.current = null; if (!failed && finalText) latestSubmit.current(finalText); };
    try { setError(''); setListening(true); recorder.start(); }
    catch { setListening(false); setError('Unable to start the microphone. Please try again.'); }
  };
  const close = (value: boolean) => { setOpen(value); if (!value) { recognition.current?.abort(); window.speechSynthesis?.cancel(); setListening(false); } };
  const review = () => {
    if (!draft) return;
    try { const path = openPage(`/sales/${draft.draft.documentType === 'invoice' ? 'invoices' : 'orders'}/create`, true); setOpen(false); navigate(path, { state: { assistantDraft: draft.draft } }); setDraft(null); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to open the invoice.'); }
  };
  const draftLines = draft ? assistantInvoiceLines(draft.draft, draft.items) : [];
  return <>
    <Button variant="ghost" size="icon" title="Voice assistant" aria-label="Voice assistant" onClick={() => setOpen(true)}><Bot className="h-5 w-5 text-primary" /></Button>
    <Sheet open={open} onOpenChange={close}>
      <SheetContent className="flex h-[100dvh] w-full flex-col gap-4 p-5 sm:max-w-lg" aria-describedby={undefined}>
        <SheetHeader className="pr-6"><div className="flex items-center justify-between gap-2"><SheetTitle className="flex items-center gap-2"><Bot className="h-5 w-5 text-primary" />VORTEX Assistant</SheetTitle><Button variant="ghost" size="icon" title="New conversation" aria-label="New conversation" disabled={busy || listening} onClick={() => { setMessages([]); setDraft(null); setError(''); setInput(''); window.speechSynthesis?.cancel(); }}><MessageSquarePlus className="h-4 w-4" /></Button></div></SheetHeader>
        <div className="flex items-center justify-between gap-3">
          <Select value={language} onValueChange={value => setLanguage(value as 'en' | 'si' | 'ta')} disabled={listening || busy}><SelectTrigger className="w-36" aria-label="Voice language"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="si">සිංහල</SelectItem><SelectItem value="en">English</SelectItem><SelectItem value="ta">தமிழ்</SelectItem></SelectContent></Select>
          <Button variant="ghost" size="icon" aria-label={speak ? 'Mute replies' : 'Speak replies'} title={speak ? 'Mute replies' : 'Speak replies'} onClick={() => { setSpeak(!speak); window.speechSynthesis?.cancel(); }}>{speak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</Button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto" aria-live="polite">
          {messages.length === 0 && <div className="space-y-3 border-y py-6"><p className="font-medium">What would you like to check?</p><div className="flex flex-wrap gap-2">{([{label:'Outstanding',command:'Show customer outstanding',module:'customers',sub:'outstanding'},{label:'Cheque number',command:'Cheque ',module:'sales',sub:'cheques'},{label:'Supplier cheque',command:'Supplier cheque ',module:'purchasing',sub:'supplier_cheques'},{label:'Art No',command:'Art No ',module:'sales',sub:undefined},{label:'Stock',command:'Show stock',module:'sales',sub:undefined}] as const).filter(option => canView(option.module,option.sub)).map(option => <Button key={option.label} variant="outline" size="sm" disabled={busy || loading} onClick={() => option.command.endsWith(' ') ? setInput(option.command) : void submit(option.command)}>{option.label}</Button>)}</div></div>}
          {messages.map((message, index) => <div key={index} className={message.role === 'user' ? 'ml-8 rounded-lg bg-primary/10 p-3' : 'mr-4 min-w-0 border-l-2 border-primary pl-3'}><p className="mb-1 text-xs font-medium text-muted-foreground">{message.role === 'user' ? 'You' : 'VORTEX'}</p><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.text}</p>{message.result && <div className="mt-3 min-w-0 space-y-3"><p className="break-words text-xs text-muted-foreground">{message.result.source} · {new Date(message.result.checkedAt).toLocaleTimeString()}</p>{message.result.records.map((record,recordIndex) => <section key={recordIndex} className="min-w-0 rounded-md border p-3"><h3 className="break-words text-sm font-semibold">{record.title}</h3><dl className="mt-2 space-y-2">{record.fields.map((entry,fieldIndex) => <div key={fieldIndex} className="grid min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 text-xs"><dt className="break-words text-muted-foreground">{entry.label}</dt><dd className="whitespace-pre-wrap break-words font-medium">{entry.value}</dd></div>)}</dl></section>)}</div>}</div>)}
          {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Preparing…</p>}
          {draft && <div className="space-y-3 rounded-lg border p-4"><h3 className="font-semibold">{draft.draft.documentType === 'invoice' ? 'Invoice' : 'Order'} review</h3><p className="text-sm">{draft.customer.code} — {draft.customer.name}</p><p className="text-xs text-muted-foreground">{draft.draft.date} · {draft.draft.paymentMethod}</p>{draft.draft.lines.map((line,index) => <div key={index} className="border-t pt-2 text-sm"><p className="font-medium">{draftLines[index].art_no} · {draftLines[index].color}</p><p>{line.sizes.map(size => `${size.size}: ${size.quantity}`).join(' · ')}</p><p className="text-muted-foreground">Rs. {draftLines[index].line_total.toLocaleString('en-LK')}</p></div>)}<p className="border-t pt-2 font-semibold">Total Rs. {draftLines.reduce((sum,line) => sum + line.line_total,0).toLocaleString('en-LK')}</p><Button className="w-full" onClick={review}><Check className="mr-2 h-4 w-4" />Review in {draft.draft.documentType} form</Button></div>}
          <div ref={bottom} />
        </div>
        {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
        <form className="space-y-2 border-t pt-3" onSubmit={event => { event.preventDefault(); void submit(input); }}>
          <Textarea aria-label="Assistant command" placeholder="Ask about a customer, cheque number or Art No…" maxLength={3000} value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (!listening) void submit(input); } }} disabled={busy} className="min-h-24 resize-none" />
          <div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">{listening ? 'Listening…' : busy ? 'Preparing your request…' : ''}</p><div className="flex gap-2"><Button type="button" variant={listening ? 'destructive' : 'outline'} size="icon" title={listening ? 'Stop listening' : 'Start voice command'} aria-label={listening ? 'Stop listening' : 'Start voice command'} disabled={busy || loading} onClick={() => listening ? recognition.current?.stop() : startListening()}>{listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}</Button><Button type="submit" size="icon" title="Send command" aria-label="Send command" disabled={busy || listening || loading || !input.trim()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button></div></div>
        </form>
      </SheetContent>
    </Sheet>
  </>;
}