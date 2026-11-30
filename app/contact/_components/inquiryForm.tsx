"use client";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import Script from "next/script";
import { InquirySchema as FormSchema } from "@/lib/inquiry";

// The parts of Cloudflare Turnstile's browser API this form uses.
declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, options: Record<string, unknown>): string;
      getResponse(widgetId: string): string | undefined;
      reset(widgetId: string): void;
      remove(widgetId: string): void;
    };
  }
}

export default function InquiryForm() {
  const [loading, setLoading] = useState<boolean>(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string>();
  // Turnstile checks visitors in the background; the checkbox only shows if Cloudflare asks for a click.
  const [showTurnstile, setShowTurnstile] = useState(false);

  // No-op until the script has loaded and only renders once per mount.
  const renderTurnstile = useCallback(() => {
    if (!window.turnstile || !turnstileRef.current || widgetId.current) return;
    widgetId.current = window.turnstile.render(turnstileRef.current, {
      sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      appearance: "interaction-only",
      "before-interactive-callback": () => setShowTurnstile(true),
      "after-interactive-callback": () => setShowTurnstile(false),
    });
  }, []);

  // <Script onReady> fires only once per component instance, so remounts (React Strict Mode in dev,
  // client-side navigation back to /contact) re-render the widget from here.
  useEffect(() => {
    renderTurnstile();
    return () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
    };
  }, [renderTurnstile]);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      branch: "",
      categories: "",
      name: "",
      from_email: "",
      contact: "",
      message: "",
    },
  });

  const onSubmit = async (data: z.infer<typeof FormSchema>) => {
    const turnstileToken =
      widgetId.current && window.turnstile?.getResponse(widgetId.current);
    if (!turnstileToken) {
      toast({
        variant: "destructive",
        title: "Contact Form",
        description:
          "Please wait a moment or complete the verification check, then submit again. If this keeps happening, refresh the page.",
      });
      return;
    }

    try {
      setLoading(true);
      // The server saves the inquiry and sends both emails in one request.
      const inquiry = await fetch("/api/form", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...data,
          website: honeypotRef.current?.value,
          turnstileToken,
        }),
      });
      // Tokens are single-use, so get a fresh one for any next submission.
      window.turnstile?.reset(widgetId.current!);
      if (!inquiry.ok) throw new Error(`Inquiry failed: ${inquiry.status}`);

      form.reset({
        branch: "",
        categories: "",
        name: "",
        from_email: "",
        contact: "",
        message: "",
      });
      toast({
        title: "Contact Form",
        description: "Inquiry submitted successfully",
      });
      setLoading(false);
    } catch (error) {
      console.log(error);
      setLoading(false);
      toast({
        variant: "destructive",
        title: "Contact Form",
        description:
          "An error occurred. Please contact the administrator for support",
      });
    }
  };
  return (
    <div className="pb-10">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="w-full space-y-6"
          id="myForm"
        >
          {/* Honeypot for spam bots; hidden from people and screen readers. */}
          <input
            ref={honeypotRef}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            hidden // the attribute (not a class) keeps space-y-6 from adding a gap above the first field
          />
          <FormField
            control={form.control}
            name="categories"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Categories</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full lg:text-[20px] lg:leading-[36px] leading-8">
                      <SelectValue placeholder="Select a category for your inquiry" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="General Inquiry">
                      General Inquiry
                    </SelectItem>
                    <SelectItem value="Programs Offered">
                      Programs Offered
                    </SelectItem>
                    <SelectItem value="Admissions">Admissions</SelectItem>
                    <SelectItem value="Book a Tour">Book a Tour</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage className="text-xs italic" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="branch"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Branch</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full lg:text-[20px] lg:leading-[36px] leading-8">
                      <SelectValue placeholder="Select branch" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Preschool: Mandaluyong">
                      Preschool: Mandaluyong
                    </SelectItem>
                    <SelectItem value="Elementary: Mandaluyong">
                      Elementary: Mandaluyong
                    </SelectItem>
                    <SelectItem value="Preschool: Silang Cavite">
                      Preschool: Silang Cavite
                    </SelectItem>
                    <SelectItem value="Preschool: Tomas Morato, Quezon City">
                      Preschool: Tomas Morato, Quezon City
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage className="text-xs italic" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    autoComplete="name"
                    placeholder="Full Name"
                    className="w-full lg:text-[20px] lg:leading-[36px] leading-8"
                  />
                </FormControl>
                <FormMessage className="text-xs italic" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="from_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    {...field}
                    placeholder="Email"
                    className="w-full lg:text-[20px] lg:leading-[36px] leading-8"
                  />
                </FormControl>
                <FormMessage className="text-xs italic" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contact"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Number</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="tel"
                    autoComplete="tel"
                    placeholder="Contact Number"
                    className="w-full lg:text-[20px] lg:leading-[36px] leading-8"
                  />
                </FormControl>
                <FormMessage className="text-xs italic" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Message</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Message"
                    className="w-full lg:text-[20px] lg:leading-[36px] leading-8"
                  />
                </FormControl>
                <FormMessage className="text-xs italic" />
              </FormItem>
            )}
          />
          <div className="text-xs italic pt-4 text-justify">
            <p>
              Data Privacy Disclaimer:
              <br />
              <br />
              We value your privacy and are committed to protecting your
              personal information. We adhere to all relevant data privacy laws
              and regulations to ensure your data is securely handled. Any
              personal information you provide will only be used for the purpose
              for which it was collected and will never be shared with third
              parties without your consent, except as required by law.
              <br />
              <br />
              By using our website, you agree to our privacy practices. For more
              details, please refer to our full privacy policy.
            </p>
          </div>
          <div
            ref={turnstileRef}
            hidden={!showTurnstile}
            className="flex lg:justify-end justify-center"
          />
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            onReady={renderTurnstile}
          />
          <div className="flex items-center lg:justify-end justify-center pt-4">
            <Button
              type="submit"
              className="text-watermelonRed hover:text-watermelonRed transition-colors duration-300 lg:text-[28px] text-[24px] py-8 border-watermelonRed rounded-2xl border-[2px] italic"
              size={"lg"}
              variant={"outline"}
              disabled={loading}
            >
              {loading && (
                <LoaderCircle className="h-7 w-7 animate-spin mr-4" />
              )}
              Submit
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
