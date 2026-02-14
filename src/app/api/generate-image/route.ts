import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";

fal.config({
  credentials: process.env.FAL_API_KEY || process.env.FAL_KEY,
});

export async function POST(request: NextRequest) {
  const { prompt, size } = await request.json();

  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  try {
    const result = await fal.subscribe("fal-ai/flux/dev", {
      input: {
        prompt,
        image_size: size || "landscape_16_9",
        num_images: 1,
        num_inference_steps: 28,
        guidance_scale: 3.5,
        output_format: "png",
      },
    });

    const data = result.data as { images: { url: string; content_type: string }[] };

    return NextResponse.json({
      url: data.images[0]?.url,
    });
  } catch (e) {
    console.error("Fal.ai error:", e);
    return NextResponse.json({ error: "Image generation failed" }, { status: 500 });
  }
}
