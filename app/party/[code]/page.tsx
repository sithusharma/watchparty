import Link from "next/link";
import { Suspense } from "react";
import { parseCode } from "@/lib/code";
import Party from "./party";

export default function PartyPage({ params }: PageProps<"/party/[code]">) {
  return (
    <Suspense fallback={<main className="card">Loading…</main>}>
      <PartyByCode params={params} />
    </Suspense>
  );
}

async function PartyByCode({ params }: Pick<PageProps<"/party/[code]">, "params">) {
  const code = parseCode((await params).code);
  if (!code) {
    return (
      <main className="card">
        <h1>Invalid party code</h1>
        <p className="muted">Check the link or code and try again.</p>
        <Link href="/">Back to start</Link>
      </main>
    );
  }
  return <Party code={code} />;
}
