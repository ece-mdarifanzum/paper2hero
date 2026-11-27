import { NextRequest, NextResponse } from "next/server";
import { isSafePublicHttpUrl } from "@/lib/bibtex";

export async function GET(req: NextRequest) {
  const targetUrl = req.nextUrl.searchParams.get("url");
  if (!targetUrl || !isSafePublicHttpUrl(targetUrl)) {
    return NextResponse.json(
      { error: "Invalid or blocked PDF URL." },
      { status: 400 }
    );
  }

  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Paper2Hero-PDF-Viewer/1.0",
        Accept: "application/pdf,*/*;q=0.8",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(25_000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream PDF server returned ${upstream.status}` },
        { status: upstream.status }
      );
    }

    const buf = await upstream.arrayBuffer();
    if (buf.byteLength > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "PDF exceeds 25 MB limit." },
        { status: 413 }
      );
    }

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="paper.pdf"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to proxy PDF.";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
