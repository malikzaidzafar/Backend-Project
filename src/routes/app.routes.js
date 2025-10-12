import { Router } from "express";
import appControllerr from "../controllers/app.controller.js";
const router = Router();

router.route("/").get(appControllerr)

export default router;
