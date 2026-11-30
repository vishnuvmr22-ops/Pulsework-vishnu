import { Router } from "express"
import env from "../config/env.js"

const router = Router()

router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    env: env.nodeEnv,
    timestamp: new Date().toISOString(),
  })
})

export default router
