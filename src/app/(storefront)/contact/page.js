"use client";

import { useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { STORE_INFO } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function ContactPage() {
  const [sent, setSent] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    setSent(true);
    toast.success("Message recorded (simulated)");
  }

  return (
    <div className="site-container py-12 md:py-20">
      <h1 className="display-heading text-[clamp(2.4rem,4.6vw,4.2rem)] text-primary-500">
        CONTACT <span className="display-italic text-accent-800">US.</span>
      </h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-6 text-sm">
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-5 w-5 text-primary-500" />
            <div><p className="font-bold text-primary-500">Phone &amp; WhatsApp</p><p className="text-gray-600">{STORE_INFO.phone}</p></div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-primary-500" />
            <div><p className="font-bold text-primary-500">Email</p><p className="text-gray-600">{STORE_INFO.email}</p></div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-5 w-5 text-primary-500" />
            <div><p className="font-bold text-primary-500">Location</p><p className="text-gray-600">{STORE_INFO.address}</p><p className="text-gray-600">{STORE_INFO.hours}</p></div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 border border-gray-300 bg-gray-100 p-7 sm:p-9">
          {sent ? (
            <p className="text-sm font-semibold text-primary-500">
              Thank you for reaching out. This is a simulated Stage 1 contact form.
            </p>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <div><Label htmlFor="c-name">Name</Label><Input id="c-name" required className="mt-2" /></div>
                <div><Label htmlFor="c-email">Email</Label><Input id="c-email" type="email" required className="mt-2" /></div>
              </div>
              <div><Label htmlFor="c-msg">Message</Label><Textarea id="c-msg" required className="mt-2" /></div>
              <Button type="submit">Send Message</Button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
