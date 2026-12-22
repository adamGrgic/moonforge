workspace: llvm | LLVM
project: llvm1 | 1 · The language in the middle

# Between you and the machine
There are dozens of languages that people write, and dozens of machines. A compiler for each pair would never be finished.

So LLVM stands **in the middle**. Every language is turned into one simple language, and that one into the instructions of any machine. C++, Rust, Swift and CUDA all pass through it. This is what it looks like:

- `i32` is a whole number of 32 bits.
- `%` marks a name of the function's own, `@` one that is known everywhere.
- `; run add(2, 3)` is only for us: Moonforge runs it. Step through with Alt+. and rest on a word to read what it means.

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

# Every name once
In C you write `x = x + 1`. Here that is forbidden. Each name gets a value **once**, and keeps it for good. This is called SSA, static single assignment.

It sounds like a burden, and is the best idea in the whole thing. Whoever sees `%x` knows where it comes from, and that it never changes. No compiler has to search for who wrote to it last.

Run this first, and read the complaint.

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

# Blocks
An `if` becomes three **blocks**. A block is a run of lines with a name, that is always done from its first line to its last. Only the last line goes elsewhere: `br` to another block, or `ret`.

`icmp sgt i32 %a, %b` asks "is a greater than b?", with the sign counted, and gives a single bit. `br i1 %bit, label %yes, label %no` goes by it.

All of a program is such blocks with arrows between them. Compilers call it the control flow graph.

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

# Which way did we come?
A loop needs a counter that changes. But each name has one value! The way out is **phi**.

`%i = phi i32 [ 1, %entry ], [ %next, %loop ]` says: if we came from `entry`, it is 1. If we came from `loop`, it is what `%next` was there. Each time round is a new `%i`.

A phi stands at the very beginning of a block, and all of a block's phis are worked out at once.

- Step through it, and watch `%i`.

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

# A place in memory
Memory is the one thing that may change. `alloca` gives a place, and its name is the **address**. `store` writes there, `load` reads.

That is how a compiler first writes down your variables: a place for each, a load before every use and a store after every change. It is clumsy and simple, and needs no phi. A later step turns it into names and phis.

- In the table, `→ 5` is what lies at the address.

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

# Along a list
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

# Calls
`call i32 @power(i32 %x, i32 %half)` goes to another function, and comes back with a value. A function may call itself. Each call has names of its own, so `%x` here and `%x` there are two things.

Raise x to the n-th power by halving: `xⁿ` is `xʰ · xʰ`, where h is half of n, and once more `· x` if n is odd. For n = 1000 that takes 10 calls, and not 1000.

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
