import { Router } from "express";
import AuthRouter from "../routes/auth.routes.js";

const router = Router();
router.use("/auth", AuthRouter);

export default router;
