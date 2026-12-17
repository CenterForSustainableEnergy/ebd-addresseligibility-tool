import { describe, expect, test } from "bun:test";
import { mapInOrder } from "./pool";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("mapInOrder", () => {
	test("returns results in input order when later items finish first", async () => {
		const items = ["row-1", "row-2", "row-3", "row-4", "row-5", "row-6"];
		const finished: string[] = [];
		// Earlier items take longest, so completion order is the reverse of input.
		const results = await mapInOrder(items, 3, async (item, index) => {
			await sleep((items.length - index) * 5);
			finished.push(item);
			return `${item}:done`;
		});
		expect(finished).not.toEqual(items);
		expect(results).toEqual(items.map((item) => `${item}:done`));
	});

	test("never runs more than `concurrency` calls at once", async () => {
		let inFlight = 0;
		let peak = 0;
		await mapInOrder(
			Array.from({ length: 10 }, (_, i) => i),
			3,
			async () => {
				inFlight += 1;
				peak = Math.max(peak, inFlight);
				await sleep(2);
				inFlight -= 1;
			},
		);
		expect(peak).toBe(3);
	});

	test("handles empty input and concurrency below 1", async () => {
		expect(await mapInOrder([], 3, async (x) => x)).toEqual([]);
		expect(await mapInOrder([1, 2], 0, async (x) => x * 2)).toEqual([2, 4]);
	});
});
