// Run `fn` over `items` with at most `concurrency` calls in flight, and return
// the results in input order. Lookups finish in whatever order the remote
// services answer, so each worker writes into its item's own slot rather than
// appending; appending is what made batch output order differ from the input.
export async function mapInOrder<T, R>(
	items: readonly T[],
	concurrency: number,
	fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
	const results = new Array<R>(items.length);
	let nextIndex = 0;
	const workerCount = Math.min(Math.max(1, concurrency), items.length);
	await Promise.all(
		Array.from({ length: workerCount }, async () => {
			for (;;) {
				const index = nextIndex;
				nextIndex += 1;
				if (index >= items.length) break;
				results[index] = await fn(items[index], index);
			}
		}),
	);
	return results;
}
