# Language models: Challenges

An opening page and four problems, in `01-challenges.md`. The course joins Language models as its sixth part, by `joins:`
([0024](../../docs/decisions/0024-a-course-may-join-a-project-as-one-part.md)). Each problem needs several of its parts at once, and is
checked by Check my answer, on fixed cases. Each has three or four hints, opened one at a time by Show a hint. The problems are those of the
challenge design, in its order.

| Problem | It needs | What it is checked on |
|---|---|---|
| Sentences of uneven length | Who should I listen to?, Do not look ahead | One word and two, filled to two places; large fits in the filling; four and three sentences, beside each sentence worked alone |
| Keeping the best beginnings | Count what follows, How surprised is it?, How bold may it be? | Keeping one; a table where the likeliest word each time loses; one that ended first and has to stay; one that ended and is put out by two better; a table where two kept miss the likeliest sentence; 300 words of chances near a hundredth |
| A cache with an end | Who should I listen to?, Where a word stands, Do not read it all again | A cache of one; the first word that leaves; the same word twice; a cache longer than the sentence; a cache gone round six times; how many keys and values are made |
| A quick tokenizer | Join the commonest pair, Text into pieces | `aaa`; a join of joined pieces; no text, no joins, one letter, a letter of two bytes; 1,500 and 5,000 letters beside the slow way; the time, against one walk along the text |

## The wrong answers each refuses

Each was written and run against the checks: every one is refused at the case named, and two right answers of different ways pass.

- **Sentences of uneven length**, all at "one word and two, filled to two places": no mask; the filling's fit set to 0; the filling's rows
  struck out and not its columns; the rule of not looking ahead kept; the filling's rows left as softmax gives them.
- **Keeping the best beginnings:** the likeliest word each time; a sentence dropped once it has ended; what ended put aside while the rest
  go on, two ways; the chances multiplied, at the 300 words; every sentence tried; one more kept than asked; stopping when the first ends.
- **A cache with an end:** a word turned by its place among those kept, and by its place in a ring; the newest dropped; nothing dropped;
  one too many kept; the cache kept by word; nothing turned, and the query not turned; every key made again for each word.
- **A quick tokenizer:** the longest piece first; the joins in the order they are met, and in one sweep; the rightmost first; once through
  the text for each join, for each join that fits, and for each join whose bytes are there.

## What is still to come

- **One call of the library is not refused.** `str.replace` once for each join is within the limit of time, as the design says the
  quickest slow one is. Its limit waits for the three machines the design asks for.
- Cases made new at each check, `wrong` and `slow` blocks in the lessons, a lesson's level, and the agent held from giving the answer: none
  is built yet.
- The solver and the breaker of the design have not read it, and nobody who is learning has tried it, nor its hints. Until then it is not
  done.
