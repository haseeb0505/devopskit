"use client";

import { useState } from "react";
import { Check, Copy, Send } from "lucide-react";
import { siteConfig } from "@/config/site";

type InquiryType =
  | "Pricing Rate-Card Update"
  | "Calculator Bug / Formula Issue"
  | "New Tool or Simulator Request"
  | "General Feedback / Partnership";

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<InquiryType>("Pricing Rate-Card Update");
  const [sourceUrl, setSourceUrl] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const buildBody = () => {
    const lines = [
      `Topic: ${topic}`,
      name.trim() ? `Name: ${name.trim()}` : null,
      email.trim() ? `Reply-To: ${email.trim()}` : null,
      sourceUrl.trim() ? `Reference URL: ${sourceUrl.trim()}` : null,
      "",
      message.trim(),
    ].filter((line): line is string => line !== null);
    return lines.join("\n");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const subject = encodeURIComponent(`[DevOpsKit] ${topic}`);
    const body = encodeURIComponent(buildBody());
    window.location.href = `mailto:${siteConfig.contactEmail}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

  const handleCopy = async () => {
    const fullText = `To: ${siteConfig.contactEmail}\nSubject: [DevOpsKit] ${topic}\n\n${buildBody()}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-5"
    >
      <div>
        <h2 className="text-lg font-bold text-slate-900">Send a Message</h2>
        <p className="text-xs text-slate-500 mt-1">
          Because DevOpsKit is 100% static with no backend database, submitting prepares a pre-filled
          email in your mail client—or you can copy the formatted message to paste into webmail.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700">
            Your Name
          </label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700">
            Your Email
          </label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="contact-topic" className="block text-xs font-semibold text-slate-700">
            Inquiry Type
          </label>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value as InquiryType)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          >
            <option value="Pricing Rate-Card Update">Pricing Rate-Card Update</option>
            <option value="Calculator Bug / Formula Issue">Calculator Bug / Formula Issue</option>
            <option value="New Tool or Simulator Request">New Tool or Simulator Request</option>
            <option value="General Feedback / Partnership">General Feedback / Partnership</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-url" className="block text-xs font-semibold text-slate-700">
            Official Pricing / Tool URL (optional)
          </label>
          <input
            id="contact-url"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://aws.amazon.com/lambda/pricing/"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700">
          Details <span className="text-rose-600">*</span>
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Include the affected calculator, region/tier, or formula details..."
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-blue-500 focus:outline-none resize-y"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          <Send className="h-4 w-4" />
          Open in Email Client
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!message.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:border-slate-400 text-slate-700 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied for Webmail" : "Copy Formatted Message"}
        </button>
      </div>

      {submitted && (
        <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          Your email draft has been opened for <span className="font-mono">{siteConfig.contactEmail}</span>. If
          your mail client did not launch, use &ldquo;Copy Formatted Message&rdquo; above.
        </p>
      )}
    </form>
  );
}
