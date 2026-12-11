import { useState } from "react";
import { Mail, MessageCircle, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { generateInvoicePDFBase64 } from "@/lib/invoicePdfGenerator";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { DraftMessageDialog, type DraftedMessage } from "./DraftMessageDialog";

interface SendDocumentDropdownProps {
  documentType: "invoice" | "order" | "bill" | "receipt" | "return_note";
  document: any;
  customer?: any;
  supplier?: any;
  lines?: any[];
  companyData?: any;
}

export function SendDocumentDropdown({
  documentType,
  document,
  customer,
  supplier,
  lines = [],
  companyData,
}: SendDocumentDropdownProps) {
  const [sending, setSending] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);

  const getDocumentNo = () => {
    switch (documentType) {
      case "invoice":
        return document.invoice_no;
      case "order":
        return document.order_no;
      case "bill":
        return document.bill_no;
      case "receipt":
        return document.receipt_no;
      case "return_note":
        return document.return_note_no;
      default:
        return "";
    }
  };

  const getDocumentDate = () => {
    switch (documentType) {
      case "invoice":
        return document.invoice_date;
      case "order":
        return document.order_date;
      case "bill":
        return document.bill_date;
      case "receipt":
        return document.receipt_date;
      case "return_note":
        return document.return_date;
      default:
        return new Date().toISOString();
    }
  };

  const getContactEmail = () => {
    if (customer?.email) return customer.email;
    if (supplier?.email) return supplier.email;
    if (document.customer?.email) return document.customer.email;
    if (document.supplier?.email) return document.supplier.email;
    return null;
  };

  const getContactPhone = () => {
    if (customer?.whatsapp || customer?.phone) return customer.whatsapp || customer.phone;
    if (supplier?.whatsapp || supplier?.phone) return supplier.whatsapp || supplier.phone;
    if (document.customer?.whatsapp || document.customer?.phone) 
      return document.customer.whatsapp || document.customer.phone;
    if (document.supplier?.whatsapp || document.supplier?.phone) 
      return document.supplier.whatsapp || document.supplier.phone;
    return null;
  };

  const getContactName = () => {
    if (customer?.name) return customer.name;
    if (supplier?.name) return supplier.name;
    if (document.customer?.name) return document.customer.name;
    if (document.supplier?.name) return document.supplier.name;
    return "Customer";
  };

  const generatePDF = async (): Promise<string> => {
    // For invoices, use the shared generator that matches the preview format
    if (documentType === "invoice") {
      // Fetch invoice lines if not provided
      let invoiceLines = lines;
      if (!invoiceLines || invoiceLines.length === 0) {
        const { data: fetchedLines } = await supabase
          .from("invoice_lines")
          .select("*, items(size_scale)")
          .eq("invoice_id", document.id)
          .order("line_no", { ascending: true });
        invoiceLines = fetchedLines || [];
      }
      
      return await generateInvoicePDFBase64(document, invoiceLines, companyData);
    }

    // For other document types, use the generic generator
    const doc = new jsPDF();
    const docNo = getDocumentNo();
    const docDate = getDocumentDate();
    const contactName = getContactName();
    const company = companyData || {};

    // Header
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text(company.name || "VORTEX FOOTWEAR", 14, 20);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    if (company.address) doc.text(company.address, 14, 28);
    if (company.phone) doc.text(`Tel: ${company.phone}`, 14, 34);

    // Document Title
    const title = documentType.charAt(0).toUpperCase() + documentType.slice(1).replace("_", " ");
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(title.toUpperCase(), 140, 20);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`No: ${docNo}`, 140, 28);
    doc.text(`Date: ${new Date(docDate).toLocaleDateString()}`, 140, 34);

    // Contact Info
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(documentType === "bill" ? "Supplier:" : "Customer:", 14, 48);
    doc.setFont("helvetica", "normal");
    doc.text(contactName, 14, 55);

    // Line Items Table
    if (lines && lines.length > 0) {
      const tableData = lines.map((line: any) => [
        line.description || "-",
        line.quantity || (
          (line.size_39 || 0) + (line.size_40 || 0) + (line.size_41 || 0) +
          (line.size_42 || 0) + (line.size_43 || 0) + (line.size_44 || 0) + (line.size_45 || 0)
        ),
        (line.unit_price || 0).toLocaleString(),
        (line.line_total || 0).toLocaleString(),
      ]);

      autoTable(doc, {
        startY: 65,
        head: [["Description", "Qty", "Unit Price", "Total"]],
        body: tableData,
        theme: "striped",
        headStyles: { fillColor: [30, 41, 59] },
      });
    }

    // Total
    const finalY = (doc as any).lastAutoTable?.finalY || 100;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Grand Total: Rs. ${(document.grand_total || document.amount || 0).toLocaleString()}`, 140, finalY + 15);

    // Convert to base64
    const pdfBase64 = doc.output("datauristring").split(",")[1];
    return pdfBase64;
  };

  const handleSendEmail = async (draft?: DraftedMessage): Promise<boolean> => {
    const email = getContactEmail();
    if (!email) {
      toast.error("No email address found for this contact");
      return false;
    }

    setSending(true);
    try {
      const pdfBase64 = await generatePDF();
      const docNo = getDocumentNo();
      const contactName = getContactName();

      const { data, error } = await supabase.functions.invoke(documentType === "invoice" ? "send-invoice-email" : "send-document-details", {
        body: documentType === "invoice" ? {
          invoiceId: document.id,
          sendId: crypto.randomUUID(),
          pdfBase64,
          subject: draft?.subject,
          body: draft?.emailBody,
        } : {
          to: email,
          contactName,
          documentType: documentType.replace("_", " ").toUpperCase(),
          documentNo: docNo,
          amount: document.grand_total || document.amount || 0,
          date: getDocumentDate(),
          companyName: companyData?.name || "VORTEX FOOTWEAR",
          pdfBase64,
          subject: draft?.subject,
          body: draft?.emailBody,
        },
      });

      if (error) {
        if (error instanceof FunctionsHttpError) {
          const details = await error.context.json().catch(() => null);
          throw new Error(details?.error?.message || error.message);
        }
        throw error;
      }

      if (!data?.success) throw new Error(data?.error?.message || "Unable to send this email");
      toast.success(`${documentType.replace("_", " ")} sent to ${email}`);
      return true;
    } catch (error: any) {
      console.error("Error sending email:", error);
      toast.error(error.message || "Failed to send email");
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleSendWhatsApp = async (draft?: DraftedMessage): Promise<boolean> => {
    const phone = getContactPhone();
    if (!phone) {
      toast.error("No phone number found for this contact");
      return false;
    }

    setSending(true);
    try {
      const docNo = getDocumentNo();
      const contactName = getContactName();
      const amount = document.grand_total || document.amount || 0;
      const docDate = new Date(getDocumentDate()).toLocaleDateString();
      const company = companyData?.name || "VORTEX FOOTWEAR";

      // Generate PDF
      const pdfBase64 = await generatePDF();
      
      // Convert base64 to blob
      const byteCharacters = atob(pdfBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const pdfBlob = new Blob([byteArray], { type: "application/pdf" });
      
      const fileName = `${documentType.replace("_", "-")}-${docNo}.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: "application/pdf" });

      const message = draft?.whatsappMessage?.trim() || `*${company}*\n\n` +
        `Dear ${contactName},\n\n` +
        `Please find your ${documentType.replace("_", " ")} details:\n\n` +
        `📄 ${documentType.replace("_", " ").toUpperCase()}: ${docNo}\n` +
        `📅 Date: ${docDate}\n` +
        `💰 Amount: Rs. ${amount.toLocaleString()}\n\n` +
        `Thank you for your business!`;

      // Check if Web Share API with files is supported
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          files: [pdfFile],
          title: `${documentType.replace("_", " ")} ${docNo}`,
          text: message,
        });
        toast.success("Document shared successfully!");
      } else {
        // Fallback: Download PDF and copy message
        const url = URL.createObjectURL(pdfBlob);
        const link = window.document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);

        await navigator.clipboard.writeText(message);
        toast.success("PDF downloaded! Message copied - open WhatsApp and attach the PDF.");

        // Clean phone number and open WhatsApp
        const cleanPhone = phone.replace(/\D/g, "");
        const formattedPhone = cleanPhone.startsWith("0") 
          ? "94" + cleanPhone.substring(1) 
          : cleanPhone;

        setTimeout(() => {
          window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`, "_blank");
        }, 500);
      }
      return true;
    } catch (error: any) {
      console.error("Error sending WhatsApp:", error);
      if (error.name !== "AbortError") {
        toast.error("Failed to share document");
      }
      return false;
    } finally {
      setSending(false);
    }
  };

  return (
    <>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" title="Send" disabled={sending}>
          <Send className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setDraftOpen(true)} disabled={sending}>
          <Sparkles className="mr-2 h-4 w-4" />
          Write message with AI
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSendEmail()} disabled={sending}>
          <Mail className="mr-2 h-4 w-4" />
          Send via Email
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleSendWhatsApp()} disabled={sending}>
          <MessageCircle className="mr-2 h-4 w-4" />
          Send via WhatsApp
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
    {draftOpen && (
      <DraftMessageDialog
        open={draftOpen}
        onOpenChange={setDraftOpen}
        documentLabel={documentType.replace("_", " ").replace(/^./, (c) => c.toUpperCase())}
        documentNo={getDocumentNo()}
        date={getDocumentDate()}
        amount={document.grand_total || document.amount || 0}
        contactName={getContactName()}
        companyName={companyData?.name || "VORTEX FOOTWEAR"}
        email={getContactEmail()}
        phone={getContactPhone()}
        sending={sending}
        onSendEmail={handleSendEmail}
        onSendWhatsApp={handleSendWhatsApp}
      />
    )}
    </>
  );
}
