import type { NextApiRequest, NextApiResponse } from "next";

/** Says which storage settings are present. Never returns their values. */
export default function handler(_: NextApiRequest, res: NextApiResponse) {
  const names = Object.keys(process.env).filter((name) =>
    /(KV|REDIS|UPSTASH|POSTGRES|DATABASE|BLOB|EDGE_CONFIG|MONGO|SUPABASE|TURSO|NEON|PG)/.test(
      name
    )
  );
  res.status(200).json({ names });
}
