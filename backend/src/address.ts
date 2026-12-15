// Decide whether a Smarty US Street candidate is a real match for the address
// that was typed, or a guess we must not run eligibility on.
//
// Kept identical in backend/src and batch-tool/src (like strips.ts); change
// both together.
//
// With match=enhanced (and the batch tool's match=invalid fallback), Smarty
// returns a candidate even when it cannot find the address: it may change the
// street suffix or the ZIP and drop the point at a ZIP+4 centroid. Running the
// overlay on that point checks a different place than the one asked about.
//
// A candidate is accepted when either:
//   - USPS confirms it (DPV match code Y, S or D), or
//   - it is a non-postal physical location (e.g. a rural home USPS does not
//     deliver to) that Smarty placed on a rooftop or parcel without ignoring
//     any of the input.
// Everything else is "unconfirmed" and gets no eligibility answer.

export type SmartyCandidate = {
	delivery_line_1?: string;
	last_line?: string;
	analysis?: {
		dpv_match_code?: string;
		enhanced_match?: string;
	};
	metadata?: {
		precision?: string;
	};
};

export type AddressCheck =
	| { confirmed: true; basis: "usps" | "non_postal_location" }
	| { confirmed: false; reason: "no_candidate" | "unconfirmed" };

export const UNCONFIRMED_ADDRESS_MESSAGE =
	"We couldn't confirm this address. Please check the house number, street name (including St, Ave, etc.) and ZIP code, and try again.";

const USPS_CONFIRMED = new Set(["Y", "S", "D"]);
const PRECISE_LOCATION = new Set(["Rooftop", "Parcel"]);

export function checkAddressMatch(
	candidate: SmartyCandidate | undefined,
): AddressCheck {
	if (!candidate) return { confirmed: false, reason: "no_candidate" };

	const dpv = candidate.analysis?.dpv_match_code?.trim().toUpperCase() ?? "";
	if (USPS_CONFIRMED.has(dpv)) return { confirmed: true, basis: "usps" };

	const enhanced = (candidate.analysis?.enhanced_match ?? "")
		.split(",")
		.map((s) => s.trim());
	const precision = candidate.metadata?.precision ?? "";
	if (
		enhanced.includes("non-postal-match") &&
		!enhanced.includes("ignored-input") &&
		PRECISE_LOCATION.has(precision)
	) {
		return { confirmed: true, basis: "non_postal_location" };
	}

	return { confirmed: false, reason: "unconfirmed" };
}

export function standardizedAddress(candidate: SmartyCandidate): string {
	return [candidate.delivery_line_1, candidate.last_line]
		.filter(Boolean)
		.join(", ");
}
