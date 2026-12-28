# Numbers on a machine: the outline

Thirteen lessons and four labs in four parts, in the order they are done. Parts 1 and 2 are written, in `01-whole.md` and
`02-point.md`. Parts 3 and 4 are outlined here and not written yet.

Why it matters for AI: a model's weights are numbers like these, and how each is stored decides how much memory a model takes and
how far off its arithmetic is, from 32 bits down to 8.

Parts 1 to 3 need no other course. Where a later lesson needs one, it says which. Every lesson is a program to change and run, with
its answer checked. Each part ends with a lab, "On your own", which gives no program to begin from and mixes the part's ideas.
Where a run should surprise, the lesson asks first: "Decide, then run."

## 1 · Whole numbers

1. **Bits that count.** Places worth 1, 2, 4, 8, and so many patterns and no more. *To do:* write `value(bits)` and
   `bits(n, width)`.
2. **Below zero.** Two's complement: the top bit is worth minus what it would be. *To do:* write `signed(bits)`.
3. **Over the edge.** Overflow: a sum that does not fit wraps round, or saturates. *To do:* write `wrap(n, width)` and
   `saturate(n, width)`.
4. **On your own: an adder.** The lab of this part. *To do:* from nothing, write `add(a, b)` for two patterns of any one width: the
   pattern of the sum, and whether the signed sum did not fit.

## 2 · Numbers with a point

1. **Sign, exponent, fraction.** The 32 bits of a floating-point number (fp32) are three fields. *To do:* write `decode(bits)`,
   from the pattern to the number. *Then* the very small ones, whose exponent field is all 0s.
2. **The gaps between numbers.** With each doubling the numbers lie twice as far apart, and 16 777 217 is not among them.
   *To do:* write `gap(x)`. *Then* find the first whole number fp32 cannot hold, add 1 to a pattern to reach the next number, and
   write `bits_of(x)`, from a number that fp32 holds to its pattern.
3. **Rounding.** 0.1 is not among them either. The nearest is taken, and the small errors add up. *To do:* add 0.1 ten times.
   *Then* write `close(a, b)`, the right way to ask whether two such numbers are the same, and round a number that lies halfway.
4. **Infinity, and what is not a number.** What a sum past the largest gives, what `inf - inf` gives, and how one bad number spreads
   through a whole batch. *To do:* write `kind(bits)`, which tells the two from a number by their pattern. *Then* find the one
   example that made the loss of a batch not a number, and the step at which it began.
5. **On your own: the nearest number there is.** The lab of this part. *To do:* from nothing, write `nearest(x)`: the pattern of the
   fp32 number nearest to `x`, how far off it is, and infinity where `x` is too large. *Then* how far off, as a share of `x`.

What differs from the first outline: three things the lab needs have a step of their own before it, the next pattern and the way from
a number to its bits in lesson 2, and the rule for halfway in lesson 3. The lab leaves out `-0.0`, `inf` and `nan`. Lesson 4 begins
with the two patterns, and its batch comes after them. The checks hold tiny numbers to the last bit, inside a list, since `check` by
itself takes a number that is off by less than a millionth. The lessons say which numbers have 32 bits and which have Python's own 64.
Where the bits are to be worked out, in lesson 1, the last step of lesson 2 and the lab, `struct` is refused by a check.

## 3 · Fewer bits

1. **Half precision.** fp16: 5 bits of exponent and 10 of fraction, so nothing above 65 504 and about three digits. *To do:* write
   `to_half(x)`, and find its largest number and its gap at 1000.
2. **bf16: range before precision.** The exponent of fp32 with 7 bits of fraction. *To do:* write `to_bf16(x)` by cutting an fp32,
   and hold it against fp16 on a large number and on a fine one.
3. **Eight bits.** fp8 in its two layouts, one with more exponent and one with more fraction, and whole numbers of 8 bits with a
   scale. *To do:* decode the patterns of both layouts, and list what each can hold. It leads to Serving models.
4. **On your own: which format holds it?** The lab of this part. *To do:* from nothing, put a list of weights into fp16, bf16 and
   8 bits with a scale, and say for each how far off the worst weight is.

## 4 · Sums that hold

1. **A sum that loses its small numbers.** A hundred million and one is a hundred million. The order of adding matters, and a sum
   in pairs or one that carries what was lost keeps it. *To do:* write `kahan(numbers)`. Parallel patterns has the sum in pairs.
2. **Softmax that does not overflow.** `exp(1000)` is infinity. Take the largest score off all of them first. It opens with
   softmax written again, from its tests alone: its home is Probability for ML. *To do:* write `softmax(scores)` that is right for
   `[1000, 1001, 1002]`. *Needs:* Probability for ML, part 3.
3. **The logarithm of a sum.** Log-sum-exp, and why a loss is computed from scores and never from chances. *To do:* write
   `log_softmax(scores)`. Information theory says what that loss is.
4. **On your own: a loss that never breaks.** The lab of this part. *To do:* from nothing, write the loss of a batch of scores so
   that it is right for scores of a thousand, of minus a thousand, and for a hundred thousand small ones added up.
