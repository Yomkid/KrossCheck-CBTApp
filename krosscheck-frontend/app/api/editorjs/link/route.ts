import { NextRequest, NextResponse } from "next/server"
import { getLinkPreview } from "link-preview-js"
import type { LinkPreviewResponse } from "@/types/link-preview"

export async function POST(req: NextRequest) {
    try {
        const { url } = await req.json()

        if (!url) {
            return NextResponse.json({ success: 0, error: "No URL provided" }, { status: 400 })
        }

        const data = (await getLinkPreview(url, { timeout: 5000 })) as LinkPreviewResponse

        return NextResponse.json({
            success: 1,
            meta: {
                title: data.title ?? "",
                description: data.description ?? "",
                image: data.images?.length ? { url: data.images[0] } : undefined,
                url: data.url ?? url,
            },
        })
    } catch (error: any) {
        return NextResponse.json(
            { success: 0, error: error.message || "Failed to fetch metadata" },
            { status: 500 }
        )
    }
}
