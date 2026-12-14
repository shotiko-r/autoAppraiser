import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const MAX_IMAGES = 8;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// Request limits: the client compresses images, but the server must still defend itself
// against accidental or abusive oversized requests.
app.use(express.json({ limit: "25mb" }));

// Basic security headers without adding another runtime dependency.
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

// Lightweight per-IP rate limit for the expensive Gemini endpoint. This is intentionally
// in-memory; if the service is later scaled horizontally, move this to Redis.
const requestWindows = new Map<string, { startedAt: number; count: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 6;

app.use("/api/analyze-damage", (req, res, next) => {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  for (const [storedKey, window] of requestWindows) {
    if (now - window.startedAt >= RATE_LIMIT_WINDOW_MS * 2) requestWindows.delete(storedKey);
  }

  const current = requestWindows.get(key);

  if (!current || now - current.startedAt >= RATE_LIMIT_WINDOW_MS) {
    requestWindows.set(key, { startedAt: now, count: 1 });
    return next();
  }

  current.count += 1;
  if (current.count > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: "ძალიან ბევრი მოთხოვნაა. გთხოვთ, რამდენიმე წუთში სცადოთ თავიდან." });
  }

  return next();
});

// Lazy/safe initialization of Gemini AI
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is not defined in process.env");
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}
// Retry transient Gemini API failures such as temporary overloads.
async function generateContentWithRetry(
  ai: GoogleGenAI,
  request: Parameters<typeof ai.models.generateContent>[0],
  maxRetries = 3,
) {
  const retryableStatuses = new Set([408, 429, 500, 502, 503, 504]);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.models.generateContent(request);
    } catch (error: any) {
      const status = Number(error?.status ?? error?.code);

      if (!retryableStatuses.has(status) || attempt === maxRetries) {
        throw error;
      }

      const delayMs =
        1000 * 2 ** attempt + Math.floor(Math.random() * 500);

      console.warn(
        `Gemini request failed with ${status}. ` +
        `Retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})`,
      );

      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw new Error("Gemini request failed after retries.");
}
// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Damage appraisal endpoint (supports multiple angles & detailed breakdown)
app.post("/api/analyze-damage", async (req, res) => {
  try {
    const {
      images = [],
      imageBase64,
      mimeType = "image/jpeg",
      additionalNotes,
      carHint,
      currency: requestedCurrency = "USD",
    } = req.body ?? {};

    const currency = ["USD", "GEL", "EUR"].includes(requestedCurrency) ? requestedCurrency : "USD";

    // Normalize images array
    let normalizedImages: Array<{ base64: string; mimeType: string; slot?: string; slotLabel?: string }> = [];

    if (Array.isArray(images) && images.length > 0) {
      normalizedImages = images;
    } else if (imageBase64) {
      normalizedImages = [{ base64: imageBase64, mimeType, slot: "front", slotLabel: "წინა მხარე" }];
    }

    if (normalizedImages.length === 0) {
      return res.status(400).json({ error: "გთხოვთ ატვირთოთ ავტომობილის ფოტოები." });
    }

    if (normalizedImages.length > MAX_IMAGES) {
      return res.status(400).json({ error: `მაქსიმუმ ${MAX_IMAGES} ფოტოს ატვირთვაა შესაძლებელი.` });
    }

    const ai = getGenAI();
    if (!ai) {
      return res.status(503).json({
        error: "GEMINI_API_KEY არ არის კონფიგურირებული გარემოში. გთხოვთ მიუთითოთ API გასაღები Settings > Secrets მენიუში.",
      });
    }

    // Prepare contents array with inlineData for all images
    const contentParts: any[] = [];
    const clientPhotos: any[] = [];

    normalizedImages.forEach((img, idx) => {
      let rawBase64 = typeof img.base64 === "string" ? img.base64 : "";
      let detectedMime = typeof img.mimeType === "string" ? img.mimeType : "image/jpeg";

      if (rawBase64.includes(";base64,")) {
        const parts = rawBase64.split(";base64,");
        detectedMime = parts[0].replace("data:", "") || detectedMime;
        rawBase64 = parts[1];
      }

      if (!ALLOWED_IMAGE_TYPES.has(detectedMime)) {
        throw new Error("მხარდაჭერილია მხოლოდ JPG, PNG და WebP ფოტოები.");
      }

      const estimatedBytes = Math.floor((rawBase64.length * 3) / 4);
      if (!rawBase64 || estimatedBytes > MAX_IMAGE_BYTES) {
        throw new Error("ფოტოს ზომა დასაშვებ ზღვარს აღემატება.");
      }

      contentParts.push({
        inlineData: {
          mimeType: detectedMime,
          data: rawBase64,
        },
      });

      clientPhotos.push({
        id: `photo-${idx + 1}`,
        slot: img.slot || "detail",
        slotLabelKa: img.slotLabel || `ფოტო #${idx + 1}`,
        dataUrl: `data:${detectedMime};base64,${rawBase64}`,
        mimeType: detectedMime,
      });
    });

    const prompt = `
შენ ხარ პროფესიონალი ავტოექსპერტი და ხარჯთაღმრიცხველი (Automotive Damage Appraiser & Estimator).
მოგაწოდეთ ავტომობილის ფოტოები სხვადასხვა რაკურსიდან (წინა, უკანა, მარცხენა, მარჯვენა მხარე, დაზიანების დეტალური კადრი).

${carHint ? `მომხმარებლის მინიშნება ავტომობილზე: ${JSON.stringify(carHint)}` : ""}
${additionalNotes ? `დამატებითი დეტალები: ${additionalNotes}` : ""}
ვალუტა: ${currency} (ყველა ფასი დათვალე ${currency}-ში, გაითვალისწინე ქართული რეალური ავტობაზრის საშუალო ფასები: ელიავა, ფეიქრები, ისნის დაშლილები, თეგეტა მოტორსი, ამბოლი).

მომხმარებლის მკაცრი მოთხოვნაა:
შეაფასე როგორც გარე ძარის დეტალები, ასევე შიდა სტრუქტურული და მექანიკური ელემენტები:
- ძარა/თუნუქი: შიტოკი (წინა/უკანა ბამპერი), კრილო (ფრთა), კაპოტი, კარები, საბარგული, პაროგი (ზღურბლი), პადკრილნიკი.
- ჩონჩხი & სტრუქტურა: ლანჟერონი (გეომეტრია, სტენდზე გაჭიმვა), რადიატორის ჩარჩო ("ტელევიზორი").
- ოპტიკა: ფარები (LED/ჰალოგენი/ქსენონი), სტოპები, ნისლსაწინააღმდეგოები.
- გაგრილება: წყლის რადიატორი, კონდიციონერის რადიატორი, დიფუზორი, ვენტილატორი.
- სავალი ნაწილი: ამორტიზატორი, რიჩაგი, ტიაგა, კულაკი (თუ ჩანს თვლის გადახრა ან პირდაპირი დარტყმა საბურავზე).
- უსაფრთხოება: აირბაგი (საჭის, ტორპედოს, ფარდები), თუ დაფიქსირებულია გახსნა.

ყველა დაზიანებული დეტალი უნდა შეფასდეს ცალ-ცალკე და თითოეულზე დაკონკრეტდეს:
1. დეტალის სახელი ქართულად/ხალხური ავტოსამყაროს ტერმინოლოგიით (მაგ. 'შიტოკი (წინა ბამპერი)', 'კრილო (წინა მარჯვენა ფრთა)', 'ფარი (მარჯვენა LED)', 'რადიატორის ჩარჩო ("ტელევიზორი")', 'ლანჟერონი (წინა მარჯვენა ჩონჩხი)' და ა.შ.).
2. ორიგინალი ნაწილის ფასი (costOriginal) - მაგ. $500.
3. პატენტი / ტაივანის ფასი (costPatent) - მაგ. $200 (თუ პატენტი არ არსებობს, მაგ. ლანჟერონზე, მიუთითე 0).
4. გასწორების ფასი (straightenCost) - თუნუქის სამუშაო (თუ დეტალი არ სწორდება და მხოლოდ იცვლება, მიუთითე 0).
5. შეღებვის ფასი (paintCost) - სამღებრო სამუშაო (გრუნტი, საღებავი, ლაქი, გაპრიალება).
6. დაშლა-აწყობის / მონტაჟის ფასი (installCost) - ოსტატის მიერ დეტალის მოხსნა/დაყენება.
7. რეკომენდებული ქმედება (action: 'replace' ან 'repair') და მისი ქართული აღწერა (actionKa: მაგ. 'შეცვლა' ან 'გასწორება და შეღებვა').

ასევე დაადგინე:
- ავტომობილის ზუსტი მარკა, მოდელი, წლოვანება, ფერი და ძარის ტიპი.
- საერთო დაზიანების ხარისხი (minor, moderate, severe, critical).
- მართვადობა (არის თუ არა უსაფრთხო სავალ ნაწილზე გადაადგილება, თუ სჭირდება ევაკუატორი).
- შეკეთების სავარაუდო ხანგრძლივობა (მაგ. "4-6 სამუშაო დღე").
- უსაფრთხოების გაფრთხილებები და ექსპერტის რეკომენდაციები.
- ხელობის ჯამური განაწილება (laborBreakdown):
  * bodywork: ყველა დეტალის გასწორების ჯამი
  * painting: ყველა დეტალის შეღებვის ჯამი
  * disassemblyAssembly: დაშლა-აწყობის ჯამი
  * mechanicalAlignment: გეომეტრია / მექანიკა / ლანჟერონი
  * totalLabor: ხელობის ჯამი

დააბრუნე მკაცრად ვალიდური JSON ფორმატი ქვემოთ მოცემული სქემით.
`;

    contentParts.push({ text: prompt });

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.8-flash",
      contents: contentParts,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vehicle: {
              type: Type.OBJECT,
              properties: {
                make: { type: Type.STRING },
                model: { type: Type.STRING },
                yearRange: { type: Type.STRING },
                bodyColor: { type: Type.STRING },
                bodyType: { type: Type.STRING },
                confidence: { type: Type.STRING },
              },
              required: ["make", "model", "yearRange", "bodyColor", "bodyType"],
            },
            overallSeverity: {
              type: Type.STRING,
              description: "minor, moderate, severe, or critical",
            },
            isDrivable: { type: Type.BOOLEAN },
            drivabilityNotes: { type: Type.STRING },
            estimatedDaysToRepair: { type: Type.STRING },
            damageSummary: { type: Type.STRING },
            damageItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  partName: { type: Type.STRING },
                  partNameKa: { type: Type.STRING },
                  partCategory: { type: Type.STRING },
                  damageDescription: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  action: { type: Type.STRING },
                  actionKa: { type: Type.STRING },
                  costOriginal: { type: Type.NUMBER, description: "ორიგინალი ნაწილის ფასი" },
                  costPatent: { type: Type.NUMBER, description: "პატენტი / ტაივანის ფასი" },
                  straightenCost: { type: Type.NUMBER, description: "გასწორება (თუნუქი)" },
                  paintCost: { type: Type.NUMBER, description: "შეღებვა" },
                  installCost: { type: Type.NUMBER, description: "დაშლა-აწყობა" },
                  notes: { type: Type.STRING },
                },
                required: [
                  "partName",
                  "partNameKa",
                  "partCategory",
                  "damageDescription",
                  "severity",
                  "action",
                  "costOriginal",
                  "costPatent",
                  "straightenCost",
                  "paintCost",
                  "installCost",
                ],
              },
            },
            laborBreakdown: {
              type: Type.OBJECT,
              properties: {
                bodywork: { type: Type.NUMBER },
                painting: { type: Type.NUMBER },
                disassemblyAssembly: { type: Type.NUMBER },
                mechanicalAlignment: { type: Type.NUMBER },
                totalLabor: { type: Type.NUMBER },
              },
              required: ["bodywork", "painting", "disassemblyAssembly", "totalLabor"],
            },
            safetyWarnings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            "vehicle",
            "overallSeverity",
            "isDrivable",
            "drivabilityNotes",
            "estimatedDaysToRepair",
            "damageSummary",
            "damageItems",
            "laborBreakdown",
            "safetyWarnings",
            "recommendations",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("მოდელმა არ დააბრუნა პასუხი.");
    }

    const parsed = JSON.parse(text);

    // Sanitize model output and recalculate labor from itemized values.
    if (!Array.isArray(parsed.damageItems)) {
      parsed.damageItems = [];
    }

    parsed.damageItems = parsed.damageItems.map((item: any, idx: number) => {
      const costOriginal = Math.max(0, Number(item.costOriginal) || 0);
      const costPatent = Math.max(0, Number(item.costPatent) || 0);
      const straightenCost = Math.max(0, Number(item.straightenCost) || 0);
      const paintCost = Math.max(0, Number(item.paintCost) || 0);
      const installCost = Math.max(0, Number(item.installCost) || 0);

      return {
        ...item,
        id: item.id || `part-${idx + 1}-${Date.now()}`,
        costOriginal,
        costPatent,
        straightenCost,
        paintCost,
        installCost,
        selectedOption: item.selectedOption === "patent" ? "patent" : "original",
        costNewOem: costOriginal,
        costUsedOem: Math.round(costOriginal * 0.6),
        costAftermarket: costPatent,
        laborCost: straightenCost + paintCost + installCost,
        selectedTier: "original_oem",
      };
    });

    const modelMechanicalAlignment = Math.max(0, Number(parsed.laborBreakdown?.mechanicalAlignment) || 0);
    const bodywork = parsed.damageItems.reduce((sum: number, item: any) => sum + item.straightenCost, 0);
    const painting = parsed.damageItems.reduce((sum: number, item: any) => sum + item.paintCost, 0);
    const disassemblyAssembly = parsed.damageItems.reduce((sum: number, item: any) => sum + item.installCost, 0);
    parsed.laborBreakdown = {
      bodywork,
      painting,
      disassemblyAssembly,
      mechanicalAlignment: modelMechanicalAlignment,
      totalLabor: bodywork + painting + disassemblyAssembly + modelMechanicalAlignment,
    };

    const report = {
      id: `rep-${Date.now()}`,
      timestamp: Date.now(),
      photos: clientPhotos,
      imageUrl: clientPhotos[0]?.dataUrl || "",
      currency,
      ...parsed,
    };

    res.json(report);
  } catch (error: any) {
    console.error("Error analyzing car damage:", error);
    res.status(500).json({
      error: "სურათის ანალიზისას მოხდა შეცდომა. გთხოვთ გადაამოწმოთ ფოტოები და სცადოთ თავიდან.",
    });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      configFile: path.join(process.cwd(), "app.vite.config.ts"),
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
