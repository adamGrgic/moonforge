# Serving models: the outline

Thirteen lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-requests.md`. Parts 2 to 4 are
outlined here and not written yet.

**Making models fast and cheap comes before it**, for how a model reads a prompt and writes an answer. The last part of Language
models, Running one fast, squeezes one model's numbers and keeps what it read. This course is about many requests at once. Where a lesson needs another course, it
says which. Requests and their times are made from a seed, so every answer is a number that is checked.

Each part ends with a lab, "On your own", which gives no program to begin from and mixes the part's ideas. Where a run should
surprise, the lesson asks first: "Decide, then run."

## 1 · One request, then many

1. **Two clocks.** The time to the first token, and the time to the last. *To do:* write `first_token(prompt, reads, writes)` and
   `whole(prompt, answer, reads, writes)`.
2. **Many at once.** A batch writes more tokens a second in all, and each request waits longer for its own. *To do:* write
   `throughput(batch, fixed, each)` and `largest(limit, fixed, each)`.
3. **The slowest in a hundred.** Percentiles: why a promise is made as p99 and never as a mean. *To do:* write
   `percentile(times, p)`.
4. **On your own: the batch that keeps a promise.** The lab of this part. *To do:* from nothing, write the whole time of a request
   in a batch, the p95 of a list of requests, and the largest batch that keeps a promise made as a p95.

## 2 · Queues

1. **Waiting in line.** Requests come when they like. The nearer a card is to full, the longer the line, and near full it has no
   end. *To do:* run a line of seeded requests, and draw the wait against the load.
2. **Wait a little for a fuller batch.** A largest batch, and a longest wait. *To do:* write `batches(arrivals, most, wait)`, and
   read its p99 and its throughput.
3. **Do not wait for the longest.** A request that is done leaves, and one that waits takes its place at the next step. *To do:* plan
   the same requests both ways, and hold them against each other.
4. **On your own: an hour of requests.** The lab of this part. *To do:* from nothing, serve an hour of seeded requests with a
   largest batch and a longest wait of your choosing, and keep p99 within a promise at the most throughput you can.

## 3 · Memory

1. **What the KV cache holds.** Keys and values for every token, in every layer. *To do:* write
   `cache_bytes(layers, width, tokens, size)`. *Needs:* Language models part 4, the lesson that keeps what was read.
2. **How many can talk at once.** The memory left beside the weights, by the cache of one conversation. *To do:* write
   `most_at_once(card, weights, context)`, and see a long context crowd the others out.
3. **Smaller weights.** Quantisation to 8 bits and to 4: less memory, more tokens a second where memory holds it, and some error.
   *To do:* squeeze a row, measure how far off it is, and say its speed by the bandwidth. *Needs:* Numbers on a machine, part 3.
4. **Read the prompt once.** What many requests begin with is read once and kept, and their first token comes sooner. *To do:* write
   `first_token` for a prompt whose beginning is kept.
5. **On your own: what fits on this card.** The lab of this part. *To do:* from nothing, say for a card and a model how many
   conversations fit at 16, 8 and 4 bits, and what each choice does to the first token and to the tokens a second.

## 4 · A whole service

1. **Latency against throughput.** The curve, and its knee. *To do:* write `best(curve, promise)`: the most throughput that keeps p99
   within the promise.
2. **How many cards?** The busiest hour, with room to spare. *To do:* write `cards(requests, tokens, speed, spare)`.
3. **What a million tokens cost.** The price of a card for an hour, by the tokens it writes in one. An idle card costs the same.
   *To do:* write `cost_of_a_million(price, speed, busy)`.
4. **On your own: a service for a thousand people.** The lab of this part, and of the course. *To do:* from nothing, choose the
   batch, the bits and the number of cards for a stated load and promise, and say what a million tokens then cost.
