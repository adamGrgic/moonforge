# Calculus and optimisation: the outline

Fifteen lessons and four labs in four parts, in the order they are done. Part 1 is written, in `01-slopes.md`. Parts 2 to 4 are
outlined here and not written yet.

Part 1 needs no other course, and Machine learning leans on it: its "slope on paper" is lesson 4 of part 1. Where a later lesson
needs another course, it says which. Every lesson is a program to change and run, with its answer checked. Each part ends with a
lab, "On your own", which gives no program to begin from and mixes the part's ideas. Where a run should surprise, the lesson asks
first: "Decide, then run."

## 1 · Slopes

1. **The slope at a point.** A derivative, measured: a small step to each side, rise over run. *To do:* write `slope(f, x, h)`.
   *Then:* one side against both, and the step that is too small.
2. **Slopes without measuring.** The rules for powers, sums and a number in front give the slope exactly. *To do:* write
   `derivative(p)` for a polynomial kept as the list of its numbers. *Then:* go back the other way, and see what is lost.
3. **Functions inside functions.** The chain rule: multiply the slopes, the outer one taken at the value of the inside.
   *To do:* finish `inside(outer, inner)`, where a function is a pair of itself and its slope. *Then:* the slope of a product,
   and a slope worked out by hand, read and mended.
4. **One slope for each input.** A partial derivative: move one input and hold the others. The two slopes of a line's error are the
   chain rule with the error as the inside. *To do:* write `partial(f, point, i, h)` and `by_rule(w, b)`. *Then:* the slopes of
   two examples at once, and where both are 0.
5. **On your own: a rule held against a measurement.** The lab of this part. *To do:* from nothing, measure every slope of a
   function of several inputs, write the slopes of `(a² + 3b)³` by rule, and see the two agree. *Then:* measure them with fewer
   runs.

## 2 · Many inputs

1. **The gradient.** All the partial slopes as one vector. It points uphill, and its length is the steepness. *To do:* write
   `gradient(f, point)`, and take one step along it and one against it. *Needs:* Linear algebra, for vectors.
2. **Trust, and check.** A gradient written from the rules is held against a measured one. *To do:* find which of three written
   gradients is wrong.
3. **On your own: downhill by hand.** The lab of this part. *To do:* from nothing, write the gradient of a bowl that is longer one
   way than the other by rule, check it, and take ten steps against it.

## 3 · Slopes by machine

1. **Numbers that carry their slope.** Automatic differentiation, forwards: a number is a value and a slope, and adding and
   multiplying keep both. *To do:* write the multiply of such a number.
2. **Sine, exp and the rest.** Each function brings its own rule, and the chain rule happens by itself. *To do:* add `sin` and
   `exp` for such numbers.
3. **Working backwards.** Backwards, one pass from the end hands every input its share. The engine that does it is built in
   Backpropagation from scratch, and is not built again here. *To do:* with the record of one small formula given, fill in by hand
   what each step hands back, and hold it against the forward numbers of the two lessons before. *Needs:* Backpropagation from
   scratch.
4. **Forwards or backwards?** Forwards costs a pass for each input, and backwards a pass for each output. A loss is one output of a
   million inputs. *To do:* count the passes of each for functions of several shapes.
5. **On your own: a slope three ways.** The lab of this part. *To do:* from nothing, find the slopes of one formula by measuring, by
   numbers that carry their slope, and by rule, and see all three agree.

## 4 · Downhill

1. **Gradient descent.** Step against the gradient, again and again. *To do:* write `descend(gradient, start, rate, steps)` on a
   bowl. Machine learning does it for a line.
2. **The step that is too long.** Too short crawls and too long flies off. The curve of the valley sets the limit. *To do:* find the
   largest rate that still comes to rest in a narrow valley.
3. **A ball that rolls.** Momentum: keep some of the last step. *To do:* write its update, and reach the bottom in fewer steps than
   plain descent can.
4. **A step for each weight.** Adam: each weight's step is sized by the gradients it has had. The form used today is AdamW, which
   keeps the pull of the weights towards 0 (weight decay) apart from that sizing. *To do:* write `adam_step`, and then the same
   with weight decay kept apart.
5. **Steps that shrink.** A schedule for the rate: a warm-up, and then a slow fall. *To do:* write `rate_at(step)`.
6. **On your own: three ways down one valley.** The lab of this part. *To do:* from nothing, write plain descent, momentum and Adam,
   and count the steps each needs to the bottom of the same narrow valley.
