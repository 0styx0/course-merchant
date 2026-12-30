import "../temporal.js";
import { afterAll, beforeEach } from "vitest";
import { all } from "@prisma/orm-postgres/orm-client";
import { db } from "../prisma/db.js";

beforeEach(async () => {
  await db.orm.public.EnrollmentEmail.where(all()).deleteAll();
  await db.orm.public.Enrollment.where(all()).deleteAll();
  await db.orm.public.Payment.where(all()).deleteAll();

  await Promise.all([
    db.orm.public.EmailOutbox.where(all()).deleteAll(),
    db.orm.public.CourseStatus.where(all()).deleteAll(),
    db.orm.public.CoursePrice.where(all()).deleteAll(),
    db.orm.public.CourseImage.where(all()).deleteAll(),
  ]);

  await Promise.all([
    db.orm.public.Customer.where(all()).deleteAll(),
    db.orm.public.Course.where(all()).deleteAll(),
  ]);

  await db.orm.public.ProcessedPaymentEvent.where(all()).deleteAll();
  await Promise.all([
    db.orm.public.AdminSession.where(all()).deleteAll(),
    db.orm.public.AdminLoginAttempt.where(all()).deleteAll(),
  ]);
  await db.orm.public.Admin.where(all()).deleteAll();
});

afterAll(async () => {
  await db.close();
});
