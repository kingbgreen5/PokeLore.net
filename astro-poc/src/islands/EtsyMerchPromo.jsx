// Temporarily suppress Etsy promotional placements in the Astro site.
// Keeping this component as the shared switch means existing page placements
// can be restored together without changing individual routes.
function EtsyMerchPromo() {
  return null;
}

export default EtsyMerchPromo;
