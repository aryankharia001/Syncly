import { Router } from "express";
import {
    getDocuments,
    getDocument,
    postDocument,
    patchDocument,
    removeDocument
} from "../controllers/documentController.js";

const router = Router();

router.get("/", getDocuments);
router.get("/:documentId", getDocument);
router.post("/", postDocument);
router.patch("/:documentId", patchDocument);
router.delete("/:documentId", removeDocument);

export default router;