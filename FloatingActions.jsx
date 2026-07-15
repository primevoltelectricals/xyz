import { Link } from "react-router-dom";
import { COMPANY } from "@/data/site";
import { MessageCircle, FileText } from "lucide-react";

export default function FloatingActions() {
  const primary = COMPANY.phones[0];
  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3 items-end">
      <Link
        to="/quote"
        data-testid="floating-quote-btn"
        className="btn-gold rounded-full h-12 px-5 flex items-center gap-2 shadow-2xl"
      >
        <FileText size={18} />
        <span className="text-sm font-semibold">Get Quotation</span>
      </Link>
      <a
        data-testid="floating-whatsapp-btn"
        href={`https://wa.me/${primary.raw}?text=${encodeURIComponent("Hello Primevolt, I'd like to discuss an electrical project.")}`}
        target="_blank"
        rel="noreferrer"
        className="w-14 h-14 rounded-full bg-[#25D366] hover:brightness-110 text-white flex items-center justify-center shadow-2xl animate-pulse-gold"
        aria-label="WhatsApp Chat"
      >
        <MessageCircle size={26} />
      </a>
    </div>
  );
}
