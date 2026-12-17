import { Elysia } from "elysia";
import "dotenv/config";
import { jwt } from "@elysia/jwt";
import { prisma } from "../../utils/prisma";
import { requireRoles } from "../../middlewares/requireRole.middleware";
import { FindActiveSessionRepository } from "../sessions/repositories/findActiveSession.repository";
import { FindActiveSessionService } from "../sessions/services/findActiveSession.service";
import { GetAllCategoriesController } from "./controllers/getAllCategories.controller";
import { getAllCategoriesDocumentation } from "./documentations/getAllCategories.documentation";
import { GetSpecificCategoryController } from "./controllers/getSpecificCategory.controller";
import { getSpecificCategoryDocumentation } from "./documentations/getSpecificCategory.documentation";
import { GetAllRequirementsController } from "./controllers/getAllRequirements.controller";
import { getAllRequirementsDocumentation } from "./documentations/getAllRequirements.documentation";
import { GetSpecificRequirementController } from "./controllers/getSpecificRequirement.controller";
import { getSpecificRequirementDocumentation } from "./documentations/getSpecificRequirement.documentation";

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) throw new Error("JWT_SECRET is not configured");

const activeSessionService = new FindActiveSessionService(
  new FindActiveSessionRepository(prisma),
);

export const miniworldRouter = new Elysia({
  name: "miniworld.router",
  prefix: "/miniworld",
})
  .use(jwt({ name: "jwt", secret: jwtSecret }))
  .derive(
    requireRoles(
      ["lecturer", "verifier", "verificator", "admin", "director"],
      activeSessionService,
    ),
  )
  .post(
    "/categories/getalllist",
    (context) => GetAllCategoriesController.handle(context),
    { detail: getAllCategoriesDocumentation },
  )
  .post(
    "/categories/getspecific",
    (context) => GetSpecificCategoryController.handle(context),
    { detail: getSpecificCategoryDocumentation },
  )
  .post(
    "/requirements/getalllist",
    (context) => GetAllRequirementsController.handle(context),
    { detail: getAllRequirementsDocumentation },
  )
  .post(
    "/requirements/getspecific",
    (context) => GetSpecificRequirementController.handle(context),
    { detail: getSpecificRequirementDocumentation },
  );
