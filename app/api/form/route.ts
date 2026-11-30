import prisma from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { InquirySchema } from "@/lib/inquiry";
import { getInquiryHTML } from "@/components/emails/InquiryConfirmation";
import { getContactFormHTML } from "@/components/emails/ContactForm";
import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import moment from "moment";

export const dynamic = "force-dynamic";

const resend = new Resend(process.env.RESEND_API_KEY);

// Maps each branch (matching the values in the contact form's branch dropdown)
// to the inbox that should receive its inquiries. Also the server-side
// allow-list: submissions for any other branch are rejected.
const BRANCH_EMAIL_MAP: Record<string, string> = {
  "Preschool: Mandaluyong": "cascadesinternational@gmail.com",
  "Elementary: Mandaluyong": "cascadeshiraya.admission@gmail.com",
  "Preschool: Silang Cavite": "admissionsilang@cascades.ph",
  "Preschool: Tomas Morato, Quezon City": "cascadeshiraya.admission@gmail.com",
};

// Must match the category options in the contact form.
const CATEGORIES = [
  "General Inquiry",
  "Programs Offered",
  "Admissions",
  "Book a Tour",
];

// Cloudflare Turnstile: rejects scripted submissions that bypass the real form.
async function isHuman(token: unknown) {
  if (!process.env.TURNSTILE_SECRET_KEY) {
    console.error("TURNSTILE_SECRET_KEY is not set; every inquiry is rejected");
  }
  if (typeof token !== "string" || !token) return false;
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: process.env.TURNSTILE_SECRET_KEY ?? "",
        response: token,
      }),
    }
  );
  return (await res.json()).success === true;
}

// Admin only: returns parents' personal data.
export async function GET(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);

    // Sorting
    const sortingOrder: Prisma.SortOrder =
      (searchParams.get("sort") as Prisma.SortOrder) || "desc";

    // Search and filtering
    const search = searchParams.get("search") || "";
    const branch = searchParams.get("branch") || undefined;

    // Pagination
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("limit") || "1000");
    const skip = (page - 1) * pageSize;

    // Build where condition
    const whereCondition: Prisma.FormWhereInput = {
      name: {
        contains: search,
        mode: "insensitive",
      },
      ...(branch && { branch }),
    };

    // Get paginated data
    const data = await prisma.form.findMany({
      where: whereCondition,
      orderBy: {
        createdAt: sortingOrder,
      },
      skip,
      take: pageSize,
    });

    // Get total count for pagination metadata
    const totalCount = await prisma.form.count({
      where: whereCondition,
    });

    const totalPages = Math.ceil(totalCount / pageSize);

    return NextResponse.json(
      {
        data,
        pagination: {
          total: totalCount,
          pageSize,
          currentPage: page,
          totalPages,
          hasNext: page < totalPages,
          hasPrevious: page > 1,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching form data:", error);
    return NextResponse.json(
      { message: "Error fetching form" },
      { status: 500 }
    );
  }
}

// Public: the contact form submits here. Everything except the six form fields
// is set on the server so callers can't forge it.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Honeypot: the field is hidden from people, so only bots fill it in.
    // Pretend success so they don't retry.
    if (body?.website) {
      return NextResponse.json(
        { message: "Form created successfully" },
        { status: 200 }
      );
    }

    const parsed = InquirySchema.safeParse(body);
    if (
      !parsed.success ||
      !Object.hasOwn(BRANCH_EMAIL_MAP, parsed.data.branch) ||
      !CATEGORIES.includes(parsed.data.categories)
    ) {
      return NextResponse.json(
        { message: "Invalid submission" },
        { status: 400 }
      );
    }
    if (!(await isHuman(body.turnstileToken))) {
      return NextResponse.json(
        { message: "Verification failed" },
        { status: 403 }
      );
    }
    const inquiry = parsed.data;

    const now = moment().utcOffset(480); // Philippine time; Vercel runs in UTC
    const date = now.format("LL");
    const time = now.format("hh:mm a");
    const url = new URL("/contact", request.url).toString();
    // shortcut: two submissions in the same instant can get the same entry_id; fine at this volume.
    const last = await prisma.form.aggregate({ _max: { entry_id: true } });
    const entry_id = (last._max.entry_id ?? 0) + 1;

    // Save first so an email failure (e.g. Resend quota) never loses an inquiry.
    await prisma.form.create({
      data: {
        ...inquiry,
        date,
        time,
        entry_id,
        url,
        form_name: "Contact Form",
      },
    });

    const details = { ...inquiry, email: inquiry.from_email };
    const { error } = await resend.batch.send([
      {
        from: `"Cascades School Inc" <${process.env.EMAIL_USER}>`,
        to: [inquiry.from_email],
        subject: "Thank you for your submission",
        html: await getInquiryHTML(details),
      },
      {
        from: `"Cascades School Inc" <${process.env.EMAIL_USER}>`,
        to: [BRANCH_EMAIL_MAP[inquiry.branch]],
        subject: "Contact Form - New Submission",
        html: await getContactFormHTML({
          ...details,
          url,
          date,
          time,
          entry_id: String(entry_id),
        }),
      },
    ]);
    if (error) {
      console.error(`Inquiry #${entry_id} saved but email failed:`, error);
    }

    return NextResponse.json(
      { message: "Form created successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error creating inquiry:", error);
    return NextResponse.json(
      { message: "Error creating data" },
      { status: 500 }
    );
  }
}
