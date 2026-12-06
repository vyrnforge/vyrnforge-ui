// Type-only assertion for closed semantic unions. Bidirectional assignability
// alone accepts any; reject it explicitly before comparing the complete sets.
export type ExactUnion<Actual, Expected> =
  0 extends (1 & Actual) ? false :
  0 extends (1 & Expected) ? false :
  [Actual] extends [Expected] ? [Expected] extends [Actual] ? true : false : false;

// The product conformance compiler checks this oracle whenever it is imported.
type Example = 'one' | 'two';
const witness: [
  ExactUnion<Example, 'two' | 'one'>,
  ExactUnion<'one', Example>,
  ExactUnion<Example | 'three', Example>,
  ExactUnion<string, Example>,
  ExactUnion<never, Example>,
  ExactUnion<ReturnType<typeof JSON.parse>, Example>,
] = [true, false, false, false, false, false];
void witness;
