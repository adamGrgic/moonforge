# The papers that led to language models

Sixteen lessons, one for a paper or a pair of papers, roughly by date: the second lesson goes back to 1943 after 1948, and a result
of 2022 (lesson 13) comes before one of 2020 (lesson 14). Each says when and where, who, the problem and what changed, and rebuilds
the idea small enough to run and be checked. It is written as [A history of mathematics](../9-history/) is.

This file is the course's outline and its list of sources. It is no part of the course: `scripts/courses.mjs` leaves a `README.md`
out. What a learner needs to know first is therefore also said in the first lesson.

## What is needed first

- Python, as far as functions, lists and dictionaries.
- **Neural networks**: a neuron, the way back, seeing, memory.
- **Language models**: what comes next, and inside a transformer.
- Some **Linear algebra**: vectors, the dot product, a matrix times a vector.
- For lesson 7 alone, the words of **CUDA**: a kernel, a thread, a block.

Each lesson also names the one course it rests on most.

## The lessons, and what each small rebuilding shows

No lesson repeats a paper's experiment. Each ends, once it is right, with a sentence that says what was learned by the program,
what was written by hand, what was simulated and what was fitted to made-up numbers. In short:

| | Lesson | What is rebuilt | Learned by the program | Given by hand, simulated or made up | Rests on |
|---|---|---|---|---|---|
| 1 | Shannon measures information | Entropy, and chances by how often each letter comes | Nothing: the chances are counted | One sentence of the paper as the text | Language models, part 1 |
| 2 | A neuron as a threshold, and the perceptron | The perceptron's rule on AND, OR and XOR | The weights for AND and OR | Why XOR fails is shown with the four corners, not by the run | Neural networks, part 1 |
| 3 | Errors sent backwards | The blame of the end and of the middle | All the weights, for XOR | The size and the first weights | Neural networks, part 2 |
| 4 | One window for the whole picture | A convolution over two small digits, and shrinking | Nothing | The two windows and the digits | Neural networks, part 4 |
| 5 | A memory with gates | A cell with a write gate and a read gate | Nothing | When the gates open | Neural networks, part 5 |
| 6 | A network guesses the next word | The next word from two learned places | The places and the network | Eleven made-up sentences; the paper's middle layer is left out | Language models, part 1 |
| 7 | Graphics cards make depth work | A matrix product, one thread a number, timed | Nothing | Two products; the time is the kernel's alone | CUDA, part 3 |
| 8 | King less man plus woman | Skip-gram's pairs, and an analogy | The places | A text made up to hold two relations | Language models, part 1 |
| 9 | Translation learns where to look | Scores into shares, and the mix | Nothing | The scores and the reader's states | Language models, part 2 |
| 10 | A step for each weight, and a way round | One step of Adam, and a residual block | Nothing | A valley, and thirty layers that each add one percent | Neural networks, part 3 |
| 11 | Attention is all you need | One head, and a block that reads | Nothing | The five tables | Language models, part 2 |
| 12 | The next word, or the gap | The questions each task makes of a sentence | Counts | Six sentences; every chosen place is masked | Language models, part 2 |
| 13 | Loss falls as a power law | A power law fitted and carried on | The fit | Seven losses made up to follow the paper's exponent | Machine learning, part 1 |
| 14 | Examples in the prompt | Examples that settle which task is meant | Nothing | Five skills written by hand: it shows nothing of how GPT-3 does it | Language models, part 3 |
| 15 | Learning what people prefer | The reward model's loss and its slopes | The reward model's three weights | The people are simulated; the stages before and after are not here | Reinforcement learning, part 1 |
| 16 | Attention in tiles | Softmax a tile at a time, with a running top and sum | Nothing | The numbers carried are an estimate for a simplified tiled arrangement that keeps a block of queries in fast memory, and nothing runs on a card | Computer architecture and memory; Linear algebra, part 5 |

Lesson 7 is written in CUDA. Where no CUDA compiler is installed the processor stands in for the card, the output says so, and the
two times then say nothing about a card. It has not yet been built with a real CUDA compiler.

Lesson 16 rests on the course Computer architecture and memory, which comes with the courses on the ground under AI and GPUs.

## Steps, asides and drawings

The lessons are in the shape lessons have now. Their words, programs, checks, answers and sources are as the council passed them,
and this is what was added to them:

- **A step after the first program** in five lessons, each with checks of its own:
  - 1, a model scored by its surprise (`bits.py`);
  - 2, XOR from three thresholds wired by hand (`xor.py`);
  - 5, the gate to forget of 1999 (`forget.py`);
  - 11, positions added to the rows (`positions.py`);
  - 12, BERT's eight in ten (`masks.py`).

  The other eleven are whole as they are.
- **An In practice aside** before each first Try it: something in use today, with a name to look up. None of them says anything of
  the papers.
- **A heading for each text cell**, and a diagram or a table in each lesson. The tables of lessons 13, 14 and 16 hold the programs'
  own numbers: made up, counted and estimated, as each program says.
- **Lesson 16's words are two text cells**, the problem and then what changed, since one cell with a heading would pass 150 words.

The new words say three things of the papers beyond what was passed: lesson 5's step names who added the gate to forget in 1999, and
says that it multiplies what the cell holds before the new is added; lesson 11's step says that its waves are the paper's own, and
that learned positions did nearly the same; and lesson 12's step says what BERT does with the tokens it chooses.

## What is checked, and what is not

Five reviewers opened the papers and records whose addresses open. What they found there, and so is checked:

- **Lesson 7:** 1.2 million pictures, 60 million weights, five to six days on two cards, 15.3% against 26.2%, and that the paper
  puts the neuron `max(0, x)` first among what made training faster.
- **Lessons 11, 12, 15 and 16:** the Transformer's block; BERT's 15 places in a hundred; the stages of InstructGPT, the two models
  it compares and whose prompts they were compared on; what FlashAttention rearranges.
- **Lesson 13:** the exponent 0.076, Kaplan's ten authors, that the line must flatten since text has an entropy, and Chinchilla.
- **Lessons 8, 9, 10 and 14:** word2vec; the vector of fixed size and the bottleneck; 152 layers; 175 thousand million weights.
- **Lesson 6:** the paper's body says "feature vector" and never "embedding".
- **Places:** McCulloch and Pitts in Chicago; Rosenblatt at the Cornell Aeronautical Laboratory, Buffalo; Hochreiter in Munich and
  Schmidhuber in Lugano. **The gate to forget:** Gers, Schmidhuber and Cummins, 1999.
- **Lesson 4:** the four authors, the journal and the pages of the paper of 1998.

**Still to be checked against the papers themselves:**

- The paper of LeCun and others of 1989: neither address for it opened for anybody. That its windows move two dots at a time, and
  how large they are, is from memory of the paper.
- The two example sentences of Bengio's paper, in lesson 6.
- The two PubMed records, which opened for one reviewer and gave another only a notice.
- The places and institutions of the lessons not named above.
- Whatever else of the list at the end of this file is not named above.

## The papers

1. C. E. Shannon. *A Mathematical Theory of Communication.* The Bell System Technical Journal 27, pages 379 to 423 and 623 to 656,
   July and October 1948. <https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf>
2. W. S. McCulloch and W. Pitts. *A Logical Calculus of the Ideas Immanent in Nervous Activity.* Bulletin of Mathematical Biophysics 5,
   pages 115 to 133, 1943. <https://www.cs.cmu.edu/~./epxing/Class/10715/reading/McCulloch.and.Pitts.pdf>

   F. Rosenblatt. *The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain.* Psychological Review
   65 (6), pages 386 to 408, 1958. Its record, which opens: <https://pubmed.ncbi.nlm.nih.gov/13602029/>. A copy that did not open
   for the reviewers: <https://www.ling.upenn.edu/courses/cogs501/Rosenblatt1958.pdf>
3. D. E. Rumelhart, G. E. Hinton and R. J. Williams. *Learning representations by back-propagating errors.* Nature 323, pages 533 to
   536, 9 October 1986. <https://www.cs.toronto.edu/~hinton/absps/naturebp.pdf>
4. Y. LeCun, B. Boser, J. S. Denker, D. Henderson, R. E. Howard, W. Hubbard and L. D. Jackel. *Backpropagation Applied to Handwritten
   Zip Code Recognition.* Neural Computation 1 (4), pages 541 to 551, 1989. By its DOI, not yet opened:
   <https://doi.org/10.1162/neco.1989.1.4.541>. A copy that did not open for the reviewers:
   <http://yann.lecun.com/exdb/publis/pdf/lecun-89e.pdf>

   Y. LeCun, L. Bottou, Y. Bengio and P. Haffner. *Gradient-Based Learning Applied to Document Recognition.* Proceedings of the IEEE
   86 (11), pages 2278 to 2324, 1998. From one of its authors, which opens: <https://leon.bottou.org/papers/lecun-98h>
5. S. Hochreiter and J. Schmidhuber. *Long Short-Term Memory.* Neural Computation 9 (8), pages 1735 to 1780, 1997. A copy of the paper, which
   opens: <https://deeplearning.cs.cmu.edu/S20/document/readings/LSTM.pdf>. Its record: <https://pubmed.ncbi.nlm.nih.gov/9377276/>.
   A copy that did not open for the reviewers: <https://www.bioinf.jku.at/publications/older/2604.pdf>
6. Y. Bengio, R. Ducharme, P. Vincent and C. Jauvin. *A Neural Probabilistic Language Model.* Journal of Machine Learning Research 3,
   pages 1137 to 1155, 2003. <https://www.jmlr.org/papers/v3/bengio03a.html>
7. A. Krizhevsky, I. Sutskever and G. E. Hinton. *ImageNet Classification with Deep Convolutional Neural Networks.* Advances in Neural
   Information Processing Systems 25 (NIPS 2012). The paper itself, which has the figures of the contest of 2012:
   <https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf>
8. T. Mikolov, K. Chen, G. Corrado and J. Dean. *Efficient Estimation of Word Representations in Vector Space.* 2013.
   <https://arxiv.org/abs/1301.3781>
9. I. Sutskever, O. Vinyals and Q. V. Le. *Sequence to Sequence Learning with Neural Networks.* NIPS 2014.
   <https://arxiv.org/abs/1409.3215>

   D. Bahdanau, K. Cho and Y. Bengio. *Neural Machine Translation by Jointly Learning to Align and Translate.* 2014; ICLR 2015.
   <https://arxiv.org/abs/1409.0473>
10. D. P. Kingma and J. Ba. *Adam: A Method for Stochastic Optimization.* 2014; ICLR 2015. <https://arxiv.org/abs/1412.6980>

    K. He, X. Zhang, S. Ren and J. Sun. *Deep Residual Learning for Image Recognition.* 2015; CVPR 2016.
    <https://arxiv.org/abs/1512.03385>
11. A. Vaswani, N. Shazeer, N. Parmar, J. Uszkoreit, L. Jones, A. N. Gomez, Ł. Kaiser and I. Polosukhin. *Attention Is All You Need.*
    NIPS 2017. <https://arxiv.org/abs/1706.03762>
12. A. Radford, K. Narasimhan, T. Salimans and I. Sutskever. *Improving Language Understanding by Generative Pre-Training.* OpenAI, 2018.
    <https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf>

    J. Devlin, M.-W. Chang, K. Lee and K. Toutanova. *BERT: Pre-training of Deep Bidirectional Transformers for Language
    Understanding.* 2018; NAACL 2019. <https://arxiv.org/abs/1810.04805>
13. J. Kaplan, S. McCandlish, T. Henighan, T. B. Brown, B. Chess, R. Child, S. Gray, A. Radford, J. Wu and D. Amodei. *Scaling Laws for
    Neural Language Models.* 2020. <https://arxiv.org/abs/2001.08361>

    J. Hoffmann, S. Borgeaud, A. Mensch and others. *Training Compute-Optimal Large Language Models.* 2022; NeurIPS 2022.
    <https://arxiv.org/abs/2203.15556>
14. T. B. Brown, B. Mann, N. Ryder, M. Subbiah and others. *Language Models are Few-Shot Learners.* 2020; NeurIPS 2020.
    <https://arxiv.org/abs/2005.14165>
15. L. Ouyang, J. Wu, X. Jiang, D. Almeida, C. L. Wainwright, P. Mishkin and others. *Training language models to follow instructions
    with human feedback.* 2022; NeurIPS 2022. <https://arxiv.org/abs/2203.02155>
16. T. Dao, D. Y. Fu, S. Ermon, A. Rudra and C. Ré. *FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness.*
    2022; NeurIPS 2022. <https://arxiv.org/abs/2205.14135>

## What the lessons say of them

Beside each paper's title, authors and year, the lessons say these things, each of which is to be found in the paper or about it.

1. Shannon was at Bell Telephone Laboratories. He measures information in bits, `H = -Σ p · log2(p)`, and writes approximations to
   English: letters all equally likely, then with the frequencies of English. The sentence in the program ("The fundamental problem of
   communication is that of reproducing at one point either exactly or approximately a message selected at another point") is from
   the paper's first page.
2. McCulloch and Pitts worked in Chicago; a neuron fires when its inputs reach a threshold, and nets of them work out logic.
   Rosenblatt was at the Cornell Aeronautical Laboratory in Buffalo, New York. The rule the lesson has the learner write, each
   weight moved by the error times its input, is the one he came to later, and is not written so in the paper of 1958: the lesson
   says "the rule he came to". Minsky and Papert's book *Perceptrons* is of 1969.
3. Rumelhart and Williams were in San Diego and Hinton in Pittsburgh. The rule had been found before by others.
4. The paper of 1989 is from AT&T Bell Laboratories in New Jersey, on the digits of postal codes; its network shrinks its maps by
   moving its windows two dots at a time. That of 1998 has layers of its own for shrinking, and was reading cheques.
5. Hochreiter was in Munich and Schmidhuber in Lugano. The cell has a loop of weight 1 and two gates, for what comes in and what
   goes out. A gate to forget was added in 1999, by Gers, Schmidhuber and Cummins.
6. The authors were in Montreal. The paper's word for a word's place is a "feature vector" (checked), where the lesson also gives
   today's word, embedding. The paper's own example is "The cat is walking in the bedroom" and "A dog was running in a room".
   Its network has a layer in the middle, which the lesson's program leaves out and says so.
7. The authors were in Toronto. 1.2 million pictures of 1000 kinds; 60 million weights; five to six days on two graphics cards.
   The paper puts the neuron `max(0, x)` first among its changes: networks with it "train several times faster".
   Their entry in the contest of 2012, several networks together, was wrong in five guesses 15.3% of the time, against 26.2% for
   the next best. (Checked in the paper by two reviewers.)
8. The authors were at Google. Vectors from 1.6 thousand million words in less than a day; king less man plus woman is nearest queen.
9. Sutskever, Vinyals and Le were at Google; their network reads a sentence into one vector of fixed size. Cho and Bengio were in
   Montreal, where Bahdanau worked with them; their weights are a softmax over scores, and the context is the states mixed by them.
10. Kingma was in Amsterdam and Ba in Toronto; the settings are 0.001, 0.9, 0.999 and 10⁻⁸, and both means are corrected by
    `1 - β ** t`. He, Zhang, Ren and Sun were at Microsoft Research; a block gives `x + f(x)`; deeper plain networks had a higher
    training error; their deepest network for ImageNet had 152 layers.
11. Eight authors, at Google but for Gomez, of Toronto. `softmax(Q·Kᵀ / √d)·V`, where d counts the numbers in a key; each block
    also has a small network, additions and normalization, the norm after each addition; six blocks to read and six to write; a
    block that writes hides the places to come. (The block checked in the paper by two reviewers.)
12. Radford and the others were at OpenAI; Devlin and the others at Google. GPT guesses the next word from the left. BERT chooses
    15% of the places to guess: of those, 80% get the mask, 10% a random token and 10% stay as they are. (Checked in the paper,
    section 3.1, by two reviewers.)
13. Kaplan's paper has ten authors, of OpenAI and Johns Hopkins; the loss is a power law of the number of weights, not counting the tables of
    places for tokens, with an exponent near 0.076. The paper says the line must flatten before the loss reaches zero. Hoffmann and the others were at DeepMind; Chinchilla has 70 thousand million weights, a quarter of Gopher's 280, was
    trained on four times the text, and did better.
14. The authors were at OpenAI. 175 thousand million weights; tasks are shown as examples in the prompt, and no weight changes.
15. The authors were at OpenAI. People wrote examples of good answers, and the model was trained on those; people then put the
    model's answers in order; a reward model was trained on that, with the loss `-log(sigmoid(r(better) - r(worse)))`; the model
    was then trained by reinforcement learning: the paper calls the whole "reinforcement learning from human feedback (RLHF)". The
    prompts were mostly ones sent to the company's API by its users. On held-out prompts of that kind, people preferred the
    answers of InstructGPT with 1.3 thousand million weights to those of GPT-3 with 175 thousand million. (The stages, the
    comparison and whose prompts they were, checked in the paper by reviewers.)
16. Dao, Fu, Ermon and Ré were at Stanford and Rudra at Buffalo. The answer is exact but for rounding; the table of all pairs is
    never written to the card's large memory; a running maximum and sum make the softmax right tile by tile; the queries are cut
    into tiles as well as the keys.
