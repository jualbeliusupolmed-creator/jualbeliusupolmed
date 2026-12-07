"use client";

import SuperAppHome from "@/app/SuperAppHome";

export default function MarketplaceBrowser({
  initialListings = [],
  initialTotal = null,
  initialPoBatches = [],
}) {
  return (
    <SuperAppHome
      latestListings={initialListings}
      initialTotalCount={initialTotal}
      initialPageSize={36}
      initialPoBatches={initialPoBatches}
    />
  );
}
