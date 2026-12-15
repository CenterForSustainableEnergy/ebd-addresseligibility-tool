import { describe, expect, test } from "bun:test";
import { checkAddressMatch, standardizedAddress } from "./address";

describe("checkAddressMatch", () => {
	test("no candidate is not confirmed", () => {
		expect(checkAddressMatch(undefined)).toEqual({
			confirmed: false,
			reason: "no_candidate",
		});
	});

	test.each(["Y", "S", "D", "y"])("DPV %s is a USPS-confirmed match", (dpv) => {
		expect(
			checkAddressMatch({
				analysis: { dpv_match_code: dpv },
				metadata: { precision: "Zip9" },
			}),
		).toEqual({ confirmed: true, basis: "usps" });
	});

	test("Smarty's guess for a mistyped address is rejected", () => {
		// The shape Smarty returned for a street suffix and ZIP that did not
		// exist: suffix and ZIP changed, house number unconfirmed, point at the
		// ZIP+4 centroid.
		expect(
			checkAddressMatch({
				analysis: {
					dpv_match_code: "N",
					enhanced_match: "non-postal-match,ignored-input",
				},
				metadata: { precision: "Zip9" },
			}),
		).toEqual({ confirmed: false, reason: "unconfirmed" });
	});

	test("a non-postal rooftop or parcel location is accepted", () => {
		for (const precision of ["Rooftop", "Parcel"]) {
			expect(
				checkAddressMatch({
					analysis: { dpv_match_code: "", enhanced_match: "non-postal-match" },
					metadata: { precision },
				}),
			).toEqual({ confirmed: true, basis: "non_postal_location" });
		}
	});

	test("a non-postal match that ignored input is rejected", () => {
		expect(
			checkAddressMatch({
				analysis: {
					dpv_match_code: "N",
					enhanced_match: "non-postal-match,ignored-input",
				},
				metadata: { precision: "Rooftop" },
			}),
		).toEqual({ confirmed: false, reason: "unconfirmed" });
	});

	test("a non-postal match without a precise location is rejected", () => {
		for (const precision of ["Zip5", "Zip9", "Street", "Unknown", undefined]) {
			expect(
				checkAddressMatch({
					analysis: { dpv_match_code: "N", enhanced_match: "non-postal-match" },
					metadata: { precision },
				}),
			).toEqual({ confirmed: false, reason: "unconfirmed" });
		}
	});

	test("an unconfirmed postal match is rejected", () => {
		expect(
			checkAddressMatch({
				analysis: { dpv_match_code: "N", enhanced_match: "postal-match" },
				metadata: { precision: "Rooftop" },
			}),
		).toEqual({ confirmed: false, reason: "unconfirmed" });
	});
});

test("standardizedAddress joins the two delivery lines", () => {
	expect(
		standardizedAddress({
			delivery_line_1: "12 Main St",
			last_line: "Exampleville CA 90000-0000",
		}),
	).toBe("12 Main St, Exampleville CA 90000-0000");
});
