import { components, operations } from "./api/generated";

export type Result<T, E> =
  | {
      state: "success";
      data: T;
    }
  | {
      state: "failure";
      error: E;
    };

export type Course = components["schemas"]["Course"];
export type CourseDescriptionDocument =
  components["schemas"]["CourseDescription"];
export type ProblemDetails = components["schemas"]["ProblemDetails"];
export type CoursesResponse =
  operations["listCourses"]["responses"][200]["content"]["application/json"];
export type CreateCourseStatus = components["schemas"]["CreateCourseStatus"];
export type CreateCourseRequest = components["schemas"]["CreateCourseRequest"];
export type UpdateCourseRequest = components["schemas"]["UpdateCourseRequest"];
export type AdminCourse = components["schemas"]["AdminCourse"];
export type EnrollmentTimes = components["schemas"]["EnrollmentTimes"];
export type ValidationProblemDetails =
  components["schemas"]["ValidationProblemDetails"];
export type CheckoutCustomer = components["schemas"]["CheckoutCustomer"];
export type StartCheckoutResponse =
  components["schemas"]["StartCheckoutResponse"];
export type CheckoutStatus = components["schemas"]["CheckoutStatus"];
export type AdminCustomer = components["schemas"]["AdminCustomer"];
export type AdminSession = components["schemas"]["AdminSession"];
