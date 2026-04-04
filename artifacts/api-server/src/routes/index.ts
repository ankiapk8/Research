import { Router, type IRouter } from "express";
import healthRouter from "./health";
import patientsRouter from "./patients";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(patientsRouter);
router.use(storageRouter);

export default router;
