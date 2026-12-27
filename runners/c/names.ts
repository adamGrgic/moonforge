// Whether a name that is not known here is a slip of whoever wrote it, or a part of C++ that is not run in the page yet. Pure.
//
// A slip is said, and asks nothing. The other goes on to a compiler where there is one, so whatever cannot be told apart counts as that: a
// name of C, C++ or CUDA must never be taken for a slip. `REAL` has those that are close to a name that is here, or likely to be close to one
// of the program's own.

/** Where a name stands: as a value, before a `(`, or where a type is to be. */
export type Stands = 'value' | 'call' | 'type';

const words = (text: string): Set<string> => new Set(text.trim().split(/\s+/));
const REAL = words(`
  alignas alignof and asm bitand bitor char8_t char16_t char32_t compl concept const_cast consteval constinit co_await co_return co_yield decltype default dynamic_cast explicit export
  extern final friend import module mutable noexcept not or override private protected public register requires this thread_local typeid typename typeof volatile wchar_t xor offsetof assert
  acos acosh asin asinh atan atan2 atanh cbrt copysign cos cosh erf erfc exp exp2 expm1 fdim fma fmod frexp hypot ilogb isfinite isinf isnan isnormal j0 j1 jn y0 y1 yn ldexp lerp lgamma
  llrint llround log log10 log1p log2 logb lrint lround midpoint modf nan nearbyint nextafter pow remainder remquo rint round scalbn signbit sin sincos sinh tan tanh tgamma trunc div ldiv
  absl fabsl sqrtl floorl ceill fmaxl fminl saturate clamp exp10 pow10 rsqrt rcbrt norm norm3d norm4d rnorm rhypot erfinv erfcinv erfcx normcdf normcdfinv sincospi sinpi cospi tanpi mul24 mad24 umax umin umul24 fmaximum fminimum
  fprintf sprintf snprintf vprintf vfprintf vsprintf vsnprintf dprintf wprintf scanf fscanf sscanf fputs fputc putc putw gets fgets getc fgetc getchar getline ungetc fopen fclose fflush fread
  fwrite fseek ftell rewind feof ferror perror remove rename tmpfile setbuf setvbuf stdin stdout stderr errno environ signgam timezone daylight
  realloc reallocarray valloc aligned_alloc memalign alloca cfree atexit _exit _Exit quick_exit abort atoi atol atoll atof strtol strtoul strtoll strtoull strtof strtod rand srand random
  srandom drand48 qsort bsearch getenv setenv system
  memcpy memmove memset memcmp memchr mempcpy strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strtok strdup strndup strspn strcspn strpbrk strerror swab
  isalpha isdigit isalnum isspace isupper islower ispunct isprint iscntrl isxdigit tolower toupper time clock difftime mktime gmtime localtime strftime asctime ctime nanosleep tm
  uint ulong ushort uchar ssize_t half float16 float128
  cudaGetDevice cudaHostAlloc cudaMallocHost cudaFreeHost cudaFreeArray cudaMallocArray cudaMemset2D cudaMemset3D cudaMemcpy2D cudaMemcpy3D cudaMalloc3D cudaMallocPitch cudaEventQuery warpSize
  __clz __clzll __ffs __ffsll __popc __popcll __brev __brevll __sad __usad __fdividef __saturatef __cosf __sinf __tanf __expf __exp10f __logf __log2f __log10f __powf
  INT8_MIN INT8_MAX INT16_MIN INT16_MAX INT32_MIN INT32_MAX INT64_MIN INT64_MAX UINT8_MAX UINT16_MAX UINT32_MAX UINT64_MAX INTPTR_MIN INTPTR_MAX UINTPTR_MAX INTMAX_MIN INTMAX_MAX UINTMAX_MAX
  SIZE_MAX SSIZE_MAX PTRDIFF_MIN PTRDIFF_MAX WCHAR_MIN WCHAR_MAX WINT_MIN WINT_MAX RAND_MAX MB_LEN_MAX LONG_BIT WORD_BIT LONG_LONG_MIN LONG_LONG_MAX ULONG_LONG_MAX LDBL_MIN LDBL_MAX LDBL_EPSILON
  FLT_TRUE_MIN DBL_TRUE_MIN LDBL_TRUE_MIN FLT_NORM_MAX DBL_NORM_MAX FLT_DIG DBL_DIG LDBL_DIG FLT_MANT_DIG DBL_MANT_DIG FLT_MIN_EXP DBL_MIN_EXP FLT_MAX_EXP DBL_MAX_EXP FLT_RADIX MAXFLOAT HUGE_VALF
  laneMask texture surface atomicInc atomicDec atomicAnd atomicOr atomicXor __shfl_sync __shfl_xor_sync __noinline__ __constant__ __managed__ __restrict__ __inline__ __const__ __thread
`);
/** Those of C++ alone, which are so called only after `std::`, or where they are called with what is of `std`. */
const STANDARD = words(`
  string_view wstring string array map set list pair tuple deque queue stack span bitset optional variant any function thread mutex
  atomic future promise complex valarray random_device regex ratio less greater plus minus multiplies move forward ref cref get tie bind invoke size data begin end next prev advance distance
  copy copy_n copy_if fill fill_n find find_if count count_if sum reduce accumulate iota inner_product partial_sum transform for_each generate reverse rotate shuffle sample search equal
  mismatch merge unique partition stable_sort partial_sort nth_element is_sorted lower_bound upper_bound binary_search min_element max_element minmax minmax_element all_of any_of none_of
  exchange gcd lcm cout cin cerr clog endl flush setw setprecision to_string stoi stol stof stod ranges views numbers
`);
/** Whether a name is C++'s own. Its functions of numbers have an `f` at the end for float, and an `l` for long double: cosf, cosl. */
const isReal = (name: string): boolean => REAL.has(name) || (/[fl]$/.test(name) && REAL.has(name.slice(0, -1)));
/** The types of a few numbers that CUDA has, and what makes one. */
const FEW = /^(make_)?(u?(char|short|int|long|longlong)|float|double)[1-4]$/;
/** The headers whose names are thought of here. Of a program that asks for any other, no name is said to be a slip. */
const HEADERS = words(`
  cuda_runtime.h cstdio stdio.h cstdlib stdlib.h cmath math.h cstring string.h cstdint stdint.h cstddef stddef.h climits limits.h cfloat float.h cctype ctype.h ctime time.h cassert assert.h
  vector algorithm functional chrono numeric utility limits array string iostream iomanip
`);
/** All that a std::vector can be asked, so that whatever else it is asked is a slip. */
const VECTORS = words(`
  append_range assign assign_range at back begin capacity cbegin cend clear crbegin crend data emplace emplace_back empty end erase front get_allocator insert insert_range max_size pop_back
  push_back rbegin rend reserve resize shrink_to_fit size swap
`);

/** Whether two names differ by one letter that is there, is missing or is another, by two that changed places, or by large and small. */
export function isClose(a: string, b: string): boolean {
  if (a === b || Math.min(a.length, b.length) < 3 || Math.abs(a.length - b.length) > 1) return false;
  if (a.toLowerCase() === b.toLowerCase()) return true;
  let [from, to] = [0, 0];
  while (from < a.length && a[from] === b[from]) from++;
  while (to < Math.min(a.length, b.length) - from && a.at(-1 - to) === b.at(-1 - to)) to++;
  const [x, y] = [a.slice(from, a.length - to), b.slice(from, b.length - to)];
  return Math.max(x.length, y.length) <= 1 || (x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0]);
}

/** What is said of a name that is a slip, after “… is not known here.”; null where it may be a part of C++ that the page does not know.
 *  `have` is every name there is where it stands, and `below` those the program makes further down. */
export function slipOf(name: string, stands: Stands, { have, below, includes }: { have: Iterable<string>; below: ReadonlySet<string>; includes: ReadonlySet<string> }): string | null {
  const bare = name.replace(/^(std::|struct )/, ''), all = new Set(have);
  if (all.has(bare) || all.has(name) || isReal(bare) || (STANDARD.has(bare) && (bare !== name || stands !== 'value')) || FEW.test(bare) || ![...includes].every((one) => HEADERS.has(one))) return null;
  if (below.has(name)) return 'It stands further down, and C++ reads from the top: say it above, too.';
  const like = [...all].find((one) => isClose(name, one) || isClose(bare, one));
  if (like) return `Is it “${like}”?`;
  // C's own names that are values and no calls are in large letters, or are in REAL. CUDA's begin with its name.
  return stands === 'value' && /[a-z]/.test(name) && !/^(cuda|_)|::|_t$/i.test(name) ? 'It has to be made above, before it is used.' : null;
}

/** The same of what a std::vector is asked by name. */
export const vectorSlip = (name: string): string | null => {
  if (VECTORS.has(name)) return null;
  const like = [...VECTORS].find((one) => isClose(name, one));
  return `A vector has no “${name}”.${like ? ` Is it “${like}”?` : ''}`;
};
