workspace: llvm | LLVM
project: llvm1 | 1 · The language in the middle

# Between you and the machine
## One language in the middle
There are dozens of languages that people write, and dozens of machines. A compiler for each pair would never be finished.

```diagram
across
title: Many languages in, many machines out, and one language between them
c[C and C++]:::0 --> ir(LLVM's language):::5
rust[Rust]:::0 --> ir
cuda[CUDA]:::0 --> ir
ir --> x86[A laptop's processor]:::2
ir --> arm[A phone's processor]:::2
ir --> card[A graphics card]:::2
```

So LLVM stands **in the middle**. Every language is turned into one simple language, and that one into the instructions of any machine. C++, Rust, Swift and CUDA all pass through it. This is what it looks like:

- `i32` is a whole number of 32 bits.
- `%` marks a name of the function's own, `@` one that is known everywhere.
- `; run add(2, 3)` is only for us: Moonforge runs it. Alt+Home, then Alt+. steps through it. Rest on a word to read what it means.

> **Try it.** Write `@area`: the surface of a box, `2 · (a·b + b·c + a·c)`. One small step a line, each with a name of its own.

```ll start add.ll
; run area(1, 2, 3)
; run add(2, 3)

define i32 @add(i32 %a, i32 %b) {
  %sum = add i32 %a, %b
  ret i32 %sum
}

define i32 @area(i32 %a, i32 %b, i32 %c) {
  %ab = mul i32 %a, %b
  ret i32 %ab
}
```
```expect
area(1, 2, 3) = 22
add(2, 3) = 5
```
```done
No precedence, no brackets: the order is written out. That is what makes it so easy for a program to read.
```
```ll answer
; run area(1, 2, 3)
; run add(2, 3)
define i32 @add(i32 %a, i32 %b) {
  %sum = add i32 %a, %b
  ret i32 %sum
}
define i32 @area(i32 %a, i32 %b, i32 %c) {
  %ab = mul i32 %a, %b
  %bc = mul i32 %b, %c
  %ac = mul i32 %a, %c
  %two = add i32 %ab, %bc
  %all = add i32 %two, %ac
  %out = mul i32 %all, 2
  ret i32 %out
}
```

## Dividing
`sdiv i32 %a, %b` divides whole numbers with their signs, and throws away what is left over: it rounds **toward zero**. So `-4 sdiv 3` is -1, not -2, which is where rounding down would land.

**In practice.** Python's floor division rounds down. LLVM's signed whole-number division rounds towards zero. For a negative answer with a part left over, a compiler for Python can subtract one from the answer LLVM gives.

> **Then.** Below `@area`, write `@mean3`: the mean of three numbers, as a whole number, in small steps. Before you run it, decide what `mean3(-7, 0, 3)` gives.

```ll start mean.ll on
; run mean3(3, 4, 8)
; run mean3(-7, 0, 3)

define i32 @mean3(i32 %a, i32 %b, i32 %c) {
  %ab = add i32 %a, %b
  ret i32 %ab
}
```
```expect
mean3(3, 4, 8) = 5
mean3(-7, 0, 3) = -1
```
```done
-4 divided by 3 is -1 and a third, and `sdiv` drops the third toward zero. A mean of whole numbers is always a little wrong; which way it is wrong is the type's choice.
```
```ll answer
; run area(1, 2, 3)
; run add(2, 3)
define i32 @add(i32 %a, i32 %b) {
  %sum = add i32 %a, %b
  ret i32 %sum
}
define i32 @area(i32 %a, i32 %b, i32 %c) {
  %ab = mul i32 %a, %b
  %bc = mul i32 %b, %c
  %ac = mul i32 %a, %c
  %two = add i32 %ab, %bc
  %all = add i32 %two, %ac
  %out = mul i32 %all, 2
  ret i32 %out
}



; run mean3(3, 4, 8)
; run mean3(-7, 0, 3)

define i32 @mean3(i32 %a, i32 %b, i32 %c) {
  %ab = add i32 %a, %b
  %abc = add i32 %ab, %c
  %mean = sdiv i32 %abc, 3
  ret i32 %mean
}
```

# Every name once
## A name keeps its value
In C you write `x = x + 1`. Here that is forbidden. Each name gets a value **once**, and keeps it for good. This is called SSA, static single assignment.

It sounds like a burden, and is the best idea in the whole thing. Whoever sees `%x` knows where it comes from, and that it never changes. No compiler has to search for who wrote to it last.

Run this first, and read the complaint.

**In practice.** Other compilers use this rule of one value for each name too. You can find it in the descriptions of GCC and the Go compiler.

> **Try it.** Mend it with new names. It should double x, add 3, and double again.

```ll start once.ll
; run twice(5)

define i32 @twice(i32 %x) {
  %y = mul i32 %x, 2
  %y = add i32 %y, 3
  %y = mul i32 %y, 2
  ret i32 %y
}
```
```expect
twice(5) = 26
```
```done
Names are free. A program of any size has millions of them.
```
```ll answer
; run twice(5)
define i32 @twice(i32 %x) {
  %y = mul i32 %x, 2
  %z = add i32 %y, 3
  %w = mul i32 %z, 2
  ret i32 %w
}
```

## A longer sum
Every step of a sum gets a name, however long the sum. `x³ - 2x + 1` is five steps: two multiplies for the cube, one for `2x`, a take-away and an add.

> **Then.** Below `@twice`, write `@poly(x)`, which gives `x³ - 2x + 1`, one step a line and each with a new name. `sub i32 %a, %b` is a - b.

```ll start poly.ll on
; run poly(3)
; run poly(-2)

define i32 @poly(i32 %x) {
  ret i32 %x
}
```
```expect
poly(3) = 22
poly(-2) = -3
```
```done
Five names, each written once. A compiler can now see at a glance that `%x` is read three times and never changed.
```
```ll answer
; run twice(5)
define i32 @twice(i32 %x) {
  %y = mul i32 %x, 2
  %z = add i32 %y, 3
  %w = mul i32 %z, 2
  ret i32 %w
}



; run poly(3)
; run poly(-2)

define i32 @poly(i32 %x) {
  %square = mul i32 %x, %x
  %cube = mul i32 %square, %x
  %twice = mul i32 %x, 2
  %less = sub i32 %cube, %twice
  %out = add i32 %less, 1
  ret i32 %out
}
```

# Blocks
## Runs of lines, and arrows
An `if` becomes three **blocks**. A block is a run of lines with a name, that is always done from its first line to its last. Only the last line goes elsewhere: `br` to another block, or `ret`.

`icmp sgt i32 %a, %b` asks "is a greater than b?", with the sign counted, and gives a single bit. `br i1 %bit, label %yes, label %no` goes by it.

All of a program is such blocks with arrows between them. Compilers call it the control flow graph. `@larger`'s, once it is mended:

```diagram
down
title: The blocks of @larger, and the arrows between them
entry[entry: is a greater than b?]:::0 -- yes --> first(first: give a):::2
entry -- no --> second(second: give b):::3
```

> **Try it.** Write `@larger`, so that it gives the larger of the two.

```ll start blocks.ll
; run larger(3, 9)
; run larger(9, 3)
; run larger(-4, -7)

define i32 @larger(i32 %a, i32 %b) {
entry:
  %more = icmp sgt i32 %a, %b
  br label %first

first:
  ret i32 %a

second:
  ret i32 %b
}
```
```expect
larger(3, 9) = 9
larger(9, 3) = 9
larger(-4, -7) = -4
```
```done
A block is done whole or not at all. That lets a compiler move lines about inside it.
```
```ll answer
; run larger(3, 9)
; run larger(9, 3)
; run larger(-4, -7)
define i32 @larger(i32 %a, i32 %b) {
entry:
  %more = icmp sgt i32 %a, %b
  br i1 %more, label %first, label %second
first:
  ret i32 %a
second:
  ret i32 %b
}
```

## Two questions
A block may ask a question and go two ways, and the block it goes to may ask another. `clamp` keeps a number between two edges: below the lower one it gives that one, above the upper one it gives that.

**In practice.** LLVM can choose between two numbers with an instruction called select. A compiler may use it to avoid a branch whose direction is hard to guess. Both numbers must be ready for the choice.

> **Then.** Below `@larger`, write `@clamp(x, lo, hi)` with blocks: one that asks whether x is below lo, one that asks whether it is above hi, and three that give the answer.

```ll start clamp.ll on
; run clamp(5, 0, 10)
; run clamp(-3, 0, 10)
; run clamp(42, 0, 10)

define i32 @clamp(i32 %x, i32 %lo, i32 %hi) {
entry:
  ret i32 %x
}
```
```expect
clamp(5, 0, 10) = 5
clamp(-3, 0, 10) = 0
clamp(42, 0, 10) = 10
```
```done
Five blocks for one line of C. Each ends in one way out, and the graph says every path the program can take.
```
```ll answer
; run larger(3, 9)
; run larger(9, 3)
; run larger(-4, -7)
define i32 @larger(i32 %a, i32 %b) {
entry:
  %more = icmp sgt i32 %a, %b
  br i1 %more, label %first, label %second
first:
  ret i32 %a
second:
  ret i32 %b
}



; run clamp(5, 0, 10)
; run clamp(-3, 0, 10)
; run clamp(42, 0, 10)

define i32 @clamp(i32 %x, i32 %lo, i32 %hi) {
entry:
  %below = icmp slt i32 %x, %lo
  br i1 %below, label %low, label %ask
ask:
  %above = icmp sgt i32 %x, %hi
  br i1 %above, label %high, label %inside
low:
  ret i32 %lo
high:
  ret i32 %hi
inside:
  ret i32 %x
}
```

# Which way did we come?
## phi
A loop needs a counter that changes. But each name has one value! The way out is **phi**.

`%i = phi i32 [ 1, %entry ], [ %next, %loop ]` says: if we came from `entry`, it is 1. If we came from `loop`, it is what `%next` was there. Each time round is a new `%i`.

A phi stands at the very beginning of a block, and all of a block's phis are worked out at once.

```diagram
down
title: The blocks of @sum: the loop's arrow back to itself is why %i needs a phi
entry[entry]:::0 --> loop[loop: i is 1 from entry, or next from loop]:::2
loop -- more to count --> loop
loop -- done --> done(done: give it back):::3
```

- Step through it, and watch `%i`.

**In practice.** When you read what a compiler made of a loop, the phis at its top show what changes from one round to the next. LLVM itself looks there for the loop's counter, which is called the induction variable.

> **Try it.** It counts to n already. Add a second phi, `%sum`, so that it gives 1 + 2 + … + n.

```ll start loop.ll
; run sum(5)
; run sum(100)

define i32 @sum(i32 %n) {
entry:
  br label %loop

loop:
  %i = phi i32 [ 1, %entry ], [ %next, %loop ]
  %next = add i32 %i, 1
  %more = icmp sle i32 %next, %n
  br i1 %more, label %loop, label %done

done:
  ret i32 %i
}
```
```expect
sum(5) = 15
sum(100) = 5050
```
```done
Phi is the one strange thing in this language. Once it feels natural, you can read any of it.
```
```ll answer
; run sum(5)
; run sum(100)
define i32 @sum(i32 %n) {
entry:
  br label %loop
loop:
  %i = phi i32 [ 1, %entry ], [ %next, %loop ]
  %sum = phi i32 [ 0, %entry ], [ %new, %loop ]
  %new = add i32 %sum, %i
  %next = add i32 %i, 1
  %more = icmp sle i32 %next, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %new
}
```

## Two that change together
In the Fibonacci numbers each is the sum of the two before it: 1, 1, 2, 3, 5, 8. A loop keeps the last two, and each time round both change: the new first is the old second, and the new second is their sum.

With phis that is easy, since all of a block's phis are worked out at once, from what came before. Nobody needs a third name to hold one while the other changes.

> **Then.** Below `@sum`, write `@fibonacci(n)` with a loop and three phis: a counter, and the last two numbers. `fibonacci(1)` and `fibonacci(2)` are 1.

```ll start fibonacci.ll on
; run fibonacci(10)
; run fibonacci(1)
; run fibonacci(30)

define i32 @fibonacci(i32 %n) {
entry:
  ret i32 0
}
```
```expect
fibonacci(10) = 55
fibonacci(1) = 1
fibonacci(30) = 832040
```
```done
The swap that needs a third name in most languages is free here: the phis read what came before all at once.
```
```ll answer
; run sum(5)
; run sum(100)
define i32 @sum(i32 %n) {
entry:
  br label %loop
loop:
  %i = phi i32 [ 1, %entry ], [ %next, %loop ]
  %sum = phi i32 [ 0, %entry ], [ %new, %loop ]
  %new = add i32 %sum, %i
  %next = add i32 %i, 1
  %more = icmp sle i32 %next, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %new
}



; run fibonacci(10)
; run fibonacci(1)
; run fibonacci(30)

define i32 @fibonacci(i32 %n) {
entry:
  br label %loop
loop:
  %i = phi i32 [ 1, %entry ], [ %next, %loop ]
  %a = phi i32 [ 0, %entry ], [ %b, %loop ]
  %b = phi i32 [ 1, %entry ], [ %both, %loop ]
  %both = add i32 %a, %b
  %next = add i32 %i, 1
  %more = icmp slt i32 %i, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %b
}
```

# A place in memory
## Places that change
Memory is the one thing that may change. `alloca` gives a place, and its name is the **address**. `store` writes there, `load` reads.

That is how a compiler first writes down your variables: a place for each, a load before every use and a store after every change. It is clumsy and simple, and needs no phi. A later step turns it into names and phis.

- In the table, `→ 5` is what lies at the address.

**In practice.** Once a compiler has taken a variable's place in memory away, a debugger such as GDB may be unable to show the variable's value where you stopped.

> **Try it.** Write n! with a place for `%i` and one for `%all`. The loop is there.

```ll start memory.ll
; run factorial(5)
; run factorial(1)

define i32 @factorial(i32 %n) {
entry:
  %i = alloca i32
  %all = alloca i32
  store i32 1, ptr %i
  store i32 1, ptr %all
  br label %test

test:
  %now = load i32, ptr %i
  %more = icmp sle i32 %now, %n
  br i1 %more, label %body, label %done

body:
  ; all = all * i
  %next = add i32 %now, 1
  store i32 %next, ptr %i
  br label %test

done:
  %out = load i32, ptr %all
  ret i32 %out
}
```
```expect
factorial(5) = 120
factorial(1) = 1
```
```done
Compare it with the loop before. Same work, and twice as many lines. The next part shows how a compiler gets rid of them.
```
```ll answer
; run factorial(5)
; run factorial(1)
define i32 @factorial(i32 %n) {
entry:
  %i = alloca i32
  %all = alloca i32
  store i32 1, ptr %i
  store i32 1, ptr %all
  br label %test
test:
  %now = load i32, ptr %i
  %more = icmp sle i32 %now, %n
  br i1 %more, label %body, label %done
body:
  %had = load i32, ptr %all
  %new = mul i32 %had, %now
  store i32 %new, ptr %all
  %next = add i32 %now, 1
  store i32 %next, ptr %i
  br label %test
done:
  %out = load i32, ptr %all
  ret i32 %out
}
```

## Two places, one loop
Euclid's way to the largest number that divides two others: while the second is not 0, the pair becomes the second and what is left of the first divided by the second. `srem i32 %a, %b` is what is left.

With places, the pair is two `alloca`s, read at the top of the loop and written at its end, in the clumsy way a compiler first writes it.

> **Then.** Below `@factorial`, write `@gcd(a, b)` with a place for each of the two, a block that tests, one that works, and one that gives the answer.

```ll start gcd.ll on
; run gcd(48, 18)
; run gcd(17, 5)

define i32 @gcd(i32 %a, i32 %b) {
entry:
  ret i32 %a
}
```
```expect
gcd(48, 18) = 6
gcd(17, 5) = 1
```
```done
Both places are read before either is written, as a pair must be. With phis, as the next part shows, both loads and both stores go away.
```
```ll answer
; run factorial(5)
; run factorial(1)
define i32 @factorial(i32 %n) {
entry:
  %i = alloca i32
  %all = alloca i32
  store i32 1, ptr %i
  store i32 1, ptr %all
  br label %test
test:
  %now = load i32, ptr %i
  %more = icmp sle i32 %now, %n
  br i1 %more, label %body, label %done
body:
  %had = load i32, ptr %all
  %new = mul i32 %had, %now
  store i32 %new, ptr %all
  %next = add i32 %now, 1
  store i32 %next, ptr %i
  br label %test
done:
  %out = load i32, ptr %all
  ret i32 %out
}



; run gcd(48, 18)
; run gcd(17, 5)

define i32 @gcd(i32 %a, i32 %b) {
entry:
  %x = alloca i32
  %y = alloca i32
  store i32 %a, ptr %x
  store i32 %b, ptr %y
  br label %test
test:
  %now = load i32, ptr %y
  %more = icmp ne i32 %now, 0
  br i1 %more, label %body, label %done
body:
  %first = load i32, ptr %x
  %left = srem i32 %first, %now
  store i32 %now, ptr %x
  store i32 %left, ptr %y
  br label %test
done:
  %out = load i32, ptr %x
  ret i32 %out
}
```

# Along a list
## Address of the k-th
Where is the k-th number of a list? At the address of the first, and k numbers on. `getelementptr i32, ptr %list, i32 %k` works that out. It reads nothing: it only does the sum, with the size of the type counted in.

Its long name frightens people. Read it as "**address of** the k-th".

Then `load` fetches what is there. Go one too far, and this interpreter tells you. A real machine would not.

> **Try it.** Finish the loop, so that `%best` is the largest number. `select i1 %bit, i32 %a, i32 %b` chooses one of two, with no branch.

```ll start list.ll
; run largest([3, 9, 4, 7], 4)
; run largest([-5, -2, -8], 3)

define i32 @largest(ptr %list, i32 %n) {
entry:
  %first = load i32, ptr %list
  br label %loop

loop:
  %k = phi i32 [ 0, %entry ], [ %next, %loop ]
  %best = phi i32 [ %first, %entry ], [ %better, %loop ]
  %at = getelementptr i32, ptr %list, i32 %k
  %one = load i32, ptr %at
  %better = add i32 %best, 0
  %next = add i32 %k, 1
  %more = icmp slt i32 %next, %n
  br i1 %more, label %loop, label %done

done:
  ret i32 %better
}
```
```expect
largest([3, 9, 4, 7], 4) = 9
largest([-5, -2, -8], 3) = -2
```
```done
No branch inside the loop: a card for graphics, and a wide register, will thank you.
```
```ll answer
; run largest([3, 9, 4, 7], 4)
; run largest([-5, -2, -8], 3)
define i32 @largest(ptr %list, i32 %n) {
entry:
  %first = load i32, ptr %list
  br label %loop
loop:
  %k = phi i32 [ 0, %entry ], [ %next, %loop ]
  %best = phi i32 [ %first, %entry ], [ %better, %loop ]
  %at = getelementptr i32, ptr %list, i32 %k
  %one = load i32, ptr %at
  %more_than = icmp sgt i32 %one, %best
  %better = select i1 %more_than, i32 %one, i32 %best
  %next = add i32 %k, 1
  %more = icmp slt i32 %next, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %better
}
```

## Counting, with no branch
A comparison gives one bit. `zext i1 %bit to i32` widens it to a whole number, 0 or 1, and that can be added. So a count needs no branch either: add the bit.

**In practice.** A compiler can sometimes compare several numbers at once and add up the answers together. This is called vectorization. A loop with no choice of path inside it can make that job easier.

> **Then.** Below `@largest`, write `@over(list, n, limit)`: how many of the list's numbers are above `limit`, with `zext` and no branch inside the loop.

```ll start over.ll on
; run over([3, 9, 4, 7], 4, 5)
; run over([1, 2, 3], 3, 10)
; run over([5, 8, 5, 2], 4, 5)

define i32 @over(ptr %list, i32 %n, i32 %limit) {
entry:
  ret i32 0
}
```
```expect
over([3, 9, 4, 7], 4, 5) = 2
over([1, 2, 3], 3, 10) = 0
over([5, 8, 5, 2], 4, 5) = 1
```
```done
A bit made a number and added: the commonest trick of fast loops, here written out by hand.
```
```ll answer
; run largest([3, 9, 4, 7], 4)
; run largest([-5, -2, -8], 3)
define i32 @largest(ptr %list, i32 %n) {
entry:
  %first = load i32, ptr %list
  br label %loop
loop:
  %k = phi i32 [ 0, %entry ], [ %next, %loop ]
  %best = phi i32 [ %first, %entry ], [ %better, %loop ]
  %at = getelementptr i32, ptr %list, i32 %k
  %one = load i32, ptr %at
  %more_than = icmp sgt i32 %one, %best
  %better = select i1 %more_than, i32 %one, i32 %best
  %next = add i32 %k, 1
  %more = icmp slt i32 %next, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %better
}



; run over([3, 9, 4, 7], 4, 5)
; run over([1, 2, 3], 3, 10)
; run over([5, 8, 5, 2], 4, 5)

define i32 @over(ptr %list, i32 %n, i32 %limit) {
entry:
  br label %loop
loop:
  %k = phi i32 [ 0, %entry ], [ %next, %loop ]
  %count = phi i32 [ 0, %entry ], [ %counted, %loop ]
  %at = getelementptr i32, ptr %list, i32 %k
  %one = load i32, ptr %at
  %above = icmp sgt i32 %one, %limit
  %bit = zext i1 %above to i32
  %counted = add i32 %count, %bit
  %next = add i32 %k, 1
  %more = icmp slt i32 %next, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %counted
}
```
```ll fails counts-equal-ones
; run over([3, 9, 4, 7], 4, 5)
; run over([1, 2, 3], 3, 10)
; run over([5, 8, 5, 2], 4, 5)

define i32 @over(ptr %list, i32 %n, i32 %limit) {
entry:
  br label %loop
loop:
  %k = phi i32 [ 0, %entry ], [ %next, %loop ]
  %count = phi i32 [ 0, %entry ], [ %counted, %loop ]
  %at = getelementptr i32, ptr %list, i32 %k
  %one = load i32, ptr %at
  %above = icmp sge i32 %one, %limit
  %bit = zext i1 %above to i32
  %counted = add i32 %count, %bit
  %next = add i32 %k, 1
  %more = icmp slt i32 %next, %n
  br i1 %more, label %loop, label %done
done:
  ret i32 %counted
}
```

# Calls
## A function that calls itself
`call i32 @power(i32 %x, i32 %half)` goes to another function, and comes back with a value. A function may call itself. Each call has names of its own, so `%x` here and `%x` there are two things.

Raise x to the n-th power by halving: `xⁿ` is `xʰ · xʰ`, where h is half of n, and once more `· x` if n is odd. For n = 1000 that takes 11 calls in all, including the one for zero.

**In practice.** A call that has yet to return usually keeps some memory for itself, on what is called the stack. Too many calls waiting on one another can use up that space. This is a stack overflow.

> **Try it.** Write the block `work`. `lshr i32 %n, 1` halves, and `and i32 %n, 1` is 1 for odd numbers.

```ll start calls.ll
; run power(3, 5)
; run power(2, 30)
; run power(7, 0)

define i32 @power(i32 %x, i32 %n) {
entry:
  %none = icmp eq i32 %n, 0
  br i1 %none, label %one, label %work

one:
  ret i32 1

work:
  ret i32 0
}
```
```expect
power(3, 5) = 243
power(2, 30) = 1073741824
power(7, 0) = 1
```
```done
Look in the steps at how deep it goes, and how it comes back up.
```
```ll answer
; run power(3, 5)
; run power(2, 30)
; run power(7, 0)
define i32 @power(i32 %x, i32 %n) {
entry:
  %none = icmp eq i32 %n, 0
  br i1 %none, label %one, label %work
one:
  ret i32 1
work:
  %half = lshr i32 %n, 1
  %root = call i32 @power(i32 %x, i32 %half)
  %square = mul i32 %root, %root
  %bit = and i32 %n, 1
  %odd = icmp eq i32 %bit, 1
  %more = mul i32 %square, %x
  %out = select i1 %odd, i32 %more, i32 %square
  ret i32 %out
}
```

## How deep it goes
Halving makes the calls few. Not every function is so kind. From a number, take half if it is even and three times it plus one if odd, and count the steps until it comes to 1. Nobody has found a number that never does.

Written as a function that calls itself, each step is a call, and the calls stand one on another until the last comes back.

> **Then.** Below `@power`, write `@steps(n)`: 0 for 1, else one more than the steps of the next number, by calling itself.

```ll start steps.ll on
; run steps(6)
; run steps(1)
; run steps(27)

define i32 @steps(i32 %n) {
entry:
  ret i32 0
}
```
```expect
steps(6) = 8
steps(1) = 0
steps(27) = 111
```
```done
27 takes 111 calls, each waiting on the one after it. A compiler that sees the call is the very last thing done can turn it into a loop, and the depth into nothing.
```
```ll answer
; run power(3, 5)
; run power(2, 30)
; run power(7, 0)
define i32 @power(i32 %x, i32 %n) {
entry:
  %none = icmp eq i32 %n, 0
  br i1 %none, label %one, label %work
one:
  ret i32 1
work:
  %half = lshr i32 %n, 1
  %root = call i32 @power(i32 %x, i32 %half)
  %square = mul i32 %root, %root
  %bit = and i32 %n, 1
  %odd = icmp eq i32 %bit, 1
  %more = mul i32 %square, %x
  %out = select i1 %odd, i32 %more, i32 %square
  ret i32 %out
}



; run steps(6)
; run steps(1)
; run steps(27)

define i32 @steps(i32 %n) {
entry:
  %one = icmp eq i32 %n, 1
  br i1 %one, label %done, label %step
done:
  ret i32 0
step:
  %bit = and i32 %n, 1
  %odd = icmp eq i32 %bit, 1
  %half = lshr i32 %n, 1
  %thrice = mul i32 %n, 3
  %up = add i32 %thrice, 1
  %next = select i1 %odd, i32 %up, i32 %half
  %rest = call i32 @steps(i32 %next)
  %out = add i32 %rest, 1
  ret i32 %out
}
```
