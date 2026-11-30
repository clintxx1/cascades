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
import { useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { InquirySchema as FormSchema } from "@/lib/inquiry";

export default function InquiryForm() {
  const [loading, setLoading] = useState<boolean>(false);
  const honeypotRef = useRef<HTMLInputElement>(null);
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
    try {
      setLoading(true);
      // The server saves the inquiry and sends both emails in one request.
      const inquiry = await fetch("/api/form", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...data, website: honeypotRef.current?.value }),
      });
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
            className="hidden"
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
