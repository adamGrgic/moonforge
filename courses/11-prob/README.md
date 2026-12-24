# Probability and statistics: the outline

Thirteen lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-chance.md`. Parts 2 to 4 are
outlined here and not written yet.

It needs no other course first. Every lesson is a program to change and run, with its answer checked. Each part ends with a lab,
"On your own", which gives no program to begin from and mixes the part's ideas. Where a run should surprise, the lesson asks first:
"Decide, then run."

## 1 · Chance in numbers

1. **Chances that add up to one.** A chance is a share of all the ways, and a distribution is every outcome with its chance.
   *To do:* write `chances(outcomes)`, tried on two dice. *Then:* count the larger of two dice, and mend a list of pairs whose ways
   are not alike.
2. **What to expect.** The expected value: each value times its chance, added up. *To do:* write `expect(chances)`, and say whether a
   ticket at a fair is worth its price. *Then:* show that the mean of a square is not the square of the mean.
3. **How far from what to expect.** Variance and standard deviation: two jobs with one mean and different lives. *To do:* write
   `variance(chances)` and `deviation(chances)`. *Then:* the short form of the variance, and the digits it loses; what moving
   and stretching do to the spread.
4. **On your own: two wheels at a fair.** The lab of this part. *To do:* from nothing, write the distribution of the sum of two
   wheels, what it comes to on average, how far from that a game lands, and the fair price of a ticket. *Then:* any number of
   wheels, and how the spread of three spins grows against one.

## 2 · Samples

1. **Draw from a distribution.** A number between 0 and 1 picks an outcome, by walking up the running total of the chances.
   *To do:* write `draw(chances, u)`, checked on fixed numbers and on the shares of ten thousand seeded draws.
2. **The mean of a sample.** The mean of many draws comes near the expected value, and how near depends on how many. *To do:* write
   `mean(sample)`, and find how many rolls bring a die within 0.05 of 3.5.
3. **How sure is a mean?** The spread of a mean falls with the root of the number of draws: the standard error. *To do:* write
   `standard_error(sample)`, checked against the spread of many seeded means.
4. **The bell curve.** Sums of many small things that do not depend on each other pile up in one shape, fixed by a mean and a
   deviation. *To do:* write `normal(x, mean, deviation)`, and count the share within one and two deviations.
5. **On your own: is the die loaded?** The lab of this part. *To do:* from nothing, draw seeded rolls of two dice, and say for each
   whether its mean lies further from 3.5 than chance alone would put it.

## 3 · Turning it round

1. **Given that.** The chance of one thing when another is known: a share of a share. *To do:* write `given(counts, event, known)`
   from a table of counts.
2. **Bayes' rule.** From how likely the evidence is if something holds, to how likely that is given the evidence: the rare illness
   and the test that is right 99 times in 100. *To do:* write `posterior(prior, hit, false_alarm)`.
3. **Update again and again.** What was believed after yesterday is what is believed before today: the bias of a coin, flip by
   flip. *To do:* write `update(belief, flip)` over a row of possible biases.
4. **On your own: which urn was it?** The lab of this part. *To do:* from nothing, keep a belief over three urns of coloured balls,
   and update it draw by draw from a table of counts.

## 4 · Fitting, and what a loss is

1. **How likely is the data?** The likelihood of data under a model is a product, so it is kept as a sum of logarithms.
   *To do:* write `log_likelihood(flips, p)`. Information theory, which comes after, calls the logarithm of a chance turned over
   its surprise.
2. **The most likely model.** Maximum likelihood: of all models, the one under which the data is most likely. For a coin it is the
   share that was counted. *To do:* find it by search, and compare it with the count.
3. **What a loss is.** A loss is the likelihood turned over: the less likely the data, the larger. With noise in a bell curve it
   is the squared error, and with kinds it is the cross-entropy. *To do:* write the loss of a line with noise, and show that the
   line that makes it smallest is the line of least squares. *Needs:* Machine learning, for a line and its loss. It leads to
   Information theory.
4. **On your own: the most likely die.** The lab of this part. *To do:* from nothing, write the loss of a die's six chances on a
   list of rolls, and find the chances that make it smallest.
