# Information theory: the outline

Twelve lessons and three labs in three parts, in the order they are done. Part 1 is written, in `01-surprise.md`. Parts 2 and 3 are
outlined here and not written yet.

**It needs Probability and statistics first**, for distributions and expected values. Where a lesson needs another course, it says
which. Every lesson is a program to change and run, with its answer checked. Each part ends with a lab, "On your own", which gives
no program to begin from and mixes the part's ideas. Where a run should surprise, the lesson asks first: "Decide, then run."

## 1 · Surprise

1. **How surprising is it?** Something with chance `p` is worth `log2(1 / p)` bits, and surprises add. *To do:* write `surprise(p)`.
   *Then:* how many whole questions find one of `n`.
2. **Entropy: the surprise to expect.** Each surprise times its chance, added up. *To do:* write `entropy(chances)`.
   *Then:* the bits of two dice, and those their sum throws away.
3. **Short words for common things.** A code whose lengths are the surprises takes the entropy on average, and nothing takes less.
   *To do:* change a code of four letters until it takes 1.75 bits a letter and still reads back. *Then:* break a code that is
   too short to be true, and say which lengths can be had and make a code of them.
4. **On your own: the bits in a word.** The lab of this part. *To do:* from nothing, write the entropy of a text from its own
   letters, the bits it takes in a code, and how many of those the code wastes. *Then:* make the best code for a text.

## 2 · Two distributions

1. **Cross-entropy: the price of a wrong belief.** Whoever codes for one distribution while another is true pays more than the
   entropy. *To do:* write `cross_entropy(true, believed)`.
2. **KL divergence: the extra.** The cross-entropy less the entropy. It is 0 only when the two are the same. *To do:* write
   `kl(true, believed)`.
3. **Not the same both ways.** From one to the other is not what it is back. One way punishes what was left out, and the other what
   was made up. *To do:* find a belief that is cheap one way and dear the other.
4. **Bits and nats.** The same thing with the natural logarithm, which is what training reports. *To do:* write `in_bits(nats)`, and
   read a loss both ways.
5. **On your own: a code for the wrong language.** The lab of this part. *To do:* from nothing, count the letters of two texts,
   write one in the best code for the other, and show that the bits it wastes are the KL divergence.

## 3 · The loss of a language model

1. **The loss is the surprise at what came.** When one word did come, the cross-entropy is the surprise at that word alone. It
   opens with `surprise` written again, from its tests alone. *To do:* write `loss(chances, came)`, the mean over a text.
   *Needs:* Language models, for a model that says what comes next.
2. **Perplexity.** Two to the power of the loss: as many words as the model wavers between. *To do:* write `perplexity(loss)`.
   Language models comes to it by another road.
3. **From scores to a loss in one step.** Softmax and cross-entropy together have the simplest slope there is: the chances less the
   truth. It opens with softmax written again, from its tests alone: its home is Probability for ML. *To do:* write that slope,
   and hold it against a measured one. *Needs:* Probability for ML part 3, Calculus and optimisation part 1, and Numbers on a
   machine for a softmax that does not overflow.
4. **The floor.** No model's loss goes below the entropy of the text itself, and what is above it is the KL divergence from the
   truth to the model. *To do:* in a made-up language whose chances are known, show where the loss stops.
5. **What one thing says about another.** Mutual information: how much knowing one thing takes off the surprise of another, and
   why a longer context lowers the loss. *To do:* write `mutual(counts)`.
6. **On your own: how good can a model of this text be?** The lab of this part, and of the course. *To do:* from nothing, score a
   model that looks back no letters and one that looks back one, in loss and in perplexity, and say how much the one letter told.
