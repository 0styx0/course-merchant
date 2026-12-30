import type { Metadata } from "next";

import { requireAdminSession } from "@/features/admin-auth/login-redirect/require-admin-session";
import { CreateCourseForm } from "@/features/admin-courses/create-course/create-course-form";

export const metadata: Metadata = {
  title: "New course",
  robots: { index: false },
};

export default async function NewCoursePage() {
  await requireAdminSession("/admin/courses/new");

  // The list is built here so the server and the browser render the same one.
  const timeZones = Intl.supportedValuesOf("timeZone");

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-heading text-h2 md:text-h1">New course</h1>
      <p className="mt-2 text-muted-foreground">
        Add the course details and its price. Saving creates a draft, and
        nothing is public until you publish it.
      </p>
      <div className="mt-8">
        <CreateCourseForm timeZones={timeZones} />
      </div>
    </main>
  );
}
